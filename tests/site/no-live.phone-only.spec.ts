// A phone keeps the Rig from frames: no file of the live stage is asked for,
// upright or on its side, however far the visitor goes.
import { test, expect } from "@playwright/test";
import { ready, settledOn, shotOf, shown, stage } from "./helpers.ts";

test("a phone is never sent the live Rig", async ({ page }) => {
  const asked = new Set<string>();
  page.on("request", (request) => { const { pathname } = new URL(request.url()); if (pathname.startsWith("/_astro/")) asked.add(pathname); });
  await page.goto("/");
  await ready(page);
  await settledOn(page, "ground");
  const first = [...asked].sort();
  for (const address of ["/levels/cabins/", "/parts/new-cabin/", "/wires/events/", "/manifest/"]) {
    await page.evaluate((address) => void document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.navigator.go(address), address);
    await shown(page, address);
    await settledOn(page, await shotOf(page, address));
    expect(await stage(page)).toMatchObject({ kind: "frames", set: "phone" });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => stage(page)).toBe(null);
  // The page's style, its own script and the Rig's element.
  expect([...asked].sort()).toEqual(first);
  expect(first.map((path) => path.split(".").at(-1)).sort()).toEqual(["css", "js", "js"]);
});
