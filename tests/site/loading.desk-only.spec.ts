// A desk whose browser cannot draw the Rig, as docs/features/while-the-rig-loads.yml
// says: the frames stage takes the page's own picture, and says so once.
import { expect } from "@playwright/test";
import { weigh } from "../../scripts/check-weight.mjs";
import { test } from "./counted.ts";
import { pictureOf, ready, recordOf, settledOn, shotOf, siteDist, stage } from "./helpers.ts";

const LEVEL = "/levels/cabins/", CONTAINER = "/parts/new-cabin/";
const START = /\/_astro\/desk-start\.[^/]+\.js$/;
const DRAWING = "Drawing the Rig. Every plate and route is ready to read below.";
const CANNOT_DRAW = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";

test("no WebGL: the picture that was painted stays, is not fetched again, and the page says so until the visitor goes on", async ({ page, counted }) => {
  let release = () => {}, held = new Promise<void>((done) => { release = done; });
  await page.route(recordOf("cabins", "desk"), async (route) => { await held; await route.continue(); });
  await page.goto(counted.url + LEVEL);
  await ready(page);
  // The stage waits for the picture's record, and no veil is seen meanwhile.
  const picture = page.locator("img[data-frame-img]");
  expect(await stage(page)).toMatchObject({ kind: "frames", settled: false, shot: null });
  await expect(picture).toBeVisible();
  const { x, y, width, height } = (await picture.boundingBox())!;
  expect(await page.evaluate(([x, y]) => document.elementsFromPoint(x, y).some((el) => el.matches(".veil")), [x + width / 2, y + height / 2])).toBe(true);
  await expect(picture).toHaveCSS("z-index", "2");
  release();
  await settledOn(page, "cabins");
  await expect(picture).toBeHidden();
  const stood = (await page.locator(".frame-picture").boundingBox())!;
  for (const [is, was] of [[stood.x, x], [stood.y, y], [stood.width, width], [stood.height, height]]) expect(Math.abs(is - was)).toBeLessThan(2);
  await page.waitForLoadState("networkidle");
  expect(counted.pictures("desk").filter((shot) => shot === "cabins")).toHaveLength(1);
  expect(counted.asked.filter((path) => /\/live\./.test(path))).toEqual([]);

  const status = page.locator(".rig-status");
  await expect(status).toHaveText(CANNOT_DRAW);
  await page.locator("#callout-cabin").click();
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(status).toHaveText("");
  await page.goBack();
  await settledOn(page, "cabins");
  await expect(status).toHaveText("");
  await page.reload();
  await ready(page);
  await expect(status).toHaveText(CANNOT_DRAW);
});

test("no WebGL: a visitor who has gone down to a stop's words before the pictures' stage is there is not interrupted either", async ({ page }) => {
  let release = () => {}, held = new Promise<void>((done) => { release = done; });
  await page.route(/\/rig\.[0-9a-f]+\.json$/, async (route) => { await held; await route.continue(); });
  await page.goto(LEVEL);
  await page.evaluate(() => scrollTo(0, 300));
  release();
  await page.waitForTimeout(1500);
  await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
  await expect(page.locator(".rig-status")).toHaveText("");
  expect(await page.evaluate(() => scrollY)).toBe(300);
  await page.evaluate(() => scrollTo(0, 0));
  await ready(page);
  await settledOn(page, "cabins");
  await expect(page.locator(".rig-status")).toHaveText(CANNOT_DRAW);
});

test("nothing of the Rig is asked for before the picture has come, however long that takes, or has failed", async ({ page }) => {
  for (const [ends, route] of [["comes", "continue"], ["fails", "abort"]] as const) {
    let release = () => {}, held = new Promise<void>((done) => { release = done; });
    await page.route(pictureOf("cabins", "desk"), async (route_) => { await held; await route_[route](); });
    const asked: string[] = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    await page.goto(LEVEL, { waitUntil: "commit" });
    await page.waitForTimeout(4500);
    const early = asked.filter((path) => /\/(the-rig|desk-start)\.|\/rig\..*\.json$/.test(path));
    expect(early, `before it ${ends}`).toEqual([]);
    expect(await page.locator("[data-frame] img[data-frame-img]").evaluate((img: HTMLImageElement) => img.complete)).toBe(false);
    release();
    await expect(page.locator("the-rig")).toHaveAttribute("data-ready", "");
    await page.unroute(pictureOf("cabins", "desk"));
  }
});

