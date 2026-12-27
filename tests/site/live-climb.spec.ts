// The camera on the climb by scroll, over the live stage: docs/features/the-climb.yml,
// "The camera's place follows the page's" and "Choosing a place flies there, and the page
// goes with it". How the camera eases is held to its figures without a browser, in
// src/scene/live/climb.test.mjs. This is that the page and the camera go together.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { BENCH, CABINS, climb, FRAME, GROUND, hold, LEGS, letGo, MAST, most, named, namedAtRest, open, rests, REVIEW, scrolled, successive, wheel } from "./climb.ts";
import { settledOn, shotOf, test } from "./helpers.ts";
import { rig, uncovered } from "./live.ts";

const STEP = Math.PI / 36;

/** Parts high and low on the Rig, whose places on the screen tell where the camera is. */
const PARTS = ["openbao-vault", "menagerie-crane", "wyrwood", "boat", "landing-frame", "landing-merge"];
/** Has nothing drawn. Where the camera and each part are is worked out all the same, and
 * there are dozens of pictures to a flight, by the page's own clock, where software draws
 * a handful. To be called before the page is opened. */
const undrawn = (page: Page) => page.addInitScript(() => {
  for (const draw of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"] as const) WebGL2RenderingContext.prototype[draw] = () => {};
});
/** Notes, at each picture, where the page and the camera are, and when that was. At the
 * twelfth picture of a flight the page is scrolled on by `then`, in windows. */
const note = (page: Page, then = 0) => rig(page, (rig, { parts, then }) => {
  const { stage } = rig, pictures: unknown[] = ((window as unknown as { pictures: unknown[] }).pictures = []);
  let flown = 0;
  rig.on("picture", () => {
    pictures.push({
      time: document.timeline.currentTime, at: scrollY / innerHeight, view: stage.view, flying: stage.flying, arrived: rig.host.picture.arrived,
      tags: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length,
      spots: parts.map((part) => { const fix = stage.where(part); return fix && [fix.x, fix.y]; }),
    });
    if (stage.flying && ++flown === 12 && then) setTimeout(() => scrollBy(0, innerHeight * then));
  });
}, { parts: PARTS, then });
type Picture = { time: number; at: number; view: string; flying: boolean; arrived: boolean; tags: number; spots: ([number, number] | null)[] };
const noted = (page: Page) => page.evaluate(() => (window as unknown as { pictures: Picture[] }).pictures);
const median = (all: number[]) => all.toSorted((a, b) => a - b)[Math.floor(all.length / 2)];
/** That the camera has no jump between the pictures `i` and `i + 1`, where something else
 * takes it. Each part goes some way on the screen from picture to picture, and by the
 * page's own clock none may go much faster there than just before and just after. */
function noJump(pictures: Picture[], i: number, what: string) {
  expect(i, `${what}: a picture on each side`).toBeGreaterThan(0);
  expect(pictures.length, `${what}: a picture on each side`).toBeGreaterThan(i + 2);
  const move = (from: number, part: number) => { const [a, b] = [pictures[from].spots[part], pictures[from + 1].spots[part]]; return a && b ? [b[0] - a[0], b[1] - a[1]] : null; };
  const pace = (from: number, part: number) => { const by = move(from, part); return by && Math.hypot(...by) / (pictures[from + 1].time - pictures[from].time); };
  const faster = PARTS.flatMap((_, part) => {
    const [before, across, after] = [i - 1, i, i + 1].map((from) => pace(from, part));
    return before === null || across === null || after === null ? [] : [across / (Math.max(before, after) + 0.02)];
  });
  expect(faster.length, `${what}: parts to go by`).toBeGreaterThan(2);
  expect(median(faster), `${what}: ${faster.map((one) => one.toFixed(2))} times as fast across it`).toBeLessThan(1.6);
  return { move };
}
/** Where a flight is over: the last picture of the first of them. From the next one on the
 * camera is the page's, and no flight has it again. */
function landed(pictures: Picture[]) {
  const first = pictures.findIndex(({ flying }) => flying), after = pictures.findIndex(({ flying }, i) => i > first && !flying);
  expect(first, "a flight").toBeGreaterThan(-1);
  expect(after, "pictures after it").toBeGreaterThan(first);
  expect(pictures.slice(after).filter(({ flying }) => flying), "a flight that goes on after the page has had the camera").toEqual([]);
  return { first, last: after - 1 };
}
const middle = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));

