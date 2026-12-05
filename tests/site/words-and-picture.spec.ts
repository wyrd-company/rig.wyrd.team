// Question 1: a destination's words and its picture. When the navigator and
// the real frames stage run together, the words commit at once and the old
// picture is veiled at once; the new picture and its record swap in together
// when decoded; a picture that fails, or has not come in eight seconds,
// leaves the stage veiled, settled and failed, with the failed message and a
// link in the status line; an overtaken request is dropped; and focus goes
// to the heading, and to a tag over the picture only once it has settled.
// Runs at phone size (the phone set) and desk size (the desk set).
import { test, expect } from "@playwright/test";
import { FAILED, focused, pictureOf, ready, recordOf, setOf, settledOn, shotOf, shown, stage } from "./helpers.ts";

const LEVEL = "/levels/cabins/";
const PART = "/parts/new-cabin/";

for (const path of ["/", LEVEL, "/landings/review/", "/parts/xolotl/", "/parts/gh/", "/wires/events/", "/manifest/", `${PART}#step-2`]) {
  test(`a direct link: the stage shows the frame the page was built with (${path})`, async ({ page }) => {
    await page.goto(path);
    await ready(page);
    const shot = await shotOf(page, path);
    await settledOn(page, shot);
    // The page's own picture is the shot of its address without a fragment:
    // a page built ahead cannot choose by step, so the new cabin's page shows
    // it fully open, and the stage, with script, shows the step's own.
    const set = setOf(page);
    const built = path.includes("#") ? await shotOf(page, path.split("#")[0]) : shot;
    expect(await page.locator("img[data-frame-img]").first().getAttribute(`data-shot-${set}`)).toBe(built);
    expect((await stage(page))!.set).toBe(set);
  });
}

test("a selection commits the words at once and veils the old picture until the new one is decoded", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const next = await shotOf(page, PART);
  const set = setOf(page);
  await page.route(pictureOf(next, set), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  const before = (await stage(page))!.log.length;
  await page.locator("#callout-new-cabin").click();
  await shown(page, PART);
  // The words, the title and the focus are committed; the picture is veiled.
  expect(await page.title()).toBe("New cabin — The Rig");
  expect(await focused(page)).toBe("part-new-cabin-heading");
  let s = (await stage(page))!;
  expect(s).toMatchObject({ settled: false, shot: null, wanted: next });
  await expect(page.locator(".frames-stage[data-veiled]")).toHaveCount(1);
  await expect(page.locator(".callouts > *")).toHaveCount(0);
  // The new picture and its record swap in together, and nothing in between.
  await settledOn(page, next);
  s = (await stage(page))!;
  expect(s.log.slice(before)).toEqual([next]);
  await expect(page.locator(".frames-stage[data-veiled]")).toHaveCount(0);
});

for (const [what, pattern] of [["picture", pictureOf], ["record", recordOf]] as const) {
  test(`a ${what} that fails leaves the stage veiled, settled and failed, and the words stay`, async ({ page }) => {
    await page.goto(LEVEL);
    await ready(page);
    await settledOn(page, await shotOf(page, LEVEL));
    const next = await shotOf(page, PART);
    await page.route(pattern(next, setOf(page)), (route) => route.abort());
    await page.locator("#callout-new-cabin").click();
    await shown(page, PART);
    await expect.poll(async () => (await stage(page))!.failed, { timeout: 10_000 }).toBe(true);
    expect(await stage(page)).toMatchObject({ settled: true, failed: true, shot: null });
    await expect(page.locator(".frames-stage[data-veiled][data-failed]")).toHaveCount(1);
    // The status line: the failed message, and a link that loads the address in full.
    const status = page.locator(".rig-status");
    await expect(status).toContainText(FAILED);
    const link = status.locator("a");
    await expect(link).toHaveAttribute("href", PART);
    await expect(link).toHaveAttribute("data-rig-ignore", "");
    expect(await page.locator(`article[data-words][data-address="${PART}"]`).count()).toBe(1);
    // The link is a full load, where the page's own picture is tried again.
    await page.unroute(pattern(next, setOf(page)));
    await Promise.all([page.waitForEvent("load"), link.click()]);
    await ready(page);
    await settledOn(page, next);
    await expect(page.locator(".rig-status")).not.toContainText(FAILED);
  });
}

