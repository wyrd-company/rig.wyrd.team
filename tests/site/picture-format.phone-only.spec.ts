// A phone is given the phone's pictures: it never asks for a desk picture, in
// either of its formats.
import { test, expect } from "@playwright/test";
import { ready } from "./helpers.ts";

for (const address of ["/", "/wires/events/", "/parts/new-cabin/"]) {
  test(`${address} asks for no desk picture on a phone`, async ({ page }) => {
    const phone: string[] = [], desk: string[] = [];
    page.on("request", (request) => {
      const [, name, set] = /\/frames\/([^/]+\.(phone|desk)\.[^/]+\.(?:avif|webp))$/.exec(request.url()) ?? [];
      if (name) (set === "desk" ? desk : phone).push(name);
    });
    await page.goto(address);
    await ready(page);
    await page.waitForLoadState("networkidle");
    expect(desk).toEqual([]);
    expect(phone.length).toBeGreaterThan(0);
  });
}
