// Shared steps for the specs of the climb by scroll.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { site } from "../../src/rig/routes.ts";
import { isLive, pictureOf, ready, settledOn, shotOf } from "./helpers.ts";

export const STOPS = site.climb;
export const [GROUND, LEGS, CABINS, BENCH, MAST, FRAME, OWN, PROVE, REVIEW, MERGE] = STOPS;

/** What a visitor on the climb has: where the page is among the stops, and each thing
 * that says where that is. */
export const climb = (page: Page) => page.evaluate(() => {
  const { state, routes, words } = document.querySelector<TheRig>("the-rig")!, { place } = state;
  const heading = document.querySelector("h1")!, height = innerHeight;
  return {
    at: Math.round(scrollY / height * 1000) / 1000,
    long: document.documentElement.scrollHeight / height,
    address: location.pathname, title: document.title, words: words?.dataset.address ?? null,
    place: place.at === "climb" ? routes.climb[place.station] : null,
    heading: heading.firstChild!.textContent, headings: document.querySelectorAll("h1").length,
    level: document.querySelector('.altimeter [aria-current="true"] span')?.textContent ?? null,
    stop: document.body.dataset.stop, entries: history.length, kept: history.state?.place?.station ?? null,
  };
});
export type Climb = Awaited<ReturnType<typeof climb>>;

/** Waits until the page is at a place among the stops. */
export const at = (page: Page, place: number, within = 0.05) =>
  expect.poll(async () => Math.abs((await climb(page)).at - place) <= within, { timeout: isLive() ? 90_000 : 5_000 }).toBe(true);

/** Opens an address and waits until the visitor is there and the page is the climb's. */
export async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
  // The pointer is over the Rig, and not over what stands round it.
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.6, height * 0.3);
}

/** Notes the page's place at each frame, and what says where it is, until it is read. */
export const watch = (page: Page) => page.evaluate(() => {
  const seen: [number, number, string][] = [];
  Object.assign(window, { seen });
  (function look(now) {
    seen.push([now, scrollY / innerHeight, document.body.dataset.stop!]);
    requestAnimationFrame(look);
  })(performance.now());
});
export const watched = (page: Page) => page.evaluate(() => (window as unknown as { seen: [number, number, string][] }).seen);

/** A button that is held, which keeps the page from being carried on, and let go again. It
 * is on nothing: a press on the Rig would open what is under it. */
export const hold = (page: Page) => page.evaluate(() => void document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, buttons: 1 })));
export const letGo = (page: Page) => page.evaluate(() => void document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, buttons: 0 })));

/** Scrolls as a hand on a wheel does, in windows. */
export const wheel = async (page: Page, windows: number) => page.mouse.wheel(0, Math.round(windows * page.viewportSize()!.height));

/** What a visitor has at one moment: where the page is among the stops, the stop whose
 * picture they see or saw last, and not one that has been asked for, that of the address, of
 * the words, of the names and of what a screen reader was told last, how many parts are
 * named, and whether they see paper in place of a picture. `asked` is the stop whose picture
 * the stage was asked for last. */
type Has = { asked: number; paper: boolean; at: number; picture: number; address: number; words: number; names: string; said: string; parts: number };
type Way = { past: [from: number, to: number] } | { each: number[]; pause?: number } | { any: [at: number, pause: number][] };
/** Scrolls by the page's own clock, and gives what the visitor had at each frame until a
 * while after, with each time a picture took another's place, and when the scrolling ended.
 * It goes past a stop every 300 ms without a rest; or to each stop in turn, 245 ms apart or
 * more, so that the page has come to rest at each; or to any place, and stays there for so long. */
