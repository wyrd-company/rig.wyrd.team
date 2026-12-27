// The controls at the foot of the picture beside a plate, in a window with little room
// for them: each is whole, on nothing else and can be pressed, and so is what they list.
// Over both stages. Only the live one turns, and so has Reset view.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { cuts, isLive, ready, settledOn, shotOf, shown, test } from "./helpers.ts";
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

/** What is wrong with the controls and their open list as they stand: past an edge of
 * what is clear, on something else, or not what a press at its middle or at the end of a
 * line comes to. */
const wrong = (page: Page, controls: string[], width: number) => page.evaluate(([controls, width]) => {
  const { host } = document.querySelector<TheRig>("the-rig")!, found: string[] = [];
  if (innerWidth !== width || !host.picture.arrived || Math.abs(host.box().width - document.querySelector(".callouts")!.clientWidth) > 1) return ["not there yet"];
  const there = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter((el) => el.getClientRects().length && el.offsetWidth);
  const name = (el: Element) => el.id || el.className || el.textContent, at = (el: Element) => el.getBoundingClientRect();
  const plate = Math.min(...there(".panel, .stop-plate").map((el) => at(el).left));
  const own = there(".foot button"), list = there("#rig-more-list"), round = there("[data-keep-clear]"), names = there(".callouts > a");
  if (own.map(name).join() !== controls.join()) found.push(`the controls are ${own.map(name)}`);
  const hit = (el: Element, x: number, y: number, what: string) => { if (!el.contains(document.elementFromPoint(x, y))) found.push(`${what} is under ${name(document.elementFromPoint(x, y) ?? document.body)}`); };
  for (const el of [...own, ...list]) {
    const { left, right, top, bottom } = at(el);
    if (left < 0 || right > plate || top < 0) found.push(`${name(el)} from ${Math.round(left)} to ${Math.round(right)}, and the plate is at ${Math.round(plate)}`);
    for (const other of [...round.filter((other) => !list.includes(el) || other.matches(".legend")), ...(list.includes(el) ? [] : names)]) {
      const box = at(other);
      if (left < box.right && box.left < right && top < box.bottom && box.top < bottom) found.push(`${name(el)} on ${name(other)}`);
    }
  }
  for (const el of own) hit(el, (at(el).left + at(el).right) / 2, (at(el).top + at(el).bottom) / 2, name(el));
  for (const link of list[0]?.querySelectorAll("a") ?? []) {
    link.scrollIntoView({ block: "nearest" });
    const range = document.createRange();
    range.selectNodeContents(link);
    const { left, right, top, bottom } = range.getBoundingClientRect();
    for (const x of [left + 1, right - 1]) hit(link, x, (top + bottom) / 2, link.textContent!);
  }
  return found;
}, [controls, width] as const);
/** Goes there as a link of the page does. */
async function follow(page: Page, address: string) {
  await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), address);
  await shown(page, address);
  await settledOn(page, await shotOf(page, address));
}
/** Every width from the least that a desk has to where nothing changes any more. */
const WIDTHS = [...[720, 800, 880, 936], ...Array.from({ length: 24 }, (_, i) => 940 + 16 * i)];

// The legend beside a plate keeps the columns that it had at the last stop, so what stands
// beside it has more room or less by the way that the visitor came.
for (const stop of ["/levels/cabins/", "/levels/workbench/", "/landings/merge/"]) {
  test(`from ${stop} a rack's controls and their list are whole in a window of any width`, async ({ page }) => {
    await cuts(page);
    await page.setViewportSize({ width: 1280, height: 640 });
    await open(page, stop);
    // The manifest first: it has the legend as the stop had it.
    await page.locator('[data-mode="manifest"]').click();
    await shown(page, "/manifest/");
    await follow(page, PLANNING);
    await turned(page);
    await page.locator("#rig-more").click();
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 640 });
      await expect.soft.poll(() => wrong(page, isLive() ? ["rig-more", "rig-reset"] : ["rig-more"], width), { message: `${width} wide`, timeout: isLive() ? 15_000 : 4_000 }).toEqual([]);
    }
  });
}

test("a press on More from Cabins and the manifest opens the list, and a tool in it", async ({ page }) => {
  await cuts(page);
  for (const width of [960, 1024]) {
    await page.setViewportSize({ width, height: 640 });
    await open(page, "/levels/cabins/");
    await page.locator('[data-mode="manifest"]').click();
    await shown(page, "/manifest/");
    await follow(page, PLANNING);
    // The browser's own fade is over the page for a moment.
    await expect.poll(() => wrong(page, ["rig-more"], width)).toEqual([]);
    const { x, y, width: across, height } = (await page.locator("#rig-more").boundingBox())!;
    await page.mouse.click(x + across / 2, y + height / 2);
    await expect(page.locator("#rig-more-list")).toBeVisible();
    expect(await page.evaluate(() => location.pathname)).toBe(PLANNING);
    const range = await page.locator("#rig-more-gh-vault-agent-app-token").evaluate((el) => {
      el.scrollIntoView({ block: "nearest" });
      const range = document.createRange();
      range.selectNodeContents(el);
      const { right, top, bottom } = range.getBoundingClientRect();
      return { x: right - 2, y: (top + bottom) / 2 };
    });
    await page.mouse.click(range.x, range.y);
    await shown(page, "/parts/gh-vault-agent-app-token/");
  }
});

for (const address of ["/", "/levels/cabins/", "/levels/workbench/", "/landings/frame/", "/landings/own/", "/landings/merge/"]) {
  test(`Reset view is beside the open plate of ${address}, and not under it, in a window of any width`, async ({ page }) => {
    test.skip(!isLive(), "only the live stage turns");
    await cuts(page);
    await page.setViewportSize({ width: 1280, height: 640 });
    await open(page, address);
    await page.locator(".open-plate:visible").click();
    await expect(page.locator(".stop-plate:visible")).toBeVisible();
    await turned(page);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 640 });
      await expect.soft.poll(() => wrong(page, ["rig-reset"], width), { message: `${width} wide`, timeout: 15_000 }).toEqual([]);
    }
    for (const [width, height] of [[701, 501], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      await expect.soft.poll(() => wrong(page, ["rig-reset"], width), { message: `${width} by ${height}`, timeout: 15_000 }).toEqual([]);
    }
    await page.locator("#rig-reset").click();
    await expect(page.locator("#rig-reset")).toBeHidden();
  });
}