test("a picture that has not come in eight seconds fails", async ({ page }) => {
  test.setTimeout(40_000);
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const next = await shotOf(page, PART);
  await page.route(pictureOf(next, setOf(page)), () => {}); // never answered
  await page.locator("#callout-new-cabin").click();
  const t0 = Date.now();
  await shown(page, PART);
  await page.waitForTimeout(6_000);
  expect(await stage(page)).toMatchObject({ settled: false, shot: null });
  await expect.poll(async () => (await stage(page))!.failed, { timeout: 6_000 }).toBe(true);
  const waited = Date.now() - t0;
  expect(waited).toBeGreaterThan(7_500);
  expect(waited).toBeLessThan(10_500);
  await expect(page.locator(".rig-status")).toContainText(FAILED);
});

test("a picture fetched ahead that arrives after the timeout does not undo the failure", async ({ page }) => {
  test.setTimeout(50_000);
  const from = "/levels/legs-and-keel/", to = "/levels/cabins/";
  await page.goto("/");
  await ready(page);
  await settledOn(page, await shotOf(page, "/"));
  // Hold the picture of the stop after next: once the visitor is on the
  // stop before it, the stage asks for it ahead, and it hangs.
  const next = await shotOf(page, to);
  let release: () => void = () => {};
  const held = new Promise<void>((done) => (release = done));
  let asked = 0;
  await page.route(pictureOf(next, setOf(page)), async (route) => {
    asked += 1;
    await held;
    await route.continue();
  });
  await page.locator(`article[data-words] nav.neighbours a[href="${from}"]`).click();
  await shown(page, from);
  await settledOn(page, await shotOf(page, from));
  await expect.poll(() => asked, { timeout: 8_000 }).toBeGreaterThan(0);
  await page.locator(`article[data-words] nav.neighbours a[href="${to}"]`).click();
  await shown(page, to);
  await expect.poll(async () => (await stage(page))!.failed, { timeout: 12_000 }).toBe(true);
  await expect(page.locator(".rig-status")).toContainText(FAILED);
  // The held picture now arrives. The stage stays failed and veiled.
  release();
  await page.waitForTimeout(2_000);
  expect(await stage(page)).toMatchObject({ settled: true, failed: true, shot: null });
  await expect(page.locator(".rig-status")).toContainText(FAILED);
});

test("a request overtaken by a newer one is dropped: only the last picture is shown", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const slow = await shotOf(page, "/parts/wyrwood/");
  const last = await shotOf(page, "/parts/openbao-vault/");
  expect(slow).not.toBe(last);
  await page.route(pictureOf(slow, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    await route.continue().catch(() => {});
  });
  const before = (await stage(page))!.log.length;
  await page.locator("#callout-wyrwood").click();
  await shown(page, "/parts/wyrwood/");
  expect((await stage(page))!.wanted).toBe(slow);
  // Before the slow picture arrives, select the part that carries Wyrwood.
  await page.locator("#part-wyrwood-n-on-openbao-vault").click();
  await shown(page, "/parts/openbao-vault/");
  await settledOn(page, last);
  await page.waitForTimeout(3_000); // past the slow picture's arrival
  const s = (await stage(page))!;
  expect(s).toMatchObject({ settled: true, failed: false, shot: last });
  expect(s.log.slice(before)).toEqual([last]);
});

