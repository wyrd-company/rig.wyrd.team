// The workspace container's page: its twelve steps under five headings, the
// stills' play, and when each picture is fetched, as
// docs/features/the-workspace-opens.yml and docs/technical-designs/frames.yml,
// `the-containers-step-pictures`, say.
import { test, expect, type Page } from "@playwright/test";
import { ready, setOf, settledOn, stage } from "./helpers.ts";

const PART = "/parts/new-cabin/";
const steps = Array.from({ length: 12 }, (_, i) => `container-step-${i + 1}`);
const play = (page: Page) => page.locator("[data-play-steps]");

/** The step pictures that arrive over the network, and everything else's bytes. */
function pictures(page: Page) {
  const seen: string[] = [], bytes = { rest: 0 };
  page.on("requestfinished", async (request) => {
    const shot = /\/frames\/(container-step-\d+)\.[^/]*\.(?:avif|webp)$/.exec(request.url())?.[1];
    const response = await request.response();
    if (!response || response.fromServiceWorker()) return;
    const { responseBodySize, responseHeadersSize } = await request.sizes().catch(() => ({ responseBodySize: 0, responseHeadersSize: 0 }));
    if (responseBodySize <= 0) return; // answered from the browser's own cache
    if (shot) seen.push(shot);
    if (!shot || shot === "container-step-12") bytes.rest += responseBodySize + responseHeadersSize;
  });
  return { seen, bytes };
}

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

test("the page opens on the running container and fetches no step ahead; a play fetches each once", async ({ page }) => {
  await page.clock.install();
  const { seen, bytes } = pictures(page);
  await page.goto(PART);
  await ready(page);
  await settledOn(page, "container-step-12");
  await page.waitForLoadState("networkidle");
  expect(seen.filter((shot) => shot === "container-step-12")).toHaveLength(1);
  if (setOf(page) === "phone") expect(bytes.rest).toBeLessThan(160_000);
  await play(page).click();
  for (const shot of steps) {
    await settledOn(page, shot);
    await page.clock.runFor(2600);
  }
  await page.waitForLoadState("networkidle");
  expect([...seen].sort()).toEqual([...steps].sort());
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
