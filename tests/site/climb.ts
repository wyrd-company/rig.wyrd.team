// Shared steps for the specs of the climb by scroll.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { site } from "../../src/rig/routes.ts";
import { broken, seen, wanders, type Late, type Moment, type Step } from "./climb-rules.ts";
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
 * named, and whether they see paper in place of a picture. */
type Has = { paper: boolean; at: number; picture: number; address: number; words: number; names: string; said: string; parts: number };
type Way = { past: [from: number, to: number] } | { each: number[] };
/** Scrolls by the page's own clock, and gives what the visitor had at each frame until a
 * while after, with each time a picture took another's place, and when the scrolling ended.
 * It goes past a stop every 300 ms without a rest; or to each stop in turn, 245 ms apart, so
 * that the page has come to rest at each. */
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
    const i = Math.min(way.each.length - 1, Math.floor(gone / 245));
    return [way.each[i], i === way.each.length - 1];
  }
  (function on() {
    const time = performance.now(), stage = rig.stage!;
    if (stopped === Infinity) {
      const [at, last] = to(time - start);
      scrollTo(0, innerHeight * at);
      if (last) stopped = time;
    }
    let paper = false;
    if (stage.kind === "frames") {
      const { root } = stage as unknown as { root: HTMLElement }, veil = root.querySelector<HTMLElement>(".veil")!, high = (el: Element) => Number(getComputedStyle(el).zIndex) || 0;
      shot = root.dataset.shot || shot;
      paper = !veil.hidden && ![...root.querySelectorAll("img.frame-picture")].some((el) => high(el) > high(veil));
    }
    const stopOf = (shot: string | undefined) => climb.findIndex((address) => rig.data.shots![address][stage.set][0] === shot);
    frames.push({
      time, paper, at: scrollY / innerHeight, parts: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length,
      picture: stopOf(shot),
      address: climb.indexOf(location.pathname), words: climb.indexOf(rig.words!.dataset.address!),
      names: document.querySelector("h1")!.firstChild!.textContent!, said: document.querySelector(".stop-said")!.textContent!,
    });
    if (time < stopped + 2500) return void requestAnimationFrame(on);
    const pictures = frames.filter(({ picture }, i) => i > 0 && picture !== frames[i - 1].picture).map(({ picture, time }) => ({ stop: picture, time }));
    done({ frames, pictures, stopped });
  })();
}), way);
/** Has a desk's picture come so many milliseconds late, each time it is asked for. */
export const late = async (page: Page, address: string, ms: number) => page.route(pictureOf(await shotOf(page, address), "desk"), async (route) => {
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
  // The last is of the stop where they are. It is got once the page has been still for
  // 150 ms, and is there as soon as it can be.
  expect(pictures.at(-1)!.stop, all).toBe(to);
  expect(pictures.at(-1)!.time - stopped, `the picture where the scrolling stops: ${all}`).toBeLessThan(800);
  const way = pictures.filter(({ time }) => time < stopped);
  expect(way.length, `on the way as well: ${all}`).toBeGreaterThan(0);
  if (ms) expect(way.map(({ stop }) => STOPS[stop]), "the late one is there").toContain(slow);
  for (const [i, { time }] of way.entries()) if (i) expect(time - way[i - 1].time, `one in a second on the way: ${all}`).toBeGreaterThanOrEqual(1000);
  expect(most(pictures), `two in any second: ${all}`).toBeLessThanOrEqual(2);
  expect(frames.filter(({ time, paper }) => paper && time < stopped).map(({ time }) => Math.round(time - stopped)), "no paper on the way").toEqual([]);
  await settledOn(page, await shotOf(page, STOPS[to]));
}

/** Does what a visitor does, by the page's own clock, and gives every frame of it. */
export const goes = (page: Page, way: Step[]) => page.evaluate((way) => new Promise<Moment[]>((done) => {
  const rig = document.querySelector<TheRig>("the-rig")!, { climb } = rig.routes, moments: Moment[] = [], status = document.querySelector(".rig-status")!;
  const root = () => (rig.stage as unknown as { root: HTMLElement }).root, heads = climb.map((address) => rig.data.places[address.split("/").at(-2) || "ground"].name);
  const stopOf = (shot: string | undefined) => climb.findIndex((address) => rig.data.shots![address].desk[0] === shot);
  const high = (el: Element) => Number(getComputedStyle(el).zIndex) || 0;
  const box = (el: Element | null | undefined) => {
    const { x, y, width } = el?.getBoundingClientRect() ?? {};
    return el ? [x, y, width].map((edge) => Math.round(edge!)).join(",") : undefined;
  };
  const steps = [...way];
  let step = steps.shift(), begun = performance.now(), from = scrollY / innerHeight, y = scrollY, picture = stopOf(root().dataset.shot), chose = false;
  (function on() {
    if (!step) return void done(moments);
    const time = performance.now(), gone = time - begun;
    let moved: Moment["moved"] = Math.abs(scrollY - y) < 1 ? undefined : chose ? "put" : "carried", over = false, link: number | undefined;
    if ("to" in step) {
      const share = step.in ? Math.min(1, gone / step.in) : 1, to = Math.round(innerHeight * (from + (step.to - from) * share));
      if (Math.abs(to - scrollY) >= 1) {
        scrollTo(0, to);
        moved = "scrolled";
        chose = false;
      }
      over = share === 1;
    } else if ("link" in step) {
      link = step.link;
      chose = true;
      document.querySelector<HTMLElement>(`.altimeter a[href="${climb[link]}"]`)!.click();
      over = true;
    } else over = gone >= step.wait;
    y = scrollY;
    const stage = root(), veil = stage.querySelector<HTMLElement>(".veil")!, shown = [...stage.querySelectorAll<HTMLElement>("img.frame-picture")].at(-1);
    const paper = !veil.hidden && !(shown && high(shown) > high(veil));
    if (!paper) picture = stopOf(shown?.dataset.shot);
    moments.push({
      time, moved, chose: link, picture, paper, nearest: Math.floor(scrollY / innerHeight + 0.5),
      stands: paper ? undefined : box(shown), fades: box(stage.querySelector("img.cut")),
      failed: status.querySelector("a") ? climb.indexOf(status.querySelector("a")!.getAttribute("href")!) : null,
      parts: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length,
      heading: Math.max(0, heads.indexOf(document.querySelector("h1")!.firstChild!.textContent!)),
    });
    if (over) {
      step = steps.shift();
      begun = time;
      from = scrollY / innerHeight;
    }
    requestAnimationFrame(on);
  })();
}), way);
/** Has each stop's picture come so late, or fail. */
export async function lates(page: Page, late: Late) {
  const shots = await page.evaluate(() => {
    const { data, routes } = document.querySelector<TheRig>("the-rig")!;
    return routes.climb.map((address) => data.shots![address].desk[0]);
  });
  await page.route(/\/frames\/[^/]+\.desk\.[^/]+\.webp$/, async (route) => {
    const ms = late[shots.indexOf(/frames\/([^.]+)\./.exec(route.request().url())![1])];
    if (ms === null) return route.abort();
    if (ms) await new Promise((over) => setTimeout(over, ms));
    await route.continue().catch(() => {});
  });
}
/** How late a page can be with what it is told to do, and a picture that has come with being
 * shown, on a busy machine. */
const SLACK = 450;
/** A visitor's way from a stop, held to every rule of climb-rules.ts. `what` is told where one
 * is broken. Gives each time that a picture took another's place and that there was paper,
 * from when they scrolled last. */
export async function rules(page: Page, from: number, way: Step[], late: Late, what = "") {
  await open(page, STOPS[from]);
  await page.waitForTimeout(1200);
  await lates(page, late);
  const moments = await goes(page, [...way, { wait: 2500 + Math.max(0, ...late.map((ms) => ms ?? 0)) }]), said = seen(moments).join("\n");
  expect(broken(moments, late, SLACK), `${what}\n${JSON.stringify({ from, way, late })}\n${said}\n`).toEqual([]);
  const ended = moments.findLast(({ moved }) => moved === "scrolled")?.time ?? moments[0].time;
  const turns = moments.map((now, i) => ({ ...now, after: now.time - ended, was: moments[i - 1] ?? now }));
  return {
    moments, said,
    changes: turns.filter(({ picture, paper, was }) => !paper && (picture !== was.picture || was.paper)).map(({ picture, after }) => ({ stop: picture, after })),
    papers: turns.filter(({ paper, was }) => paper && !was.paper).map(({ after }) => after),
  };
}
/** A visitor who does as they like, from a seed. */
export async function wanderer(page: Page, seed: number) {
  const { way, late } = wanders(seed, 11);
  await rules(page, seed % 10, way, late, `CLIMB_SEED=${seed} has it again.`);
  // Everything names one place in the end, and it is where the page is.
  const { at, address, place, words } = await climb(page), stop = Math.round(at);
  expect(at).toBeCloseTo(stop, 1);
  expect({ address, place, words }).toEqual({ address: STOPS[stop], place: STOPS[stop], words: STOPS[stop] });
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
  await open(page, LEGS);
  await expect(names().first()).toBeVisible();
  const legs = await named(page);
  await to(1.15);
  await page.waitForTimeout(400);
  expect(await named(page), "inside the pause").toEqual(legs);
  // Kept there by a button that is down, still nearest to the legs.
  await hold(page);
  expect(await page.evaluate(() => new Promise<boolean>((done) => {
    scrollTo(0, innerHeight * 1.3);
    let frames = 0;
    (function look() {
      const none = !document.querySelector(".callouts:not([data-veiled]) > .callout");
      if (none || ++frames > 5) done(none);
      else requestAnimationFrame(look);
    })();
  })), "gone within a frame or two, out of it").toBe(true);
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
