// Where a stop's picture stands behind its words: docs/features/the-climb.yml,
// "a-window-narrow-for-its-height", "a-window-wide-for-its-height" and
// "wider-or-lower-than-that". Over the live Rig each word is asked which part is behind
// it, so no picture is compared, and a part that is moved in the scene is still asked.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import type { LiveStage } from "../../src/scene/live/contracts.ts";
import { fit, type FrameRecord } from "../../src/rig/frame-fit.ts";
import { CABINS, FRAME, GROUND, LEGS, MERGE, open, OWN, STOPS } from "./climb.ts";
import { cuts, framesOnly, isLive, settledOn, shotOf, shown, test } from "./helpers.ts";

/** Narrow for their height, wide for it, and past either. */
const WINDOWS = [[1024, 768], [1024, 640], [1280, 1000], [1440, 1200], [1440, 789], [1366, 700], [1536, 730], [1540, 700], [1920, 900], [1280, 800]] as const;
const go = async (page: Page, address: string) => {
  await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), address);
  await shown(page, address);
  await settledOn(page, await shotOf(page, address));
};

test("the picture is moved no further than the words and the named parts need, on the first paint as over either stage", async ({ page, context }) => {
  framesOnly();
  test.setTimeout(120_000);
  await open(page, GROUND);
  const before = await context.newPage();
  await before.route(/\/(the-rig|desk-start)\.[^/]+\.js$/, () => {});
  const records = new Map<string, FrameRecord>();
  for (const [width, height] of [...WINDOWS, [1023, 700], [2200, 900], [1280, 560]] as const) {
    for (const one of [page, before]) await one.setViewportSize({ width, height });
    for (const address of STOPS) {
      await go(page, address);
      const at = `${address} at ${width} by ${height}`;
      const { file, box, placed } = await page.evaluate((address) => {
        const { host, data } = document.querySelector<TheRig>("the-rig")!, { shots, frames } = data;
        const img = document.querySelector(".frames-stage .frame-picture")!.getBoundingClientRect();
        return { file: frames!.base + frames!.files.desk[shots![address].desk[0]][1], box: host.box(), placed: { x: img.x, y: img.y, w: img.width, h: img.height } };
      }, address);
      if (!records.has(address)) records.set(address, await (await page.request.get(file)).json());
      const { x, y, w, h } = fit(records.get(address)!, box);
      expect(placed.w, at).toBeCloseTo(w, 0);
      // It is moved to the right where the window is narrow, and up or down where it is wide.
      const [over, down] = [placed.x - x, placed.y - y], narrow = width / height < 1.6;
      if (!narrow) expect(over, at).toBeCloseTo(0, 1);
      if (narrow) expect(down, at).toBeCloseTo(0, 1);
      expect(over, at).toBeGreaterThan(-0.1);
      // Never past its own edges.
      expect(placed.x, at).toBeLessThan(0.1);
      expect(placed.y, at).toBeLessThan(0.1);
      expect(placed.x + w, at).toBeGreaterThan(width - 0.1);
      expect(placed.y + h, at).toBeGreaterThan(height - 0.1);
      if (width < 1024) expect(over, at).toBeCloseTo(0, 1);
      if (!narrow && ![CABINS, FRAME, OWN, MERGE].includes(address)) expect(down, at).toBeCloseTo(0, 1);
      // Where the page paints it before any script.
      await before.goto(address);
      const painted = await before.locator("[data-frame] > .still img").first().evaluate((el) => { const { x, y } = el.getBoundingClientRect(); return { x, y }; });
      expect(Math.hypot(painted.x - placed.x, painted.y - placed.y), `painted, ${at}`).toBeLessThan(1);
      expect(await before.locator(".sentence-short").isVisible(), `the sentence, ${at}`).toBe(await page.locator(".sentence-short").isVisible());
    }
  }
});