export const scrolled = (page: Page, way: Way) => page.evaluate((way) => new Promise<{ frames: (Has & { time: number })[]; pictures: { stop: number; time: number }[]; stopped: number }>((done) => {
  const rig = document.querySelector<TheRig>("the-rig")!, { climb } = rig.routes, start = performance.now(), frames: (Has & { time: number })[] = [];
  const live = () => (rig.stage as unknown as { view: string }).view;
  let stopped = Infinity, shot = rig.stage!.kind === "live" ? live() : (rig.stage as unknown as { root: HTMLElement }).root.dataset.shot;
  rig.on("picture", () => { shot = live(); });
  /** Where the page is to be so long after the start, and whether that is the last place. */
  function to(gone: number): [number, boolean] {
    if ("past" in way) {
      const [from, last] = way.past, over = gone / 300 >= Math.abs(last - from);
      return [over ? last : from + Math.sign(last - from) * gone / 300, over];
    }
    let left = gone;
    const all = "each" in way ? way.each.map((at) => [at, way.pause ?? 245]) : way.any, i = all.findIndex(([, pause]) => (left -= pause) < 0);
    return i < 0 || i === all.length - 1 ? [all.at(-1)![0], true] : [all[i][0], false];
  }
  (function on() {
    const time = performance.now(), stage = rig.stage!;
    if (stopped === Infinity) {
      const [at, last] = to(time - start);
      scrollTo(0, innerHeight * at);
      if (last) stopped = time;
    }
    let paper = false, asked = live();
    if (stage.kind === "frames") {
      const { root } = stage as unknown as { root: HTMLElement }, veil = root.querySelector<HTMLElement>(".veil")!, high = (el: Element) => Number(getComputedStyle(el).zIndex) || 0;
      shot = root.dataset.shot || shot;
      asked = root.dataset.wanted!;
      paper = !veil.hidden && ![...root.querySelectorAll("img.frame-picture")].some((el) => high(el) > high(veil));
    }
    const stopOf = (shot: string | undefined) => climb.findIndex((address) => rig.data.shots![address][stage.set][0] === shot);
    frames.push({
      time, paper, asked: stopOf(asked), at: scrollY / innerHeight, parts: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length,
      picture: stopOf(shot),
      address: climb.indexOf(location.pathname), words: climb.indexOf(rig.words!.dataset.address!),
      names: document.querySelector("h1")!.firstChild!.textContent!, said: document.querySelector(".stop-said")!.textContent!,
    });
    if (time < stopped + 2500) return void requestAnimationFrame(on);
    const pictures = frames.filter(({ picture }, i) => i > 0 && picture !== frames[i - 1].picture).map(({ picture, time }) => ({ stop: picture, time }));
    done({ frames, pictures, stopped });
  })();
}), way);
/** Has a desk's picture come so many milliseconds late, each time it is asked for, or with
 * no address every one of them. */
export const late = async (page: Page, address: string | null, ms: number) => page.route(address ? pictureOf(await shotOf(page, address), "desk") : /\/frames\/[^/]+\.desk\.[^/]+\.webp$/, async (route) => {
  await new Promise((done) => setTimeout(done, ms));
  await route.continue().catch(() => {});
});
/** The most of them that fall within one second. */
export const most = (places: { time: number }[]) => Math.max(...places.map(({ time }) => places.filter((other) => other.time >= time && other.time < time + 1000).length));

/** Waits until the page is at rest at a stop, with its words. */
export async function rests(page: Page, address: string) {
  await expect.poll(async () => { const { at, address, words, place } = await climb(page); return { at: Math.abs(at - Math.round(at)) < 0.201 ? Math.round(at) : at, address, words, place }; }, { timeout: isLive() ? 90_000 : 15_000 })
    .toEqual({ at: STOPS.indexOf(address), address, words: address, place: address });
}

/** What went on, to be read where something of it is wrong. */
const told = (pictures: { stop: number; time: number }[], from: number) => pictures.map(({ stop, time }) => `${stop} at ${Math.round(time - from)}`).join(", ");
/** A long scroll past the stops, from one to another. One picture takes another's place at
 * most in a second on the way, and never more than two in any: the second is that of the
 * stop where the scrolling ends, which comes at once. A picture that is asked for on the way
 * can be late, by so many milliseconds. */
