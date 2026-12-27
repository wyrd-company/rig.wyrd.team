// Shared steps for the specs of the climb by scroll.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { site } from "../../src/rig/routes.ts";
import { isLive, ready, settledOn, shotOf } from "./helpers.ts";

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

/** What a visitor has at one moment: where the page is among the stops, the stop that the
 * picture is of, which the stage has drawn or asked for, that of the address, of the words,
 * of the names and of what a screen reader was told last, and how many parts are named. */
type Has = { at: number; picture: number; address: number; words: number; names: string; said: string; parts: number };
/** Scrolls by the page's own clock, and gives what the visitor had at each frame until a
 * while after, with each time a picture took another's place, and when the scrolling ended.
 * Either past a stop every 300 ms without a rest, or to each stop in turn, 245 ms apart, so
 * that the page has come to rest at each. */
export const scrolled = (page: Page, how: "past" | "to each", last: number) => page.evaluate(({ how, last }) => new Promise<{ frames: (Has & { time: number })[]; pictures: { stop: number; time: number }[]; stopped: number }>((done) => {
  const rig = document.querySelector<TheRig>("the-rig")!, { climb } = rig.routes, start = performance.now(), frames: (Has & { time: number })[] = [];
  let stopped = Infinity;
  (function on() {
    const time = performance.now(), stage = rig.stage!, gone = time - start;
    const at = Math.min(last, how === "past" ? gone / 300 : 1 + Math.floor(gone / 245));
    if (stopped === Infinity) {
      scrollTo(0, innerHeight * at);
      if (at === last) stopped = time;
    }
    const shot = stage.kind === "live" ? (stage as unknown as { view: string }).view : (stage as unknown as { root: HTMLElement }).root.dataset.wanted;
    frames.push({
      time, at: scrollY / innerHeight, parts: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length,
      picture: climb.findIndex((address) => rig.data.shots![address][stage.set][0] === shot),
      address: climb.indexOf(location.pathname), words: climb.indexOf(rig.words!.dataset.address!),
      names: document.querySelector("h1")!.firstChild!.textContent!, said: document.querySelector(".stop-said")!.textContent!,
    });
    if (time < stopped + 1500) return void requestAnimationFrame(on);
    const pictures = frames.filter(({ picture }, i) => i > 0 && picture !== frames[i - 1].picture).map(({ picture, time }) => ({ stop: picture, time }));
    done({ frames, pictures, stopped });
  })();
}), { how, last });
/** The most of them that fall within one second. */
export const most = (places: { time: number }[]) => Math.max(...places.map(({ time }) => places.filter((other) => other.time >= time && other.time < time + 1000).length));

/** Waits until the page is at rest at a stop, with its words. */
export async function rests(page: Page, address: string) {
  await expect.poll(async () => { const { at, address, words, place } = await climb(page); return { at: Math.abs(at - Math.round(at)) < 0.201 ? Math.round(at) : at, address, words, place }; }, { timeout: isLive() ? 90_000 : 15_000 })
    .toEqual({ at: STOPS.indexOf(address), address, words: address, place: address });
}

/** Three short scrolls in a row, each to the next stop, with a rest at each. The third
 * picture would be one too many in a second, and waits. Nothing else does: the address, the
 * words and what is said are the third stop's as soon as the page has been still for long
 * enough. */
export async function successive(page: Page) {
  await open(page, GROUND);
  // The words of all three are there by then, so that no time of the network's is in it.
  for (const [stop, address] of [[1, LEGS], [2, CABINS], [3, BENCH], [0, GROUND]] as const) {
    await page.evaluate((stop) => scrollTo(0, innerHeight * stop), stop);
    await rests(page, address);
  }
  await page.waitForTimeout(1200);
  const { frames, pictures, stopped } = await scrolled(page, "to each", 3);
  const since = (what: string, is: (has: (typeof frames)[number]) => boolean) => {
    const first = frames.find((has) => has.time >= stopped && is(has));
    expect(first, `${what}, at any time`).toBeDefined();
    return first!.time - stopped;
  };
  const came = {
    names: since("the names", ({ names }) => names === "Workbench"), address: since("the address", ({ address }) => address === 3),
    words: since("the words", ({ words }) => words === 3), said: since("what is said", ({ said }) => said === "Workbench"),
  };
  const all = JSON.stringify({ came, pictures: pictures.map(({ stop, time }) => [stop, Math.round(time - stopped)]) });
  // 150 ms, and as long again for a busy machine.
  for (const [what, after] of Object.entries(came)) expect(after, `${what}: ${all}`).toBeLessThan(300);
  expect(most(pictures), all).toBeLessThanOrEqual(2);
  expect(pictures.at(-1)!.stop, all).toBe(3);
  // It comes a second after the first of them, and not much later.
  expect(pictures.at(-1)!.time - pictures[0].time, all).toBeLessThan(1250);
  await settledOn(page, await shotOf(page, BENCH));
  await rests(page, BENCH);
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
  const { frames, stopped } = await scrolled(page, "past", 8);
  const going = frames.filter(({ time, at }) => at > 0.21 && time < stopped);
  expect(going.length).toBeGreaterThan(20);
  expect(going.filter(({ parts }) => parts), "on the way").toEqual([]);
  const first = frames.find(({ time, parts }) => time >= stopped && parts);
  // Software can take longer than that to draw the picture that they come with.
  if (first || !isLive()) expect(first, "where it stops").toMatchObject({ at: 8, picture: 8, names: "Review" });
  await settledOn(page, await shotOf(page, REVIEW));
  await expect(names().first()).toBeVisible();
}