test.beforeEach(() => test.setTimeout(300_000));

test("nothing flies on a scroll: the paint goes to the nearest stop, and the names come once the camera is at rest", async ({ page }) => {
  await open(page, LEGS);
  await uncovered(page);
  await note(page);
  await rig(page, (rig) => {
    const came: unknown[] = ((window as unknown as { came: unknown[] }).came = []);
    rig.on("arrive", () => came.push({ time: document.timeline.currentTime, names: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length }));
  });
  await wheel(page, 0.7);
  await rests(page, CABINS);
  await settledOn(page, "cabins");
  const pictures = await noted(page);
  // They wait on nothing else: they are there in the frame in which the camera stands still.
  const { time } = pictures.find(({ arrived }) => arrived)!;
  expect(await page.evaluate(() => (window as unknown as { came: unknown[] }).came)).toEqual([{ time, names: 6 }]);
  expect(pictures.length).toBeGreaterThan(3);
  expect(pictures.filter(({ flying }) => flying)).toEqual([]);
  for (const { at, view } of pictures) if (Math.abs(at - 1.5) > 0.1) expect(view, String(at)).toBe(at < 1.5 ? "legs" : "cabins");
  // None is shown while the camera is between two views.
  expect(pictures.filter(({ arrived, tags }) => !arrived && tags)).toEqual([]);
  expect(pictures.at(-1)).toMatchObject({ arrived: true });
  await expect(page.locator(".callouts > .callout")).toHaveCount(6);
});

test("the same place on the page gives the same picture from both sides, and nothing is drawn while nothing moves", async ({ page }) => {
  await open(page, CABINS);
  await uncovered(page);
  const at = async (from: string, place: number) => {
    await rig(page, ({ navigator }, address) => void navigator.go(address), from);
    await rests(page, from);
    await settledOn(page, from === CABINS ? "cabins" : "bench");
    // A button that is held keeps the page where it is.
    await hold(page);
    await page.evaluate((place) => scrollTo(0, innerHeight * place), place);
    const where = () => rig(page, ({ stage }) => { const { x, y } = stage.where("menagerie-crane")!; return [Math.round(x), Math.round(y)]; });
    await page.waitForTimeout(700);
    let last = await where();
    await expect.poll(async () => { const was = last; last = await where(); return String(was) === String(last); }, { timeout: 90_000, intervals: [700] }).toBe(true);
    return last;
  };
  const up = await at(CABINS, 2.45);
  await note(page);
  await page.waitForTimeout(1000);
  expect(await noted(page), "still, between two stops").toEqual([]);
  expect(await rig(page, ({ host }) => host.picture.arrived)).toBe(false);
  await letGo(page);
  await rests(page, BENCH);
  const down = await at(BENCH, 2.45);
  await letGo(page);
  for (const [i, value] of up.entries()) expect(Math.abs(value - down[i])).toBeLessThanOrEqual(1);
});

test("inside a stop's pause nothing is drawn, and a turned view stays turned until the page leaves it", async ({ page }) => {
  await open(page, LEGS);
  await uncovered(page);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rig(page, ({ stage }) => stage.angle), { timeout: 60_000 }).toBeCloseTo(STEP, 5);
  await settledOn(page, "legs");
  await page.waitForTimeout(1500);
  await note(page);
  await wheel(page, 0.12);
  await expect.poll(async () => (await climb(page)).at).toBeCloseTo(1.12, 1);
  await page.waitForTimeout(500);
  expect(await noted(page)).toEqual([]);
  expect(await rig(page, ({ state, stage }) => [state.yaw, stage.angle])).toEqual([STEP, STEP]);
  await expect(page.locator("#rig-reset")).toBeVisible();
  await wheel(page, 0.3);
  await expect(page.locator("#rig-reset")).toBeHidden();
  await rests(page, CABINS);
  expect(await rig(page, ({ state, stage }) => [state.yaw, stage.angle])).toEqual([0, 0]);
});