test("all that a desk alone is sent is long in coming: the page says, and goes on saying, that the Rig is on its way", async ({ page }) => {
  let release = () => {}, asked = 0;
  const held = new Promise<void>((done) => { release = done; });
  // Nothing that is still to come can be what says so, whatever it is called.
  const phone = weigh(siteDist)[LEVEL].phoneFiles;
  await page.route(/\/_astro\/[^/]+\.js$/, async (route) => {
    const url = route.request().url();
    if (START.test(url)) asked++;
    if (!(new URL(url).pathname.slice(1) in phone)) await held;
    await route.continue();
  });
  // Firefox has not loaded a page while an import is still to come.
  await page.goto(LEVEL, { waitUntil: "domcontentloaded" });
  await expect.poll(() => asked).toBe(1);
  const status = page.locator(".rig-status");
  await expect(status).toHaveText(DRAWING);
  await page.waitForTimeout(1500);
  await expect(status).toHaveText(DRAWING);
  await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
  // Somebody who reads meanwhile is waited for once it is there, and told nothing.
  await page.evaluate(() => scrollTo(0, 300));
  release();
  await expect(status).toHaveText("");
  expect(await page.evaluate(() => scrollY)).toBe(300);
  await page.evaluate(() => scrollTo(0, 0));
  await ready(page);
  await expect(status).toHaveText(CANNOT_DRAW);
});

for (const [when, says] of [["the Rig has failed", CANNOT_DRAW], ["the Rig waits for a reader", ""]] as const)
  test(`${when} inside the second: the page does not say then that it is coming`, async ({ page }) => {
    if (says) await page.route(/\/_astro\/the-rig\.[^/]+\.js$/, (route) => route.abort());
    await page.goto(LEVEL);
    await page.evaluate(() => scrollTo(0, 300));
    await expect(page.locator(says ? "html.rig-failed" : "the-rig[data-drawn]")).toBeAttached();
    await page.waitForTimeout(1800);
    await expect(page.locator(".rig-status")).toHaveText(says);
  });

test("the file that starts a desk's stage cannot be fetched: the page stays one to read, with what they have chosen", async ({ page }) => {
  let release = () => {}, asked = 0;
  const held = new Promise<void>((done) => { release = done; });
  await page.route(START, async (route) => { asked++; await held; await route.abort(); });
  await page.goto(LEVEL);
  await expect.poll(() => asked).toBe(1);
  await page.evaluate(() => { scrollTo(0, 300); getSelection()!.selectAllChildren(document.querySelector(".words .sentence")!); });
  const where = () => page.evaluate(() => [scrollY, String(getSelection()).length, document.querySelector(".words .sentence")!.getBoundingClientRect().top]);
  const before = await where();
  expect(before[1]).toBeGreaterThan(20);
  release();
  await expect(page.locator(".rig-status")).toHaveText(CANNOT_DRAW);
  expect(await where()).toEqual(before);
  // A window that becomes a phone's, one with no stage, and a desk's again does not
  // start it either, or say something else. Where a page of another shape has been
  // scrolled to is the browser's to say.
  const desk = page.viewportSize()!;
  for (const window of [{ width: 390, height: 844 }, { width: 844, height: 390 }, desk]) {
    await page.setViewportSize(window);
    await page.waitForTimeout(500);
    expect((await where())[1], `selected at ${window.width}`).toBe(before[1]);
    await expect(page.locator(".rig-status")).toHaveText(CANNOT_DRAW);
    await expect(page.locator(".stage")).toHaveCount(0);
    await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
  }
});

test("a reader who is well down a long plate keeps their place in it as the stage takes over", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => { release = done; });
  await page.route(/\/rig\.[0-9a-f]+\.json$/, async (route) => { await held; await route.continue(); });
  await page.goto(CONTAINER);
  // The words scroll with the page, or in a plate of their own.
  const top = () => page.locator("article[data-words]").evaluate((el) => el.getBoundingClientRect().top);
  await page.evaluate(() => {
    const words = document.querySelector("article[data-words]")!, plate = document.querySelector("[data-read]")!;
    const by = plate.scrollHeight > plate.clientHeight + 1 ? plate : document.scrollingElement!;
    by.scrollTop += words.getBoundingClientRect().top + 400;
  });
  const before = await top();
  expect(before).toBeCloseTo(-400, 0);
  release();
  await ready(page);
  await settledOn(page, "container-step-12");
  await expect(page.locator(".panel article[data-words]")).toBeVisible();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
});

test("the line about pictures is told once", async ({ page }) => {
  await page.addInitScript(() => {
    const told: string[] = ((window as unknown as { told: string[] }).told = []);
    new MutationObserver((changes) => {
      for (const { target, addedNodes } of changes) if (addedNodes.length && (target as Element).matches?.(".rig-status")) told.push(target.textContent!);
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto(CONTAINER);
  await ready(page);
  await settledOn(page, "container-step-12");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { told: string[] }).told.filter((words) => words.trim()))).toEqual([CANNOT_DRAW]);
});

test("the line about pictures goes when another step is chosen, and Back does not bring it back", async ({ page }) => {
  await page.goto(CONTAINER);
  await ready(page);
  await settledOn(page, "container-step-12");
  const status = page.locator(".rig-status");
  await expect(status).toHaveText(CANNOT_DRAW);
  await page.locator("#part-new-cabin-s-6").click();
  await expect(page).toHaveURL(/#step-6$/);
  await expect(status).toHaveText("");
  await page.goBack();
  await settledOn(page, "container-step-12");
  await expect(status).toHaveText("");
});