export async function sweeps(page: Page, [from, to]: [number, number], [slow, ms]: [address: string, ms: number] = ["", 0]) {
  await open(page, STOPS[from]);
  await page.waitForTimeout(1200);
  if (ms) await late(page, slow, ms);
  const { frames, pictures, stopped } = await scrolled(page, { past: [from, to] }), all = told(pictures, stopped);
  // The last is of the stop where they are. It is asked for once the page has been still for
  // 150 ms, and is there as soon as it can be.
  expect(pictures.at(-1)!.stop, all).toBe(to);
  expect(frames.find(({ time, asked }) => time >= stopped && asked === to)!.time - stopped, `the picture where the scrolling stops: ${all}`).toBeLessThan(300);
  expect(pictures.at(-1)!.time - stopped, all).toBeLessThan(1000);
  const way = pictures.filter(({ time }) => time < stopped);
  expect(way.length, `on the way as well: ${all}`).toBeGreaterThan(0);
  if (ms) expect(way.map(({ stop }) => STOPS[stop]), "the late one is there").toContain(slow);
  for (const [i, { time }] of way.entries()) if (i) expect(time - way[i - 1].time, `one in a second on the way: ${all}`).toBeGreaterThanOrEqual(1000);
  expect(most(pictures), `two in any second: ${all}`).toBeLessThanOrEqual(2);
  expect(frames.filter(({ time, paper }) => paper && time < stopped).map(({ time }) => Math.round(time - stopped)), "no paper on the way").toEqual([]);
  await settledOn(page, await shotOf(page, STOPS[to]));
}

/** Four stops, one every 480 ms, with every picture 450 ms on its way: each comes as the
 * page goes on to the next. It stands until the next is there, and is not under paper again
 * a moment after it came. The page goes down the Rig, where none is fetched ahead. */
export async function slowly(page: Page) {
  await open(page, FRAME);
  await page.waitForTimeout(1200);
  await late(page, null, 450);
  const { frames, pictures, stopped } = await scrolled(page, { each: [4, 3, 2, 1], pause: 480 }), all = told(pictures, stopped);
  expect(pictures.at(-1)!.stop, all).toBe(1);
  expect(frames.filter(({ paper }) => paper).map(({ time }) => Math.round(time - stopped)), `no paper: ${all}`).toEqual([]);
  // At each of these the page has stopped, and the stop's picture comes as soon as it can.
  // That is no sooner than 450 ms after the last one, and twice in a second at most.
  for (const [i, { time }] of pictures.entries()) if (i > 1) expect(time - pictures[i - 1].time, `how long it stood: ${all}`).toBeGreaterThan(400);
  expect(most(pictures), `two in any second: ${all}`).toBeLessThanOrEqual(2);
}

/** A picture that takes long. The last one stays for a second, and then there is paper that
 * says so, until it comes. */
export async function long(page: Page) {
  await open(page, GROUND);
  await page.waitForTimeout(1200);
  await late(page, BENCH, 1700);
  const { frames, pictures, stopped } = await scrolled(page, { each: [3] }), papered = frames.filter(({ paper }) => paper), after = (time: number) => time - stopped;
  expect(papered.length).toBeGreaterThan(0);
  expect(after(papered[0].time)).toBeGreaterThan(1100);
  expect(after(papered[0].time)).toBeLessThan(1500);
  expect(papered.every(({ picture }) => picture === 0), "with the ground's picture before it").toBe(true);
  expect(pictures.at(-1)!.stop).toBe(3);
  expect(after(pictures[0].time)).toBeGreaterThan(1700);
}

/** However the page is scrolled and however late each picture comes, no third takes another's
 * place within one second. */
export async function never(page: Page, seed: number) {
  // The same each time, for a run that fails to be had again.
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  await open(page, GROUND);
  await page.route(/\/frames\/[^/]+\.desk\.[^/]+\.webp$/, async (route) => {
    await new Promise((done) => setTimeout(done, next() < 0.4 ? 0 : next() * 900));
    await route.continue().catch(() => {});
  });
  await page.waitForTimeout(1200);
  const any = Array.from({ length: 45 }, (): [number, number] => [Math.round(next() * 90) / 10, 40 + next() * (next() < 0.5 ? 120 : 600)]);
  const { pictures } = await scrolled(page, { any });
  expect(pictures.length).toBeGreaterThan(5);
  expect(most(pictures), told(pictures, pictures[0].time)).toBeLessThanOrEqual(2);
}

