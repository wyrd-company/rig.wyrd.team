// A wire's panel and the container's plate on the desk, over the live stage and
// over the frames, as docs/features/a-traced-wire.yml and the-workspace-opens.yml
// say.
import { expect, type Page } from "@playwright/test";
import { cuts, focused, isLive, openWords, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { PORTS } from "../../src/rig/views/workspace/ports.ts";
import { cabinPorts } from "../../src/scene/routes.js";

const WIRES = ["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"];
const CONTAINER = "/parts/new-cabin/", CABINS = "/levels/cabins/";
async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
}
const lit = (page: Page) => page.locator(".panel li[aria-current=step]").evaluateAll((all) => all.map((li) => li.id).join());
const filled = (page: Page) => page.locator(".callouts > .step-marker.filled").evaluateAll((all) => all.map((mark) => mark.id).join());
const chosen = async (page: Page, step: number) => {
  await expect.poll(() => lit(page)).toBe(`step-${step}`);
  await expect.poll(() => filled(page)).toBe(`marker-step-${step}`);
  expect(new URL(page.url()).hash).toBe(`#step-${step}`);
};

test.beforeEach(({ page }) => cuts(page));

test("a step is chosen from its neighbour, and the ends keep the focus", async ({ page }) => {
  await open(page, "/wires/telemetry/#step-1");
  const previous = page.locator("#wire-telemetry-previous-step"), next = page.locator("#wire-telemetry-next-step");
  await expect(previous).toHaveText("Previous step");
  await expect(next).toHaveText("Next step");
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  const length = await page.evaluate(() => history.length), view = (await stage(page))!.wanted;
  await next.focus();
  await page.keyboard.press("Enter");
  await chosen(page, 2);
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await page.keyboard.press("Enter");
  await chosen(page, 3);
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await chosen(page, 3);
  expect(await focused(page)).toBe("wire-telemetry-next-step");
  expect(await page.evaluate(() => history.length)).toBe(length + 2);
  expect((await stage(page))!.wanted).toBe(view);
  // What is read of a step that is chosen: its number, its title and its line.
  const { title, line } = await page.locator("#step-3").evaluate((li) => ({ title: li.querySelector(".step-title")!.textContent, line: li.querySelector("p")!.textContent }));
  await expect(page.locator(".panel .said")).toHaveText(`3 ${title} ${line}`);
  await previous.click();
  await chosen(page, 2);
});

test("Tab goes through a wire's panel in order, each step with its part while it is lit, and not through the marks", async ({ page }) => {
  await open(page, "/wires/telemetry/#step-2");
  await page.locator("#rig-close").focus();
  const order = [await focused(page)];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    order.push(await focused(page));
  }
  expect(order).toEqual(["rig-close", "wire-telemetry-previous-step", "wire-telemetry-next-step", ...[1, 2].map((n) => `wire-telemetry-s-${n}`), "wire-telemetry-p-2", "wire-telemetry-s-3"]);
  expect(await page.locator(".callouts > .step-marker").evaluateAll((all) => all.map((mark) => (mark as HTMLElement).tabIndex))).toEqual([-1, -1, -1]);
  // The part of the step opens as any link's does.
  await page.locator("#wire-telemetry-p-2").click();
  await shown(page, "/parts/clickhouse/");
});

test("the same wire again is a step within it: closing leaves it", async ({ page }) => {
  await open(page, CABINS);
  const legend = page.locator('.legend [data-wire="credentials"]');
  await legend.click();
  await shown(page, "/wires/credentials/");
  await settledOn(page, "wire-credentials");
  const length = await page.evaluate(() => history.length);
  await legend.click();
  expect(await page.evaluate(() => history.length)).toBe(length);
  await page.locator("#wire-credentials-s-4").click();
  await chosen(page, 4);
  await legend.click();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await expect.poll(() => lit(page)).toBe("");
  expect(await page.evaluate(() => history.length)).toBe(length + 2);
  await page.goBack();
  await chosen(page, 4);
  await page.goForward();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await page.keyboard.press("Escape");
  await shown(page, CABINS);
});