test("nothing in focus at a stop is behind its words, every part it names is in the picture, and the Rig comes where the page was painted", async ({ page, context }) => {
  test.skip(!isLive(), "the live Rig is asked what is behind them");
  test.setTimeout(900_000);
  await cuts(page);
  await open(page, GROUND);
  // The same pages before any script of the Rig's, for where each has its own picture.
  const before = await context.newPage(), records = new Map<string, FrameRecord>();
  await before.route(/\/(the-rig|desk-start)\.[^/]+\.js$/, () => {});
  for (const [width, height] of WINDOWS) {
    for (const one of [page, before]) await one.setViewportSize({ width, height });
    for (const address of STOPS) {
      await go(page, address);
      const { file, spots } = await page.evaluate((address) => {
        const { data, stage } = document.querySelector<TheRig>("the-rig")!, { shots, frames, parts, places } = data;
        // One that stands in several places can be read at another of them.
        const named = places[document.body.dataset.stop!].callouts.map(({ part }) => part).filter((part) => !parts[part].also_on);
        return { file: frames!.base + frames!.files.desk[shots![address].desk[0]][1], spots: (named.length ? named : ["xolotl", "wyrwood"]).map((part) => ({ part, ...stage!.where(part)! })) };
      }, address);
      if (!records.has(address)) records.set(address, await (await page.request.get(file)).json());
      await before.goto(address);
      const painted = await before.locator("[data-frame] > .still").first().evaluate((el) => { const { x, y, width, height } = el.getBoundingClientRect(); return { x, y, width, height }; });
      for (const { part, x, y } of spots) {
        const [u, v] = records.get(address)!.parts[part];
        expect.soft(Math.hypot(painted.x + u * painted.width - x, painted.y + v * painted.height - y), `${part} moves as the Rig comes, ${address} at ${width} by ${height}`).toBeLessThan(2);
      }
      const { behind, outside } = await page.evaluate(() => {
        const rig = document.querySelector<TheRig>("the-rig")!, stage = rig.stage as unknown as LiveStage, { data, state: { place } } = rig;
        const station = place.at === "climb" ? place.station : 0, slug = document.body.dataset.stop!, level = ["", "01", "02", "03", "04"][station];
        const named = data.places[slug].callouts.map(({ part }) => part);
        // What a landing has in focus is painted with all that it carries.
        const list = [`landing-${slug}`, ...named, ...(slug === "prove" ? ["boat"] : [])];
        const carried = (part: string) => { for (let on: string | null = part; on; on = data.parts[on]?.on ?? null) if (list.includes(on)) return true; return false; };
        const focused = (part: string) => (station === 0 ? data.parts[part].level !== "horizon" : level ? data.parts[part].level === level : carried(part));
        stage.fixAll();
        const behind = new Set<string>();
        for (const el of document.querySelectorAll(".names h1, .names .sentence-short, .names .open-plate, .legend a")) {
          if (!el.getClientRects().length) continue;
          const range = document.createRange();
          range.selectNodeContents(el);
          // Each line of text by itself: beside a short one there is room.
          for (const { left, right, top, bottom } of range.getClientRects())
            for (let x = left; x <= right; x += 4) for (let y = top; y <= bottom; y += 4) {
              const part = stage.partAt(x, y);
              if (part && focused(part)) behind.add(`${part} behind ${el.textContent!.trim().slice(0, 16)}`);
            }
        }
        const outside = named.filter((part) => { const fix = stage.where(part); return !fix || fix.x < 5 || fix.y < 5 || fix.x > innerWidth - 5 || fix.y > innerHeight - 5; });
        return { behind: [...behind], outside };
      });
      const at = `${address} at ${width} by ${height}`;
      expect.soft(behind, at).toEqual([]);
      // Narrow for its height, a window can cut a part off at the side.
      if (width / height >= 1.6) expect.soft(outside, at).toEqual([]);
    }
  }
});

test("at 1024 by 768 Merge has its pennants beside the altimeter, and the legs their feet beside the words", async ({ page }) => {
  await cuts(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await open(page, MERGE);
  const edge = (selector: string) => page.locator(selector).evaluateAll((els) => Math.max(...els.map((el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect().right; })));
  const where = (part: string) => page.evaluate((part) => document.querySelector<TheRig>("the-rig")!.stage!.where(part)!.x, part);
  expect(await where("instruction-pennants")).toBeGreaterThan(await edge(".altimeter a"));
  await go(page, LEGS);
  // The toe is left of what the callout points to.
  expect(await where("leg-01-infra")).toBeGreaterThan(await edge(".names > *") + 60);
});