test("a scroll takes the camera from a flight with no jump and no turn back, and the page goes on from the stop that was chosen", async ({ page }) => {
  await undrawn(page);
  await open(page, GROUND);
  await uncovered(page);
  // A little further than the workbench, so that the camera has to go about as fast on.
  await note(page, 0.3);
  await page.locator("#altimeter-workbench").click();
  await rests(page, MAST);
  await settledOn(page, "mast");
  const pictures = await noted(page), { first, last } = landed(pictures);
  expect(last - first, "a flight of many pictures").toBeGreaterThan(8);
  expect(pictures[last].at, "the page is there as the flight sets off").toBe(3);
  const { move } = noJump(pictures, last, "from the flight to the page");
  // The parts go on the way they went.
  const on = PARTS.flatMap((_, part) => { const [a, b] = [move(last - 1, part), move(last, part)]; return a && b ? [a[0] * b[0] + a[1] * b[1]] : []; });
  expect(on.filter((one) => one > 0).length, String(on)).toBeGreaterThan(on.length / 2);
});

test("a stop chosen while the page is moving is flown to from where the camera is, and a scroll after it has the camera again", async ({ page }) => {
  await undrawn(page);
  await open(page, LEGS);
  await uncovered(page);
  // What was left of the push arrives after the choice, and counts as the visitor's.
  await note(page, 0.3);
  // The page moves by itself here, frame after frame, as it does after a push.
  await hold(page);
  await page.evaluate(() => {
    const from = scrollY, start = performance.now();
    (function on() {
      if ((window as unknown as { chosen?: boolean }).chosen) return;
      scrollTo(0, from + innerHeight * Math.min(2.4, (performance.now() - start) / 2500));
      requestAnimationFrame(on);
    })();
  });
  await expect.poll(async () => (await climb(page)).at, { timeout: 60_000, intervals: [30] }).toBeGreaterThan(2.3);
  await rig(page, ({ navigator }) => { Object.assign(window, { chosen: true }); void navigator.go("/"); });
  await expect.poll(async () => (await noted(page)).filter(({ view, flying }) => flying && view === "ground").length, { timeout: 60_000 }).toBeGreaterThan(2);
  await letGo(page);
  await rests(page, LEGS);
  await settledOn(page, "legs");
  const pictures = await noted(page), { first, last } = landed(pictures);
  expect(pictures[first - 1].at, "the page had come a good way").toBeGreaterThan(2);
  noJump(pictures, first - 1, "from the page to the flight");
  noJump(pictures, last, "from the flight to the page");
});