test("what is missing on a wire is said at its loose end, clear of its marks", async ({ page }) => {
  await open(page, "/wires/telemetry/");
  const gap = page.locator(".callouts > .gap-name");
  await expect(gap).toHaveText("Not connected");
  await expect(gap).toBeVisible();
  await expect(page.locator(".panel ol.steps + .gap")).toContainText("Not connected");
  await open(page, "/wires/events/");
  await expect(gap).toHaveCount(0);
});

test("no mark of a wire stands under what is round the view, or on another", async ({ page }) => {
  test.setTimeout(isLive() ? 400_000 : 120_000);
  for (const [width, height] of [[1280, 800], [1024, 640], [1024, 768], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const wire of WIRES) {
      await open(page, `/wires/${wire}/#step-1`);
      const boxes = await page.evaluate(() => {
        const box = (el: Element) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom, name: el.id || el.className }; };
        const seen = (el: Element) => el.getClientRects().length && getComputedStyle(el).visibility === "visible";
        return {
          marks: [...document.querySelectorAll(".callouts > .step-marker")].map(box),
          round: [...document.querySelectorAll("[data-keep-clear], .panel, .picture-button")].filter(seen).map(box),
        };
      });
      expect(boxes.marks.length, `${wire} at ${width}`).toBe(await page.locator(".panel ol.steps > li").count());
      const over = boxes.marks.flatMap((a, i) => [...boxes.round, ...boxes.marks.slice(i + 1)]
        .filter((b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5).map((b) => `${a.name} on ${b.name}`));
      expect.soft(over, `${wire} at ${width} by ${height}`).toEqual([]);
    }
  }
});

test("each wire's name at the open container is the scene's own place for it", async ({ page }) => {
  expect(Object.fromEntries(Object.entries(PORTS).map(([wire, { at, step }]) => [wire, [at, step]]))).toEqual(
    Object.fromEntries(Object.entries(cabinPorts).map(([wire, { waypoint, step }]) => [wire,
      // Its first step is the rack behind the socket.
      [wire === "model-exchanges" ? "group-connection-strip.in" : "at" in waypoint ? waypoint.at : waypoint.open, step]])));
  await open(page, `${CONTAINER}#step-11`);
  const names = page.locator(".callouts > .wire-name");
  // A picture's record has no place for a socket that is no part.
  await expect(names).toHaveCount(isLive() ? 6 : 5);
  expect(await names.evaluateAll((all) => all.filter((el) => getComputedStyle(el).visibility !== "visible").map((el) => el.textContent))).toEqual([]);
  await page.locator(".wire-name[data-wire=events]").click();
  await shown(page, "/wires/events/");
  await chosen(page, 4);
  await page.goBack();
  await settledOn(page, "container-step-11");
  await expect(names).toHaveCount(isLive() ? 6 : 5);
  await page.locator("#part-new-cabin-s-9").click();
  await settledOn(page, "container-step-9");
  await expect(names).toHaveCount(0);
});

test("the container's steps come first in its plate, and what is chosen goes back with Back", async ({ page }) => {
  await open(page, CABINS);
  await openWords(page);
  await page.locator("#level-cabins-c-new-cabin").click();
  await shown(page, CONTAINER);
  await settledOn(page, "container-step-12");
  const order = await page.locator(".panel .plate").evaluate((plate) => [...plate.querySelectorAll(".sentence, .play-steps, .steps, .rows")].map((el) => el.className));
  expect(order).toEqual(["sentence", "play-steps", "steps", "steps", "steps", "steps", "steps", "rows"]);
  await page.locator("#rig-close").focus();
  await page.keyboard.press("Tab");
  if (await page.locator("[data-play-steps]").isVisible()) {
    expect(await focused(page)).toBe("part-new-cabin-play");
    await page.keyboard.press("Tab");
  }
  expect(await focused(page)).toBe("part-new-cabin-s-1");
  for (const step of [5, 8]) {
    await page.locator(`#part-new-cabin-s-${step}`).focus();
    await page.keyboard.press("Enter");
    await settledOn(page, `container-step-${step}`);
    expect(await focused(page)).toBe(`part-new-cabin-s-${step}`);
  }
  await page.goBack();
  await settledOn(page, "container-step-5");
  await page.goBack();
  await settledOn(page, "container-step-12");
  await page.goForward();
  await page.locator("#rig-close").click();
  await shown(page, CABINS);
});
