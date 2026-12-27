// The controls at the foot of the picture beside a plate, in a window with little room
// for them: each is whole, on nothing else and can be pressed, and so is what they list.
// Over both stages. Only the live one turns, and so has Reset view.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { cuts, isLive, ready, settledOn, shotOf, test } from "./helpers.ts";
import { LEG, names, PLANNING } from "./parts.ts";

type Box = { what: string; left: number; top: number; right: number; bottom: number };
/** What stands on the picture, where a plate begins, and the controls. */
const there = (page: Page) => page.evaluate(() => {
  const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => el.getClientRects().length).map((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { what: el.id || el.className, left, top, right, bottom };
  });
  return {
    controls: all("#rig-more, #rig-reset"), list: all("#rig-more-list"), names: all(".callouts > a"), round: all("[data-keep-clear]"),
    plate: Math.min(...all(".panel, .stop-plate").map(({ left }) => left)),
  };
}) as Promise<{ controls: Box[]; list: Box[]; names: Box[]; round: Box[]; plate: number }>;
const meets = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** Turns the live Rig by a key, so that Reset view is there. */
async function turned(page: Page) {
  if (!isLive()) return;
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#rig-reset")).toBeVisible();
  await expect.poll(() => page.evaluate(() => { const { stage } = document.querySelector<TheRig>("the-rig")! as unknown as { stage: { angle: number; yaw: number } }; return stage.angle - stage.yaw; })).toBe(0);
}
async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
}

for (const [width, height] of [[701, 501], [701, 800], [900, 560], [960, 640], [1280, 800]] as const) {
  test(`at ${width} by ${height} the controls beside a part's plate are whole, and so is their list`, async ({ page }) => {
    await cuts(page);
    // A turned view is made narrow, and one that is narrow is turned.
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const address of [PLANNING, LEG(2)]) {
      await open(page, address);
      await turned(page);
      await page.setViewportSize({ width, height });
      await expect.poll(() => page.evaluate(() => document.querySelector<TheRig>("the-rig")!.host.picture.arrived)).toBe(true);
      await expect(page.locator("#rig-more")).toBeVisible();
      await page.locator("#rig-more").click();
      await expect(page.locator("#rig-more-list")).toBeVisible();
      const { controls, list, names: named, round, plate } = await there(page);
      expect(controls.map(({ what }) => what), address).toEqual(isLive() ? ["rig-more", "rig-reset"] : ["rig-more"]);
      for (const box of [...controls, ...list]) {
        expect.soft(box.left, `${address} ${box.what}`).toBeGreaterThanOrEqual(0);
        expect.soft(box.right, `${address} ${box.what}`).toBeLessThanOrEqual(plate);
        expect.soft(box.top, `${address} ${box.what}`).toBeGreaterThanOrEqual(0);
      }
      const legend = round.filter(({ what }) => what === "legend");
      expect(legend).toHaveLength(1);
      expect.soft([...controls, ...list].flatMap((box) => legend.filter((other) => meets(box, other)).map(() => box.what)), address).toEqual([]);
      expect.soft(controls.flatMap((box) => [...round, ...named].filter((other) => meets(box, other)).map((other) => `${box.what} on ${other.what}`)), address).toEqual([]);
      for (const { what, left, right } of named) {
        expect.soft(left, `${address} ${what}`).toBeGreaterThanOrEqual(-0.5);
        expect.soft(right, `${address} ${what}`).toBeLessThanOrEqual(plate + 0.5);
      }
      // The end of each line of the list is there to be read and to be pressed.
      for (const link of await page.locator("#rig-more-list a").all()) {
        await link.scrollIntoViewIfNeeded();
        expect.soft(await link.evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const { left, right, top, bottom } = range.getBoundingClientRect(), y = (top + bottom) / 2;
          return [left + 1, right - 1].every((x) => el.contains(document.elementFromPoint(x, y)));
        }), `${address} ${await link.textContent()}`).toBe(true);
      }
      await page.keyboard.press("Escape");
      if (isLive()) {
        await page.locator("#rig-reset").click();
        await expect(page.locator("#rig-reset")).toBeHidden();
        // One that comes now has had its room kept: no name goes for it.
        const rest = (await names(page)).named.map(({ slug }) => slug);
        expect(rest.length).toBeGreaterThan(0);
        await page.setViewportSize({ width: 1280, height: 800 });
      }
    }
  });
}

for (const [width, height] of [[701, 501], [960, 640], [1280, 800]] as const) {
  test(`at ${width} by ${height} Reset view is beside a stop's plate, and not under it`, async ({ page }) => {
    test.skip(!isLive(), "only the live stage turns");
    await cuts(page);
    await page.setViewportSize({ width, height });
    for (const address of ["/", "/levels/cabins/", "/levels/workbench/", "/landings/own/"]) {
      await open(page, address);
      await page.locator(".open-plate:visible").click();
      await expect(page.locator(".stop-plate:visible")).toBeVisible();
      await turned(page);
      const { controls, names: named, round, plate } = await there(page);
      expect(controls.map(({ what }) => what), address).toEqual(["rig-reset"]);
      expect.soft(controls[0].right, address).toBeLessThanOrEqual(plate);
      expect.soft([...round, ...named].filter((other) => meets(controls[0], other)).map(({ what }) => what), address).toEqual([]);
      await page.locator("#rig-reset").click();
      await expect(page.locator("#rig-reset")).toBeHidden();
    }
  });
}