/** Three short scrolls in a row, each to the next stop, with a rest at each. The third
 * picture would be one too many in a second, and waits. Nothing else does: the address, the
 * words and what is said are the third stop's as soon as the page has been still for long
 * enough. The first picture can be late, by so many milliseconds. */
export async function successive(page: Page, stops: [number, number, number], ms = 0) {
  await open(page, GROUND);
  const last = STOPS[stops[2]], name = await page.evaluate((stop) => document.querySelector<TheRig>("the-rig")!.data.places[stop].name, last.split("/").at(-2)!);
  // The words are there by then, so that no time of the network's is in it. A picture that
  // is to be late has not been shown before, for a browser would have it.
  if (ms) await late(page, STOPS[stops[0]], ms);
  else for (const stop of [...stops, 0]) {
    await page.evaluate((stop) => scrollTo(0, innerHeight * stop), stop);
    await rests(page, STOPS[stop]);
  }
  await page.waitForTimeout(1200);
  const { frames, pictures, stopped } = await scrolled(page, { each: stops });
  const since = (what: string, is: (has: (typeof frames)[number]) => boolean) => {
    const first = frames.find((has) => has.time >= stopped && is(has));
    expect(first, `${what}, at any time`).toBeDefined();
    return first!.time - stopped;
  };
  const came = {
    names: since("the names", ({ names }) => names === name), address: since("the address", ({ address }) => address === stops[2]),
    words: since("the words", ({ words }) => words === stops[2]), said: since("what is said", ({ said }) => said === name),
  };
  // 150 ms, and as long again for a busy machine. Words that are fetched take a little more.
  for (const [what, after] of Object.entries(came)) expect(after, `${what}: ${JSON.stringify(came)}`).toBeLessThan(ms ? 450 : 300);
  expect(most(pictures), `two in any second: ${told(pictures, stopped)}`).toBeLessThanOrEqual(2);
  expect(pictures.at(-1)!.stop, told(pictures, stopped)).toBe(stops[2]);
  // It comes a second after the last but one before it, and not much later.
  const third = pictures.at(-3);
  if (third) expect(pictures.at(-1)!.time - third.time, told(pictures, stopped)).toBeLessThan(1300);
  await settledOn(page, await shotOf(page, last));
  await rests(page, last);
}

/** The parts that are named on the picture, with where each name is. */
export const named = (page: Page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".callouts:not([data-veiled]) > .callout")].map((el) => {
  const { x, y } = el.getBoundingClientRect();
  return [el.id, [Math.round(x), Math.round(y)]];
})) as Record<string, number[]>);

/** The names of the parts are on the picture while the page is at rest and not as it goes
 * by: they leave as it is scrolled out of the pause, and none comes with a stop on the way. */
export async function namedAtRest(page: Page) {
  const names = () => page.locator(".callouts:not([data-veiled]) > .callout"), to = (at: number) => page.evaluate((at) => scrollTo(0, innerHeight * at), at);
  const frame = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  await open(page, LEGS);
  await expect(names().first()).toBeVisible();
  const legs = await named(page);
  await to(1.15);
  await page.waitForTimeout(400);
  expect(await named(page), "inside the pause").toEqual(legs);
  // Kept there by a button that is down, still nearest to the legs.
  await hold(page);
  await to(1.3);
  await frame();
  expect(await named(page), "out of it").toEqual({});
  await expect.poll(() => named(page), { message: "at rest there" }).toEqual(legs);
  await to(0);
  await letGo(page);
  await rests(page, GROUND);
  await page.waitForTimeout(1200);
  const { frames, stopped } = await scrolled(page, { past: [0, 8] });
  const going = frames.filter(({ time, at }) => at > 0.21 && time < stopped);
  expect(going.length).toBeGreaterThan(20);
  expect(going.filter(({ parts }) => parts), "on the way").toEqual([]);
  const first = frames.find(({ time, parts }) => time >= stopped && parts);
  // Software can take longer than that to draw the picture that they come with.
  if (first || !isLive()) expect(first, "where it stops").toMatchObject({ at: 8, picture: 8, names: "Review" });
  await settledOn(page, await shotOf(page, REVIEW));
  await expect(names().first()).toBeVisible();
}
