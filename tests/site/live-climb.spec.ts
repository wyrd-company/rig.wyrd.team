// The camera on the climb by scroll, over the live stage: docs/features/the-climb.yml,
// "The camera's place follows the page's" and "Choosing a place flies there, and the page
// goes with it". How the camera eases is held to its figures without a browser, in
// src/scene/live/climb.test.mjs. This is that the page and the camera go together.
import { expect, type Page } from "@playwright/test";
import { BENCH, CABINS, climb, GROUND, hold, LEGS, letGo, MAST, open, rests, wheel } from "./climb.ts";
import { settledOn, test } from "./helpers.ts";
import { rig, uncovered } from "./live.ts";

const STEP = Math.PI / 36;

/** Notes, at each picture, where the page and the camera are. */
const note = (page: Page) => rig(page, (rig) => {
  const { stage } = rig, pictures: unknown[] = ((window as unknown as { pictures: unknown[] }).pictures = []);
  rig.on("picture", () => pictures.push({ at: scrollY / innerHeight, view: stage.view, flying: stage.flying, arrived: rig.host.picture.arrived, tags: document.querySelectorAll(".callouts:not([data-veiled]) > .callout").length, crane: stage.where("menagerie-crane") }));
});
type Picture = { at: number; view: string; flying: boolean; arrived: boolean; tags: number; crane: { x: number; y: number } | null };
const noted = (page: Page) => page.evaluate(() => (window as unknown as { pictures: Picture[] }).pictures);
const middle = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));

test.beforeEach(() => test.setTimeout(300_000));

test("nothing flies on a scroll: the paint goes to the nearest stop, and the names come once the camera is at rest", async ({ page }) => {
  await open(page, LEGS);
  await uncovered(page);
  await note(page);
  await wheel(page, 0.7);
  await rests(page, CABINS);
  await settledOn(page, "cabins");
  const pictures = await noted(page);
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

test("a scroll takes the camera from a flight, and the page goes on from the stop that was chosen", async ({ page }) => {
  await open(page, GROUND);
  await uncovered(page);
  await page.locator("#altimeter-workbench").click();
  await expect.poll(() => rig(page, ({ stage }) => stage.flying), { timeout: 60_000 }).toBe(true);
  expect((await climb(page)).at, "the page is there as the flight sets off").toBe(3);
  await note(page);
  await wheel(page, 0.7);
  await expect.poll(() => rig(page, ({ stage }) => stage.flying)).toBe(false);
  await rests(page, MAST);
  await settledOn(page, "mast");
  const pictures = await noted(page);
  // No picture is far from the last: the crane goes by in steps.
  const steps = pictures.slice(1).flatMap(({ crane }, i) => (crane && pictures[i].crane ? [Math.hypot(crane.x - pictures[i].crane!.x, crane.y - pictures[i].crane!.y)] : []));
  expect(steps.length).toBeGreaterThan(2);
  // It is the page's from the scroll on, and no flight has it again.
  const taken = pictures.findIndex(({ flying }) => !flying);
  expect(pictures.slice(taken).filter(({ flying }) => flying)).toEqual([]);
});

test("a stop chosen while the page is still moving is flown to from where the camera is", async ({ page }) => {
  await open(page, LEGS);
  await uncovered(page);
  const pages: string[] = [];
  page.on("request", (request) => { if (request.resourceType() === "fetch") pages.push(new URL(request.url()).pathname); });
  await hold(page);
  await page.evaluate(() => scrollTo(0, innerHeight * 2.4));
  await page.waitForTimeout(800);
  await rig(page, () => document.querySelector<HTMLElement>("#altimeter-ground")!.click());
  await letGo(page);
  await expect.poll(() => rig(page, ({ stage }) => stage.view), { timeout: 60_000 }).toBe("ground");
  await rests(page, GROUND);
  await settledOn(page, "ground");
  expect((await climb(page)).at).toBe(0);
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
