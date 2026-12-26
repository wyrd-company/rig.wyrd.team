// The workspace container's page: its twelve steps under five headings, the
// stills' play, and when each picture is fetched, as
// docs/features/the-workspace-opens.yml and docs/technical-designs/frames.yml,
// `the-containers-step-pictures`, say.
import { expect, type Page } from "@playwright/test";
import { test } from "./counted.ts";
import { ready, setOf, settledOn, stage } from "./helpers.ts";

const PART = "/parts/new-cabin/";
const steps = Array.from({ length: 12 }, (_, i) => `container-step-${i + 1}`);
/** Has the page's clock stand still from now on, but for what `runFor` lets by. */
const stopClock = async (page: Page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
const play = (page: Page) => page.locator("[data-play-steps]");

test("the twelve steps stand under five headings, and the chosen one is marked", async ({ page }) => {
  await page.goto(`${PART}#step-6`);
  await ready(page);
  await settledOn(page, "container-step-6");
  const list = page.locator(".step-list");
  expect(await list.locator("h2").allInnerTexts()).toEqual(["Container", "Frame", "Racks", "Credentials", "Running"].map((name) => expect.stringMatching(new RegExp(`^${name}$`, "i"))));
  const links = list.locator("ol.steps > li a[href]");
  expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).toEqual(steps.map((_, i) => `${PART}#step-${i + 1}`));
  await expect(list.locator("li[aria-current=step]")).toHaveCount(1);
  await expect(page.locator("#step-6")).toHaveAttribute("aria-current", "step");
});

test("one press plays the twelve stills in order, adds no history, and ends at the last", async ({ page }) => {
  await page.clock.install();
  await page.goto(PART);
  await ready(page);
  await settledOn(page, "container-step-12");
  await stopClock(page);
  await expect(play(page)).toHaveText("Play the steps");
  const before = (await stage(page))!.log.length, entries = await page.evaluate(() => history.length);
  await play(page).click();
  for (const shot of steps) {
    await settledOn(page, shot);
    if (shot !== steps.at(-1)) await expect(play(page)).toHaveText("Pause");
    await page.clock.runFor(2600);
  }
  expect((await stage(page))!.log.slice(before)).toEqual(steps);
  await expect(play(page)).toHaveText("Play again");
  await expect(page).toHaveURL(/#step-12$/);
  expect(await page.evaluate(() => history.length)).toBe(entries);
});

test("any press pauses the stills, the address names the step, and they carry on", async ({ page }) => {
  await page.clock.install();
  await page.goto(PART);
  await ready(page);
  await settledOn(page, "container-step-12");
  await stopClock(page);
  await play(page).click();
  await settledOn(page, "container-step-1");
  await page.clock.runFor(2600);
  await settledOn(page, "container-step-2");
  await page.locator("[data-frame]").dispatchEvent("pointerdown");
  await expect(play(page)).toHaveText("Carry on");
  await expect(page).toHaveURL(/#step-2$/);
  await page.clock.runFor(9000);
  expect((await stage(page))!.shot).toBe("container-step-2");
  await play(page).click();
  await expect(play(page)).toHaveText("Pause");
  await page.clock.runFor(2600);
  await settledOn(page, "container-step-3");
  // The control pauses it too, and does not play it again with the same press.
  await play(page).click();
  await expect(play(page)).toHaveText("Carry on");
});

test("the page opens on the running container and fetches no step ahead; a play fetches each once", async ({ page, counted }) => {
  await page.clock.install();
  await page.goto(counted.url + PART);
  await ready(page);
  await settledOn(page, "container-step-12");
  await stopClock(page);
  await page.waitForLoadState("networkidle");
  expect(counted.pictures(setOf(page)).filter((shot) => shot === "container-step-12")).toHaveLength(1);
  await play(page).click();
  for (const shot of steps) {
    await settledOn(page, shot);
    await page.clock.runFor(2600);
  }
  await page.waitForLoadState("networkidle");
  // The list in the words brings the pictures that are in the window with it.
  expect(counted.pictures(setOf(page)).sort()).toEqual([...steps].sort());
});

test("the container's page on a phone is within a further view's limit", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium" || setOf(page) !== "phone", "bytes are counted from the Chrome DevTools Protocol, and the limit is a phone's");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  // The pictures of the list's steps come as they are needed. The one that the page
  // opens on counts in either set: this suite's phone has been seen to ask for the
  // desk's too, https://github.com/wyrd-company/rig.wyrd.team/issues/158
  const asked = new Map<string, string>(), came: [path: string, bytes: number][] = [];
  cdp.on("Network.requestWillBeSent", ({ requestId, request }) => { asked.set(requestId, new URL(request.url).pathname); });
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => {
    const path = asked.get(requestId)!;
    if (!/\/frames\/container-step-(?!12\.)\d+\..*\.webp$/.test(path)) came.push([path, encodedDataLength]);
  });
  await page.goto(PART);
  await ready(page);
  await settledOn(page, "container-step-12");
  await page.waitForLoadState("networkidle");
  const bytes = came.reduce((sum, [, bytes]) => sum + bytes, 0), files = came.map(([path, bytes]) => `${bytes} ${path}`).join("\n");
  expect(came.map(([path]) => path).filter((path) => /\/container-step-12\..*\.webp$/.test(path)), files).toHaveLength(1);
  expect(bytes, files).toBeGreaterThan(60_000);
  expect(bytes, files).toBeLessThan(160_000);
});

test("a picked step fades over the one before it, and nothing plays for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${PART}#step-11`);
  await ready(page);
  await settledOn(page, "container-step-11");
  await expect(play(page)).toBeHidden();
  await page.locator("#part-new-cabin-s-3").click();
  await settledOn(page, "container-step-3");
  await page.waitForTimeout(400);
  expect((await stage(page))!.shot).toBe("container-step-3");
});