test.describe("with reduced motion", () => {
  test("the camera is at the nearest stop's view and nowhere else, and one picture fades to the next", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, LEGS);
    await uncovered(page);
    await page.evaluate(() => {
      const fades: number[] = [];
      Object.assign(window, { fades });
      const { animate } = Element.prototype;
      Element.prototype.animate = function (this: Element, ...given: Parameters<Element["animate"]>) {
        if (this.matches(".fade")) fades.push((given[1] as KeyframeAnimationOptions).duration as number);
        return animate.apply(this, given);
      };
    });
    await note(page);
    await hold(page);
    await page.evaluate(() => scrollTo(0, innerHeight * 1.4));
    await middle(page);
    await page.waitForTimeout(300);
    expect(await noted(page), "nothing is drawn while the legs are nearest").toEqual([]);
    await page.evaluate(() => scrollTo(0, innerHeight * 1.6));
    await settledOn(page, "cabins");
    expect((await noted(page)).filter(({ arrived, view }) => !arrived || view !== "cabins")).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { fades: number[] }).fades)).toEqual([120]);
    await letGo(page);
  });

  test("after three short scrolls in a row the address and the words are the third stop's at once, and its picture is not a third in one second", async ({ page }) => {
    await undrawn(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await successive(page);
  });

  test("the parts are named while the page is at rest and not as it goes by", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await namedAtRest(page);
  });

  test("the names of a stop's parts point at them from the first, and never where they were in the last picture", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, FRAME);
    await uncovered(page);
    await expect.poll(async () => Object.keys(await named(page)).length).toBeGreaterThan(2);
    const there = await named(page);
    await page.evaluate(() => scrollTo(0, innerHeight * 4));
    await rests(page, MAST);
    await settledOn(page, "mast");
    // In one go, so that the page is at rest as the picture is asked for. From when the
    // place is Frame: until then the rigging's names stand, and one part is named at both.
    const seen = await page.evaluate(() => new Promise<Record<string, number[]>[]>((done) => {
      const seen: Record<string, number[]>[] = [], start = performance.now(), rig = document.querySelector<TheRig>("the-rig")!;
      scrollTo(0, innerHeight * 5);
      (function look() {
        const { place } = rig.state;
        if (place.at === "climb" && place.station === 5) seen.push(Object.fromEntries([...document.querySelectorAll(".callouts:not([data-veiled]) > .callout")].map((el) => {
          const { x, y } = el.getBoundingClientRect();
          return [el.id, [Math.round(x), Math.round(y)]];
        })));
        if (performance.now() - start < 6000) requestAnimationFrame(look);
        else done(seen);
      })();
    }));
    expect(Object.keys(seen.at(-1)!).length, "named in the end").toBeGreaterThan(2);
    for (const names of seen) for (const [id, at] of Object.entries(names)) if (id in there) expect(at, id).toEqual(there[id]);
  });

  test("pictures take each other's place no more than twice in any second, and where the scrolling stops at once", async ({ page }) => {
    await undrawn(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, GROUND);
    await uncovered(page);
    const { pictures, stopped } = await scrolled(page, "past", 8);
    // The last is of the stop where they are, a moment after they came to it.
    expect(pictures.at(-1)!.stop).toBe(8);
    expect(pictures.at(-1)!.time - stopped, "the picture where the scrolling stops").toBeLessThan(500);
    expect(pictures.length, "pictures on the way as well").toBeGreaterThan(2);
    expect(most(pictures), JSON.stringify(pictures)).toBeLessThanOrEqual(2);
    await settledOn(page, await shotOf(page, REVIEW));
  });
});

test.describe("with a touch screen", () => {
  test.use({ hasTouch: true });
  test("a finger that is down holds the page between two stops, also where the name under it has gone", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "the finger is moved through the Chrome DevTools Protocol");
    await open(page, LEGS);
    await uncovered(page);
    await settledOn(page, "legs");
    const cdp = await page.context().newCDPSession(page), name = (await page.locator("#callout-openbao-vault").boundingBox())!;
    let [x, y] = [name.x + name.width / 2, name.y + name.height / 2];
    const send = (type: "touchStart" | "touchMove" | "touchEnd") => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await send("touchStart");
    for (let i = 0; i < 20; i++) { y -= 14; await send("touchMove"); await page.waitForTimeout(16); }
    await expect(page.locator("#callout-openbao-vault")).toHaveCount(0, { timeout: 60_000 });
    // Software can be a second behind the last of its movements.
    let at = 0;
    await expect.poll(async () => { const was = at; ({ at } = await climb(page)); return at > 1.2 && at === was; }, { timeout: 30_000, intervals: [1500] }).toBe(true);
    await page.waitForTimeout(800);
    expect((await climb(page)).at).toBe(at);
    await send("touchEnd");
    await rests(page, CABINS);
  });
});