test("a step on a wire fills its marker on the same picture, with no veil", async ({ page }) => {
  await page.goto("/wires/events/");
  await ready(page);
  const shot = await shotOf(page, "/wires/events/");
  await settledOn(page, shot);
  const before = (await stage(page))!.log.length;
  const markers = page.locator(".callouts .step-marker");
  const ids = await markers.evaluateAll((els) => els.map((e) => e.id));
  expect(ids.length).toBeGreaterThan(0);
  const n = Number(ids.at(-1)!.replace("marker-step-", ""));
  await page.locator(`#wire-events-s-${n}`).click();
  await expect(page).toHaveURL(new RegExp(`/wires/events/#step-${n}$`));
  await expect(page.locator(`#marker-step-${n}.filled`)).toHaveCount(1);
  await expect(page.locator(".callouts .step-marker.filled")).toHaveCount(1);
  expect((await stage(page))!.log.length).toBe(before);
  // A marker is a link to its step.
  await expect(page.locator(`#marker-step-${n}`)).toHaveAttribute("href", `/wires/events/#step-${n}`);
});

test("a step of the cabin changes the picture: veiled, then the step's own", async ({ page }) => {
  await page.goto(PART);
  await ready(page);
  await settledOn(page, await shotOf(page, PART));
  const step2 = await shotOf(page, `${PART}#step-2`);
  await page.route(pictureOf(step2, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await page.locator("#part-new-cabin-s-2").click();
  await expect(page).toHaveURL(/#step-2$/);
  expect(await stage(page)).toMatchObject({ settled: false, shot: null, wanted: step2 });
  await settledOn(page, step2);
});

test("Back to a tag: focus goes to the heading, then to the tag once the picture settles", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  const levelShot = await shotOf(page, LEVEL);
  await settledOn(page, levelShot);
  await page.locator("#callout-new-cabin").focus();
  await page.keyboard.press("Enter");
  await shown(page, PART);
  await page.reload();
  await ready(page);
  await page.route(pictureOf(levelShot, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goBack();
  await shown(page, LEVEL);
  expect(await stage(page)).toMatchObject({ settled: false, wanted: levelShot });
  expect(await focused(page)).toBe("level-cabins-heading");
  await settledOn(page, levelShot);
  await expect.poll(() => focused(page)).toBe("callout-new-cabin");
});

test("Back to a tag: a visitor who moves focus meanwhile keeps it", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  const levelShot = await shotOf(page, LEVEL);
  await settledOn(page, levelShot);
  await page.locator("#callout-new-cabin").focus();
  await page.keyboard.press("Enter");
  await shown(page, PART);
  await page.reload();
  await ready(page);
  await page.route(pictureOf(levelShot, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goBack();
  await shown(page, LEVEL);
  await page.locator("#level-cabins-n-up").focus();
  await settledOn(page, levelShot);
  await page.waitForTimeout(200);
  expect(await focused(page)).toBe("level-cabins-n-up");
});

test("every request ends settled: ten selections in a row, some slow, some failing", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const set = setOf(page);
  // Every third picture fails, every other is slow.
  let n = 0;
  await page.route(/\/frames\/.+\.webp$/, async (route) => {
    n += 1;
    if (n % 3 === 0) return route.abort();
    if (n % 2 === 0) await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  const climb = ["/", "/levels/legs-and-keel/", LEVEL, "/levels/workbench/", "/levels/rigging/", "/landings/frame/", "/landings/own/", "/manifest/", "/wires/skills/", "/parts/boat/"];
  for (const address of climb) {
    await page.evaluate((a) => (document.querySelector("the-rig") as unknown as { navigator: { go(a: string): Promise<string> } }).navigator.go(a), address);
    await shown(page, address);
    await expect.poll(async () => (await stage(page))!.settled, { timeout: 10_000 }).toBe(true);
    const s = (await stage(page))!;
    // Settled means a picture of this address, or the failed state.
    if (!s.failed) expect(s.shot).toBe(await shotOf(page, address));
    else await expect(page.locator(".rig-status")).toContainText(FAILED);
  }
  expect(set).toBeTruthy();
});
