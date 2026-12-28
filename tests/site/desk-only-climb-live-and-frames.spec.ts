// The climb by scroll, over both of the desk's stages: docs/features/the-climb.yml. How
// far the page goes, where it comes to rest, and what says where the visitor is. What the
// camera does on the way is the live stage's alone, in live-climb.spec.ts.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { at, BENCH, CABINS, climb, FRAME, GROUND, hold, LEGS, letGo, MAST, MERGE, namedAtRest, open, rests, REVIEW, rules, STOPS, successive, sweeps, wanderer, watch, watched, wheel } from "./climb.ts";
import type { Late, Step } from "./climb-rules.ts";
import { focused, framesOnly, holdFetches, isLive, openWords, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";

const PART = "/parts/cabin/", WIRE = "/wires/events/";
/** How long the live stage may take, drawn in software. */
const slow = (ms: number) => { if (isLive()) test.setTimeout(ms); };
/** Waits until the picture is there. As it comes, software takes seconds to read it back,
 * and Chromium loses a key that is pressed on a page that does not answer: it does so on
 * an empty one. */
const answers = async (page: Page, address: string) => settledOn(page, await shotOf(page, address));
/** Longer than the page has to be still for, and shorter than it takes to be carried on. */
const moment = (page: Page) => page.waitForTimeout(400);

test("the page is ten windows long with the Rig in the window, and opens at its own stop", async ({ page }) => {
  slow(300_000);
  // The first scroll or flight would be on its way as the page is ready.
  await page.addInitScript(() => {
    const went: number[] = [];
    Object.assign(window, { went });
    addEventListener("scroll", () => went.push(scrollY));
  });
  await open(page, BENCH);
  expect(await climb(page)).toMatchObject({ at: 3, long: 10, address: BENCH, place: BENCH, heading: "Workbench", level: "Workbench", stop: "workbench" });
  expect(await page.evaluate(() => new Set((window as unknown as { went: number[] }).went).size), "it did not scroll on the way").toBeLessThanOrEqual(1);
  const { width, height } = page.viewportSize()!;
  expect(await page.locator("[data-frame]").boundingBox()).toMatchObject({ x: 0, y: 0, width, height });
  await expect(page.locator(".stop-plate")).toBeHidden();
  // Each stop has a place, at equal steps, and the ground's is the top.
  for (const [i, address] of STOPS.entries()) {
    if (isLive() && i % 3) continue;
    await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), address);
    await shown(page, address);
    expect(await climb(page)).toMatchObject({ at: i, long: 10 });
  }
});

test("down the page is up the Rig: the next stop from the workbench is the rigging, and up the page the cabins", async ({ page }) => {
  slow(300_000);
  await open(page, BENCH);
  const { entries } = await climb(page);
  await wheel(page, 0.7);
  await rests(page, MAST);
  await wheel(page, -1.7);
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ entries, title: "Cabins · Workspaces — The Rig", heading: "Cabins", headings: 1, level: "Cabins", stop: "cabins" });
});

test("each key that scrolls a page scrolls this one, Home to the ground and End to Merge", async ({ page }) => {
  slow(480_000);
  await open(page, CABINS);
  const goes = async (key: string, to: string) => { await page.keyboard.press(key); await rests(page, to); await answers(page, to); };
  await goes("PageDown", BENCH);
  await goes("PageUp", CABINS);
  await goes("Space", BENCH);
  await goes("Shift+Space", CABINS);
  await goes("End", MERGE);
  // There is nothing further.
  await wheel(page, 0.5);
  await moment(page);
  expect(await climb(page)).toMatchObject({ at: 9, address: MERGE, stop: "merge" });
  await goes("Home", GROUND);
  // As far as on any page. Over the live stage a picture drawn in software can lose it.
  if (isLive()) return;
  await page.keyboard.press("ArrowDown");
  await expect.poll(async () => (await climb(page)).at).toBeCloseTo(40 / page.viewportSize()!.height, 2);
});

test("inside a stop's pause the page stays where it is, and slow movements add up until they lead on", async ({ page }) => {
  slow(300_000);
  await page.setViewportSize({ width: 1024, height: 800 });
  await open(page, CABINS);
  await wheel(page, 0.125);
  await page.waitForTimeout(1500);
  expect(await climb(page)).toMatchObject({ at: 2.125, address: CABINS });
  await wheel(page, 0.125);
  await rests(page, BENCH);
  expect((await climb(page)).at).toBe(3);
  await answers(page, BENCH);
  // Five presses of an arrow, however slowly they come.
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(500);
  }
  await rests(page, CABINS);
});

test("between two stops the page is carried on in nine tenths of a second, gently, once it is still", async ({ page }) => {
  // In real time, which software that draws the Rig has none of.
  framesOnly();
  await open(page, LEGS);
  await watch(page);
  await page.evaluate(() => scrollTo(0, innerHeight * 1.4));
  await rests(page, CABINS);
  const seen = (await watched(page)).filter(([, at]) => at !== 1);
  const still = seen.filter(([, at]) => at === 1.4), carried = seen.filter(([, at]) => at > 1.4), there = carried.findIndex(([, at]) => at === 2);
  // What is read at a frame can be from the one before it, and on a busy machine that can
  // be a good while ago. So each time is held to the frames that it was surely between.
  const from = still.at(-1)![0], earliest = still.at(-2)![0];
  expect(from - still[0][0], "it was still for a moment").toBeGreaterThan(120);
  expect(earliest - still[0][0], "and no longer").toBeLessThan(260);
  expect(carried[there][0] - earliest, "it has come after nine tenths of a second").toBeGreaterThan(880);
  expect(carried[there - 2][0] - from, "and not long after").toBeLessThan(920);
  // Gently: it is where a move that starts and settles slowly has it.
  const gently = (ms: number) => { const t = Math.min(1, Math.max(0, ms / 900)); return 1.4 + 0.6 * t * t * (3 - 2 * t); };
  for (const [i, [now, at]] of carried.slice(0, there + 1).entries()) {
    expect(at, `${now - from} ms in`).toBeGreaterThanOrEqual(gently((carried[i - 1]?.[0] ?? from) - from) - 0.002);
    expect(at, `${now - from} ms in`).toBeLessThanOrEqual(gently(now - earliest) + 0.002);
  }
});

test("a visitor is not taken back to the stop they left, unless they turned back toward it", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  // It is nearer to the legs, and they are on their way up.
  await wheel(page, 0.3);
  await rests(page, CABINS);
  // They go up and turn back before it is still: a button that is held keeps it from being
  // carried on meanwhile, however long the pictures take.
  await hold(page);
  await wheel(page, 0.4);
  await at(page, 2.4);
  await wheel(page, -0.12);
  await at(page, 2.28);
  await letGo(page);
  await at(page, 2, 0);
  await rests(page, CABINS);
});

test("a quick scroll passes stops, and is carried to the one that is nearest to where it rests", async ({ page }) => {
  slow(300_000);
  const pictures: string[] = [], pages: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (/\.desk\..*\.webp$/.test(url)) pictures.push(/frames\/([^.]+)/.exec(url)![1]);
    if (request.resourceType() === "fetch" && /\/(levels|landings)\//.test(url)) pages.push(new URL(url).pathname);
  });
  await open(page, GROUND);
  await page.waitForTimeout(500);
  pictures.length = 0;
  const { entries } = await climb(page);
  await watch(page);
  // A push whose momentum lasts, by the page's own clock: no stop on the way is the nearest
  // one for longer than a tenth of a second. A browser that draws the Rig in software is
  // still for too long on the way, and has it in one go.
  if (isLive()) await wheel(page, 3.25);
  else await page.evaluate(() => new Promise<void>((done) => {
    const start = performance.now();
    (function on() {
      const t = Math.min(1, (performance.now() - start) / 400);
      scrollTo(0, innerHeight * 3.25 * (1 - (1 - t) ** 2));
      if (t < 1) requestAnimationFrame(on);
      else done();
    })();
  }));
  await rests(page, BENCH);
  expect(await climb(page)).toMatchObject({ at: 3, entries });
  // One page of words, and over the frames one picture and the one after it.
  expect(pages).toEqual([BENCH]);
  if (isLive()) return;
  // On a busy machine the page can stand still at a stop on the way. Then its picture is
  // shown, as it should be, and the one after it is fetched ahead. How long it was there is
  // no more than from frame to frame.
  const seen = await watched(page), stayed = ["legs-and-keel", "cabins"].map((stop) => {
    const from = seen.findIndex(([, , at]) => at === stop), to = seen.findIndex(([, , at], i) => i > from && at !== stop);
    return from < 0 ? 0 : seen[to][0] - seen[from - 1][0];
  });
  const passed = pictures.filter((shot) => ["legs", "cabins"].includes(shot));
  if (Math.max(...stayed) < 150) expect(passed).toEqual([]);
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`pictures take each other's place once in a second on the way, and where the scrolling stops at once (${motion})`, async ({ page }) => {
    framesOnly();
    await page.emulateMedia({ reducedMotion: motion });
    await sweeps(page, [0, 8]);
  });

  // Down the page's way none is fetched ahead.
  test(`one that is late on the way counts from when it is there (${motion})`, async ({ page }) => {
    framesOnly();
    await page.emulateMedia({ reducedMotion: motion });
    await sweeps(page, [9, 1], [REVIEW, 600]);
  });

  test(`after three short scrolls in a row the address and the words are the third stop's at once, and its picture is not a third in one second (${motion})`, async ({ page }) => {
    framesOnly();
    await page.emulateMedia({ reducedMotion: motion });
    await successive(page, [1, 2, 3]);
  });

  for (const ms of [150, 600, 1500]) test(`nor is it where the first picture is ${ms} ms late (${motion})`, async ({ page }) => {
    framesOnly();
    await page.emulateMedia({ reducedMotion: motion });
    await successive(page, [2, 3, 4], ms);
  });

  // Each is held to every rule of climb-rules.ts on the way, in a window where the stops have
  // their pictures in different places.
  test.describe(`a visitor whose pictures are late (${motion})`, () => {
    test.use({ viewport: { width: 1024, height: 900 }, contextOptions: { reducedMotion: motion } });
    test.beforeEach(framesOnly);
    const all = (ms: number): Late => Array(10).fill(ms), but = (late: Record<number, number | null>): Late => all(0).map((ms, stop) => (stop in late ? late[stop] : ms));
    const each = (stops: readonly number[], wait: number): Step[] => stops.flatMap((to) => [{ to, in: 0 }, { wait }]);

    for (const [stops, slow] of [[[2, 4, 2, 3], 4], [[3, 2, 3, 4], 2]] as const)
      test(`back at a picture that never left, by ${stops}, has the next at once`, async ({ page }) => {
        // In this window the stops have their pictures in nearly one place, so that a wait
        // is all that can be wrong here.
        await page.setViewportSize({ width: 1280, height: 800 });
        const { changes, said } = await rules(page, 0, each(stops, 250).slice(0, -1), but({ [slow]: 800 }));
        expect(changes.map(({ stop }) => stop), said).toEqual([stops[0], stops[3]]);
        expect(changes[1].after, said).toBeLessThan(400);
      });

    test("the last picture stays where it was until the next is there, and fades from there", async ({ page }) => {
      const { changes, papers, moments, said } = await rules(page, 3, [{ to: 2, in: 0 }], but({ 2: 750 }));
      expect(changes.map(({ stop }) => stop), said).toEqual([2]);
      expect(changes[0].after, said).toBeGreaterThan(750);
      expect(papers, said).toEqual([]);
      expect(new Set(moments.filter(({ picture }) => picture === 3).map(({ stands }) => stands)).size, "one place").toBe(1);
    });

    for (const [what, to] of [["between two stops", 2.76], ["at one", 3]] as const)
      test(`a long scroll that ends ${what} has no paper before a second at rest`, async ({ page }) => {
        const { papers, changes, said } = await rules(page, 0, [{ to: 2.56, in: 0 }, { to, in: 1200 }], but({ 3: 1700 }));
        expect(changes.at(-1)!.stop, said).toBe(3);
        for (const after of papers) expect(after, said).toBeGreaterThan(to === 3 ? 1100 : 2000);
      });

    test("a scroll that ends between two stops, with every picture late, is carried on without paper", async ({ page }) => {
      const { changes, papers, said } = await rules(page, 1, [{ to: 2.6, in: 700 }], all(900));
      expect(changes.at(-1)!.stop, said).toBe(3);
      expect(papers, said).toEqual([]);
    });

    // With 480 ms a picture comes once the page has gone on, and may be given up for the right
    // one. With 800 it comes while the page is there.
    for (const wait of [480, 800]) test(`four stops, one every ${wait} ms, with every picture 450 ms on its way: none is covered as it comes`, async ({ page }) => {
      const { changes, papers, said } = await rules(page, 5, each([4, 3, 2, 1], wait), all(450));
      expect(papers, said).toEqual([]);
      if (wait === 800) expect(changes.map(({ stop }) => stop), said).toEqual([4, 3, 2, 1]);
      expect(changes.at(-1)!.stop, said).toBe(1);
      // Each stands until the next is there, which takes that long.
      for (const [i, { after }] of changes.entries()) if (i) expect(after - changes[i - 1].after, said).toBeGreaterThan(400);
    });

    test("one that takes long has paper after a second at rest, and comes", async ({ page }) => {
      const { changes, papers, said } = await rules(page, 0, [{ to: 3, in: 0 }], but({ 3: 2400 }));
      expect(papers.length, said).toBe(1);
      expect(changes.map(({ stop }) => stop), said).toEqual([3]);
    });

    test("one that fails is told of at once, has paper after its second, and is left behind", async ({ page }) => {
      const { changes, papers, moments, said } = await rules(page, 1, [{ to: 4, in: 0 }, { wait: 2200 }, { to: 5, in: 0 }], but({ 4: null }));
      const told = moments.find(({ failed }) => failed === 4), left = moments.findLast(({ moved }) => moved)!.time;
      expect(told, said).toBeDefined();
      expect(told!.paper, "before there is paper").toBe(false);
      expect(papers.length, said).toBe(1);
      expect(changes.map(({ stop }) => stop), said).toEqual([5]);
      expect(moments.filter(({ time, failed }) => time > left + 900 && failed !== null), said).toEqual([]);
    });
  });

  test(`the parts are named while the page is at rest and not as it goes by (${motion})`, async ({ page }) => {
    framesOnly();
    await page.emulateMedia({ reducedMotion: motion });
    await namedAtRest(page);
  });
}

// CLIMB_SEEDS has it try more of them, and CLIMB_SEED one that failed.
const { CLIMB_SEED: one, CLIMB_SEEDS: many } = process.env;
for (let seed = Number(one) || 1; seed <= (Number(one) || Number(many) || 12); seed++) {
  const viewport = seed % 2 ? { width: 1024, height: 900 } : { width: 1280, height: 800 }, reducedMotion = seed % 4 < 2 ? "reduce" : "no-preference";
  test.describe(`a visitor who scrolls as they like, seed ${seed}`, () => {
    test.use({ viewport, contextOptions: { reducedMotion } });
    test(`has each picture by every rule, however late it is (${viewport.width} × ${viewport.height}, ${reducedMotion})`, async ({ page }) => {
      framesOnly();
      test.setTimeout(60_000);
      await wanderer(page, seed);
    });
  });
}

test("what the visitor does ends the move where it is, and it goes on once they are done", async ({ page }) => {
  framesOnly();
  await open(page, LEGS);
  await watch(page);
  // When the page itself hears of what was done.
  await page.evaluate(() => { for (const what of ["pointerdown", "keydown", "wheel"]) document.addEventListener(what, () => Object.assign(window, { heard: performance.now() }), { capture: true, passive: true }); });
  const part = async () => {
    await page.evaluate(() => scrollTo(0, innerHeight * 1.45));
    await expect.poll(async () => (await climb(page)).at).toBeGreaterThan(1.5);
  };
  for (const how of ["a press", "a key", "a scroll"] as const) {
    await part();
    if (how === "a press") await page.mouse.down();
    if (how === "a key") await page.keyboard.press("a");
    if (how === "a scroll") await wheel(page, -0.2);
    await page.waitForTimeout(200);
    // From two frames after that, and until it has been still for as long as it has to be.
    const heard = await page.evaluate(() => (window as unknown as { heard: number }).heard), seen = await watched(page);
    const before = seen.findLast(([now]) => now < heard)![1], places = new Set(seen.filter(([now]) => now > heard + 34 && now < heard + 140).map(([, at]) => at)), [place] = places;
    expect([...places], how).toHaveLength(1);
    // A scroll moves it first, by as much as the visitor scrolls it.
    if (how === "a scroll") expect(place).toBeLessThan(1.45);
    else expect(Math.abs(place - before), how).toBeLessThan(0.03);
    // A button that is held holds the page.
    if (how === "a press") {
      await page.waitForTimeout(600);
      expect((await climb(page)).at).toBeCloseTo(place, 3);
      await page.mouse.up();
    }
    await rests(page, how === "a scroll" ? LEGS : CABINS);
    if (how === "a scroll") continue;
    await page.evaluate(() => document.querySelector<TheRig>("the-rig")!.navigator.go("/levels/legs-and-keel/"));
    await rests(page, LEGS);
  }
});

test("the names change half way, and the address, the title and the words together once the page is still", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  const before = await climb(page);
  // A finger that is down keeps the page from being carried on.
  await hold(page);
  await page.evaluate(() => scrollTo(0, Math.ceil(innerHeight * 1.5) - 2));
  await moment(page);
  expect(await climb(page)).toMatchObject({ stop: "legs-and-keel", heading: "Legs and keel", level: "Legs and keel", address: LEGS });
  await page.evaluate(() => scrollTo(0, Math.ceil(innerHeight * 1.5)));
  await expect.poll(async () => (await climb(page)).stop, { timeout: 30_000 }).toBe("cabins");
  await expect(page.locator(".names .stack-name")).toHaveText("· Workspaces");
  await expect(page.locator("h1")).toHaveText("Cabins · Workspaces");
  expect(await page.locator(".sentence-short").textContent()).toBe(await page.evaluate(() => document.querySelector<TheRig>("the-rig")!.data.places.cabins.sentence));
  expect(await climb(page)).toMatchObject({ heading: "Cabins", headings: 1, level: "Cabins", address: LEGS, title: before.title, words: LEGS });
  await page.evaluate(() => {
    const told: string[] = [];
    Object.assign(window, { told });
    const say = () => told.push([location.pathname, document.title, document.querySelector<HTMLElement>("article[data-words]")!.dataset.address].join(" "));
    new MutationObserver(say).observe(document.querySelector("title")!, { childList: true });
  });
  await letGo(page);
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ title: "Cabins · Workspaces — The Rig", entries: before.entries, kept: 2 });
  expect(await page.evaluate(() => (window as unknown as { told: string[] }).told), "once, all three").toEqual([`${CABINS} Cabins · Workspaces — The Rig ${CABINS}`]);
});

test("the focus stays where it was, and a stop is announced once, where the page rests", async ({ page }) => {
  slow(300_000);
  await open(page, GROUND);
  await page.locator("#altimeter-cabins").focus();
  await page.evaluate(() => {
    const said: string[] = [], region = document.querySelector(".stop-said")!;
    Object.assign(window, { said });
    new MutationObserver(() => said.push(region.textContent!)).observe(region, { childList: true });
  });
  const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
  await wheel(page, 1.7);
  await rests(page, CABINS);
  expect(await focused(page)).toBe("altimeter-cabins");
  await expect.poll(said).toEqual(["Cabins"]);
  // In the names, the focus says it.
  await page.locator(".open-plate").focus();
  await wheel(page, 1);
  await rests(page, BENCH);
  await expect.poll(() => focused(page)).toBe("level-workbench-open-plate");
  await page.locator("h1").focus();
  await wheel(page, 1);
  await rests(page, MAST);
  await expect.poll(() => focused(page)).toBe("level-rigging-heading");
  expect(await said()).toEqual(["Cabins"]);
});

test("where the words cannot be had everything else is the nearest stop's, and they are asked for again", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  let refused = true, asked = 0;
  await page.route(`**${CABINS}`, (route) => { if (route.request().resourceType() === "fetch") asked++; return refused && route.request().resourceType() === "fetch" ? route.abort() : route.continue(); });
  const before = await climb(page);
  await wheel(page, 0.7);
  await at(page, 2, 0);
  await expect.poll(() => asked, { timeout: 60_000 }).toBe(1);
  await settledOn(page, "cabins");
  expect(await climb(page)).toEqual({ ...before, at: 2, place: CABINS, heading: "Cabins", level: "Cabins", stop: "cabins" });
  await expect(page.locator("#callout-new-cabin")).toBeVisible();
  await expect(page.locator(".rig-status:not(:empty)")).toHaveCount(isLive() ? 0 : 1);
  await expect(page.locator(".rig-status a")).toHaveCount(0);
  // A small movement, and the page comes to rest again.
  await wheel(page, 0.05);
  await expect.poll(() => asked, { timeout: 60_000 }).toBe(2);
  // The page they are in is loaded in full.
  await page.evaluate(() => { document.title = "the page that was"; });
  await page.locator(".open-plate").click();
  await expect(page).toHaveURL(new RegExp(`${CABINS}$`));
  await expect(page).toHaveTitle(/Cabins/);
  refused = false;
});

test("Open plate while a stop's words are on their way opens them as they come", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  const words = await holdFetches(page, `**${CABINS}`);
  await wheel(page, 0.7);
  await expect.poll(words.asked, { timeout: 90_000 }).toBe(1);
  await page.locator(".open-plate").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".stop-plate")).toBeHidden();
  await words.release();
  await expect(page.locator(".stop-plate")).toBeVisible();
  await expect(page.locator(".stop-plate")).toHaveAttribute("aria-labelledby", "level-cabins-heading");
});

for (const [side, from, press, to] of [["before", 1.3, 1.32, LEGS], ["after", 1.3, 1.6, CABINS]] as const) {
  test(`Open plate while the page is being carried on, ${side} the middle, keeps the stop that is named, and its plate open`, async ({ page }) => {
    framesOnly();
    await open(page, LEGS);
    const name = to === LEGS ? "legs-and-keel" : "cabins";
    // Pressed by the page's own clock, in the frame in which it has come so far.
    await page.evaluate(({ from, press }) => new Promise<void>((done) => {
      scrollTo(0, innerHeight * from);
      (function look() {
        if (scrollY < innerHeight * press) return void requestAnimationFrame(look);
        document.querySelector<HTMLElement>(".open-plate")!.click();
        done();
      })();
    }), { from, press });
    await expect(page.locator(".stop-plate")).toBeFocused();
    await expect(page.locator(".stop-plate")).toHaveAttribute("aria-labelledby", `level-${name}-heading`);
    const there = { at: STOPS.indexOf(to), address: to, stop: name };
    expect(await climb(page)).toMatchObject(there);
    await page.waitForTimeout(1200);
    expect(await climb(page)).toMatchObject(there);
    await expect(page.locator(".stop-plate")).toBeVisible();
  });
}

test("Open plate between two stops, with the words still to come, has the page at the stop that is named from the press on", async ({ page }) => {
  framesOnly();
  await open(page, LEGS);
  const words = await holdFetches(page, `**${CABINS}`);
  await wheel(page, 0.7);
  await expect.poll(async () => [(await climb(page)).at, words.asked()]).toEqual([2, 1]);
  // On from there, and pressed by the page's own clock as it is being carried to the
  // workbench, while the cabins are still what the names say.
  const named = await page.evaluate(() => new Promise((done) => {
    scrollTo(0, innerHeight * 2.35);
    (function look() {
      if (scrollY < innerHeight * 2.36) return void requestAnimationFrame(look);
      const { stop } = document.body.dataset;
      document.querySelector<HTMLElement>(".open-plate")!.click();
      done(stop);
    })();
  }));
  expect(named).toBe("cabins");
  // Its words can take as long as they like, and longer than the page would have had to go.
  const there = { at: 2, stop: "cabins", place: CABINS, words: LEGS, address: LEGS };
  expect(await climb(page)).toMatchObject(there);
  await page.waitForTimeout(1300);
  expect(await climb(page)).toMatchObject(there);
  await words.release();
  await expect(page.locator(".stop-plate")).toBeFocused();
  await expect(page.locator(".stop-plate")).toHaveAttribute("aria-labelledby", "level-cabins-heading");
  expect(await climb(page)).toMatchObject({ at: 2, stop: "cabins", place: CABINS, words: CABINS, address: CABINS });
});

test("words that come late for a stop the visitor has left again are not put in place", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  const before = await climb(page), words = await holdFetches(page, `**${CABINS}`);
  await wheel(page, 0.7);
  await expect.poll(words.asked, { timeout: 90_000 }).toBe(1);
  // Back, to a stop whose words are there already, so nothing else is asked for.
  await wheel(page, -1);
  await at(page, 1, 0.001);
  await page.waitForTimeout(500);
  await words.release();
  expect(await climb(page)).toEqual(before);
  await settledOn(page, "legs");
  // The page goes on from there as from any stop, and asks for them anew.
  await wheel(page, 0.7);
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ at: 2, heading: "Cabins", level: "Cabins", entries: before.entries });
});

test("words that come late leave the focus where the visitor has put it meanwhile", async ({ page }) => {
  slow(300_000);
  await open(page, LEGS);
  const words = await holdFetches(page, `**${CABINS}`);
  await page.locator(".open-plate").focus();
  await wheel(page, 0.7);
  await expect.poll(words.asked, { timeout: 90_000 }).toBe(1);
  await page.locator("#altimeter-workbench").focus();
  await words.release();
  await rests(page, CABINS);
  await page.waitForTimeout(300);
  expect(await focused(page)).toBe("altimeter-workbench");
  // The other way too: who comes to the control while they are on their way keeps it.
  const next = await holdFetches(page, `**${BENCH}`);
  await wheel(page, 0.7);
  await expect.poll(next.asked, { timeout: 90_000 }).toBe(1);
  await page.locator(".open-plate").focus();
  await next.release();
  await rests(page, BENCH);
  await expect.poll(() => focused(page)).toBe("level-workbench-open-plate");
});

test("before the address has caught up with the page, the altimeter goes by the stop that is marked", async ({ page }) => {
  slow(480_000);
  await open(page, LEGS);
  const { entries } = await climb(page);
  const past = async () => {
    await hold(page);
    await page.evaluate(() => scrollTo(0, innerHeight * 2.1));
    await expect.poll(async () => (await climb(page)).level, { timeout: 30_000 }).toBe("Cabins");
    expect((await climb(page)).address).toBe(LEGS);
  };
  const choose = async (id: string) => { await page.evaluate((id) => document.getElementById(id)!.click(), id); await letGo(page); };
  // The stop that is marked: the page goes to its place, and nothing is added.
  await past();
  await choose("altimeter-cabins");
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ at: 2, heading: "Cabins", level: "Cabins", entries });
  // The one the address still has is another place, and Back leads to the marked one.
  await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), LEGS);
  await rests(page, LEGS);
  await settledOn(page, "legs");
  await past();
  await choose("altimeter-legs-and-keel");
  await expect.poll(async () => (await climb(page)).entries, { timeout: 30_000 }).toBe(entries + 2);
  await rests(page, LEGS);
  expect(await climb(page)).toMatchObject({ at: 1, heading: "Legs and keel", level: "Legs and keel", stop: "legs-and-keel" });
  await expect(page.locator("h1")).toHaveText("Legs and keel · Hosts by role");
  await page.goBack({ waitUntil: "commit" });
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ at: 2, heading: "Cabins", level: "Cabins" });
});

for (const when of ["while the page is still moving", "while the words are on their way", "once it has come to rest"] as const) {
  test(`a window made a phone's ${when} has one stop in its words, its names and its picture`, async ({ page }) => {
    slow(480_000);
    await open(page, LEGS);
    const words = when.startsWith("while the words") ? await holdFetches(page, `**${CABINS}`) : null;
    await wheel(page, 1);
    if (words) await expect.poll(words.asked, { timeout: 90_000 }).toBe(1);
    else if (when.startsWith("once")) await rests(page, CABINS);
    else await page.waitForTimeout(60);
    const { width, height } = page.viewportSize()!, to = when.startsWith("once") ? CABINS : LEGS;
    const one = () => climb(page).then(({ address, words, place, heading, stop }) => ({ address, words, place, heading, stop }));
    const all = { address: to, words: to, place: to, heading: to === LEGS ? "Legs and keel" : "Cabins", stop: to === LEGS ? "legs-and-keel" : "cabins" };
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(async () => (await stage(page))?.set, { timeout: 30_000 }).toBe("phone");
    await settledOn(page, await shotOf(page, to));
    await words?.release();
    // Nothing that was still to come changes it.
    await page.waitForTimeout(500);
    expect(await one()).toEqual(all);
    expect((await stage(page))!.shot).toBe(await shotOf(page, to));
    await page.setViewportSize({ width, height });
    await expect.poll(async () => (await stage(page))?.set, { timeout: 90_000 }).toBe("desk");
    await rests(page, to);
    expect(await one()).toEqual(all);
    expect((await climb(page)).at).toBe(STOPS.indexOf(to));
  });
}

test("a choice made while the page moves fast stands: it is measured from where the page is by then", async ({ page }) => {
  framesOnly();
  await open(page, GROUND);
  // The page is told of a scroll in the frame after it. The choice comes before that.
  await page.evaluate(() => {
    scrollTo(0, innerHeight * 1.7);
    void document.querySelector<TheRig>("the-rig")!.navigator.go("/levels/rigging/");
  });
  await rests(page, MAST);
  expect(await climb(page)).toMatchObject({ at: 4, heading: "Rigging" });
});

test("a stop chosen on the altimeter has the page at its place, one entry more and the focus on its name", async ({ page }) => {
  slow(300_000);
  await open(page, GROUND);
  const { entries } = await climb(page);
  await page.locator("#altimeter-workbench").click();
  await rests(page, BENCH);
  expect(await climb(page)).toMatchObject({ at: 3, entries: entries + 1 });
  expect(await focused(page)).toBe("level-workbench-heading");
  // The stop that is shown, with the page a little way off its place.
  await wheel(page, 0.15);
  await at(page, 3.15);
  await page.locator("#altimeter-workbench").click();
  await at(page, 3, 0);
  expect(await climb(page)).toMatchObject({ address: BENCH, entries: entries + 1 });
});

for (const [what, selector, moves] of [["a stop", "#altimeter-rigging", [0.04, 0.03]], ["a part", "#callout-cabin", [0.06]], ["a wire", "#legend-events", [0.06]], ["the manifest", "#mode-manifest", [0.06]]] as const) {
  test(`a scroll gives up ${what} that was chosen and has not come, and a slip does not`, async ({ page }) => {
    slow(300_000);
    await open(page, CABINS);
    const to = (await page.locator(selector).getAttribute("href"))!, before = await climb(page);
    const words = await holdFetches(page, `**${to}`);
    await page.locator(selector).focus();
    await page.keyboard.press("Enter");
    await expect.poll(words.asked, { timeout: 60_000 }).toBe(1);
    for (const move of moves) {
      await wheel(page, move);
      await page.waitForTimeout(isLive() ? 500 : 300);
    }
    await words.release();
    expect(await climb(page)).toEqual({ ...before, at: expect.closeTo(2 + moves.reduce((sum, move) => sum + move, 0), 2) });
    await expect(page.locator(".panel")).toBeHidden();
    await expect(page.locator(".rig-status a")).toHaveCount(0);
    // Less than that is what was left of an earlier push.
    await page.unroute(`**${to}`);
    const again = await holdFetches(page, `**${to}`);
    await page.locator(selector).focus();
    await page.keyboard.press("Enter");
    await expect.poll(again.asked, { timeout: 60_000 }).toBe(1);
    await wheel(page, 0.03);
    await page.waitForTimeout(300);
    await again.release();
    await shown(page, to);
    expect(await page.evaluate(() => history.length)).toBe(before.entries + 1);
  });
}

test("Back and Forward return to the stop that was left, also where the page was still to be carried on to it", async ({ page }) => {
  slow(480_000);
  await open(page, CABINS);
  // Held between two stops, with the workbench the one it would go to.
  await hold(page);
  await page.evaluate(() => scrollTo(0, innerHeight * 2.7));
  await expect.poll(async () => (await climb(page)).stop).toBe("workbench");
  const { entries } = await climb(page);
  await page.evaluate(() => document.querySelector<HTMLElement>("#altimeter-legs-and-keel")!.click());
  await letGo(page);
  await rests(page, LEGS);
  expect(await climb(page)).toMatchObject({ at: 1, entries: entries + 1 });
  await page.goBack({ waitUntil: "commit" });
  await rests(page, BENCH);
  expect((await climb(page)).at).toBe(3);
  await page.goForward({ waitUntil: "commit" });
  await rests(page, LEGS);
  expect((await climb(page)).at).toBe(1);
});

test("while a part is open the page does not scroll, and closing it has the stop's place again", async ({ page }) => {
  slow(480_000);
  await open(page, CABINS);
  await wheel(page, 0.1);
  await at(page, 2.1);
  for (const close of ["Escape", "Back"]) {
    await page.locator("#callout-cabin").focus();
    await page.keyboard.press("Enter");
    await shown(page, PART);
    await settledOn(page, await shotOf(page, PART));
    expect(await climb(page)).toMatchObject({ at: 0, long: 1 });
    const { width, height } = page.viewportSize()!;
    await page.mouse.move(width * 0.3, height * 0.5);
    await wheel(page, 0.5);
    // The plate scrolls where it is longer than its room, and moves nothing past its end.
    await page.mouse.move(width - 100, height / 2);
    for (let i = 0; i < 4; i++) await wheel(page, 2);
    await moment(page);
    expect(await climb(page)).toMatchObject({ at: 0, long: 1, address: PART });
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.goBack({ waitUntil: "commit" });
    await rests(page, CABINS);
    expect(await climb(page)).toMatchObject({ at: 2, long: 10 });
    await expect.poll(() => focused(page), { timeout: 90_000 }).toBe("callout-cabin");
  }
});

test("a part opened at its own address closes to its level, with the page at that stop's place", async ({ page }) => {
  slow(300_000);
  await page.goto(PART);
  await page.locator("body[data-round]").waitFor({ state: "attached", timeout: 90_000 });
  await page.locator("#rig-close").click();
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ at: 2, long: 10 });
});

test("another window has the page at the same place among the stops", async ({ page }) => {
  slow(300_000);
  await open(page, BENCH);
  await wheel(page, 0.1);
  await at(page, 3.1);
  const { at: place } = await climb(page), { width } = page.viewportSize()!;
  for (const height of [640, 1000]) {
    await page.setViewportSize({ width, height });
    await expect.poll(async () => { const now = await climb(page); return [Math.abs(now.at - place) < 0.003, now.long, now.address, now.place]; }).toEqual([true, 10, BENCH, BENCH]);
  }
  // A phone's page is as long as its words, and opens at its top.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await stage(page))?.set).toBe("phone");
  expect((await climb(page)).at).toBe(0);
  await expect(page.locator("body[data-climbs]")).toHaveCount(0);
  await page.setViewportSize({ width, height: 700 });
  await expect.poll(async () => (await stage(page))?.set, { timeout: 90_000 }).toBe("desk");
  await rests(page, BENCH);
  expect(await climb(page)).toMatchObject({ at: 3, long: 10 });
});

test("a reload comes back to the stop, though its page is another one until the Rig is there", async ({ page }) => {
  slow(300_000);
  await open(page, GROUND);
  await wheel(page, 1.7);
  await rests(page, CABINS);
  await page.waitForTimeout(300);
  await page.reload();
  await ready(page);
  await rests(page, CABINS);
  expect(await climb(page)).toMatchObject({ at: 2, long: 10 });
});

test("a plate that is open stays open inside the stop's pause, and closes as the page passes to another", async ({ page }) => {
  slow(300_000);
  await open(page, CABINS);
  await openWords(page);
  await expect(page.locator(".stop-plate")).toBeFocused();
  await wheel(page, 0.1);
  await moment(page);
  await expect(page.locator(".stop-plate")).toBeVisible();
  await wheel(page, 0.7);
  await expect(page.locator(".stop-plate")).toBeHidden();
  await rests(page, BENCH);
  await expect(page.locator(".stop-plate")).toBeHidden();
  await expect.poll(() => focused(page)).toBe("level-workbench-open-plate");
  // The links in it lead on.
  await openWords(page);
  await page.locator("#level-workbench-n-up").click();
  await rests(page, MAST);
  await expect(page.locator(".stop-plate")).toBeHidden();
  expect(await focused(page)).toBe("level-rigging-heading");
});

test("Climb, chosen on the climb, brings the page to the stop that is shown and adds nothing", async ({ page }) => {
  slow(300_000);
  await open(page, FRAME);
  const before = await climb(page);
  await wheel(page, 0.15);
  await at(page, 5.15);
  await page.locator("#mode-climb").click();
  await at(page, 5, 0);
  expect(await climb(page)).toEqual(before);
});

test.describe("with reduced motion", () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

  test("a page that rests between two stops is moved in one go, and the callouts are there wherever it rests", async ({ page }) => {
    slow(300_000);
    await open(page, LEGS);
    await watch(page);
    await hold(page);
    await page.evaluate(() => scrollTo(0, innerHeight * 1.7));
    await settledOn(page, "cabins");
    // It rests there for as long as the button is held.
    await expect(page.locator("#callout-new-cabin")).toBeVisible();
    expect((await climb(page)).at).toBeCloseTo(1.7, 2);
    await letGo(page);
    await rests(page, CABINS);
    const places = new Set((await watched(page)).map(([, at]) => Math.round(at * 100) / 100));
    expect([...places]).toEqual([1, 1.7, 2]);
  });

  /** Notes each fade of a picture from here on, and each that the browser would make. */
  const fades = {
    watch: (page: Page) => page.evaluate(() => {
      const fades: unknown[] = [];
      Object.assign(window, { fades });
      const { animate } = Element.prototype;
      Element.prototype.animate = function (this: Element, ...given: Parameters<Element["animate"]>) {
        const [frames, { duration, easing }] = given as [Keyframe[], KeyframeAnimationOptions];
        if (this.closest("[data-frame]")) fades.push({ from: frames[0].opacity, to: frames[1].opacity, duration, easing });
        return animate.apply(this, given);
      };
      const start = document.startViewTransition?.bind(document);
      if (start) document.startViewTransition = ((update: () => void) => { fades.push("the browser's"); return start(update); }) as typeof document.startViewTransition;
    }),
    seen: (page: Page) => page.evaluate(() => (window as unknown as { fades: unknown[] }).fades.splice(0)),
  };
  const CONTROL = { from: 1, to: 0, duration: 120, easing: "cubic-bezier(0.2, 0, 0, 1)" };
  for (const how of ["scrolled to", "chosen by a link"] as const) {
    test(`a stop that is ${how} fades in over the last, in the time of control`, async ({ page }) => {
      slow(300_000);
      await open(page, LEGS);
      await page.waitForTimeout(isLive() ? 1500 : 500);
      await fades.watch(page);
      // Its picture can be there already or be still to come, over the frames.
      for (const [link, address, shot] of [["#altimeter-cabins", CABINS, "cabins"], ["#altimeter-rigging", MAST, "mast"], ["#altimeter-cabins", CABINS, "cabins"]] as const) {
        if (how === "scrolled to") await page.evaluate((stop) => scrollTo(0, innerHeight * stop), STOPS.indexOf(address));
        else await page.locator(link).click();
        await rests(page, address);
        await settledOn(page, shot);
        await page.waitForTimeout(200);
        const seen = await fades.seen(page);
        expect(seen.length, shot).toBeGreaterThan(0);
        for (const fade of seen) expect(fade, shot).toEqual(CONTROL);
        // Nothing of the last one is left over it.
        await expect(page.locator(".stage > .cut")).toHaveCount(0);
      }
    });
  }

  test("a picture that comes while the last one is still fading is not hidden behind a sheet of paper that comes back", async ({ page }) => {
    framesOnly();
    await open(page, LEGS);
    await page.waitForTimeout(500);
    // Each fade takes ten times as long, so that the picture is there well within it.
    await page.evaluate(() => {
      const { animate } = Element.prototype;
      Element.prototype.animate = function (this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
        return animate.call(this, frames, { ...options, duration: (options.duration as number) * 10 });
      } as typeof animate;
      // At each frame, how opaque the copy of the last picture is that fades, and how much
      // of what is seen is that, the paper, the new one and the last itself, which the stage
      // keeps under its veil: a layer covers what is under it by as much as it is opaque.
      const seen: { own: number; fading: number; paper: number; next: number; last: number }[] = [];
      Object.assign(window, { seen });
      const root = document.querySelector<HTMLElement>(".stage")!;
      const last = root.querySelector<HTMLImageElement>("img.frame-picture")!.dataset.shot;
      (function look() {
        const depth = (el: Element) => Number(getComputedStyle(el).zIndex) || 0;
        const layers = [...root.children].filter((el) => el.matches("img, .veil") && getComputedStyle(el).display !== "none")
          .map((el, i) => ({ el, i })).sort((a, b) => depth(b.el) - depth(a.el) || b.i - a.i);
        const share = { own: 0, fading: 0, paper: 0, next: 0, last: 0 };
        let left = 1;
        for (const { el } of layers) {
          const opaque = Number(getComputedStyle(el).opacity), kind = el.matches(".veil") ? "paper" : (el as HTMLElement).dataset.shot !== last ? "next" : el.matches(".cut") ? "fading" : "last";
          share[kind] += left * opaque;
          if (kind === "fading") share.own = opaque;
          left *= 1 - opaque;
        }
        seen.push(share);
        requestAnimationFrame(look);
      })();
    });
    // A stop whose picture is not fetched ahead.
    await page.locator("#altimeter-rigging").click();
    await settledOn(page, "mast");
    await expect(page.locator(".stage > .cut")).toHaveCount(0);
    const seen = await page.evaluate(() => (window as unknown as { seen: { own: number; fading: number; paper: number; next: number; last: number }[] }).seen);
    const come = seen.findIndex(({ next }) => next > 0);
    expect(seen[come].own, "the last one is still there as the next one comes").toBeGreaterThan(0.05);
    // Nothing is ever over the one that fades, so what is under it comes through as it goes.
    for (const { fading, own } of seen) expect(fading).toBeCloseTo(own, 3);
    // The paper comes and goes once.
    const top = seen.findIndex(({ paper }) => paper === Math.max(...seen.map(({ paper }) => paper)));
    expect(seen.filter(({ paper }, i) => i > 0 && (i <= top ? paper < seen[i - 1].paper : paper > seen[i - 1].paper))).toEqual([]);
    expect(seen.at(-1)).toEqual({ own: 0, fading: 0, paper: 0, next: 1, last: 0 });
  });

  test("asked for between two stops, it has the page at its stop at once", async ({ page }) => {
    slow(300_000);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await open(page, LEGS);
    await hold(page);
    await page.evaluate(() => scrollTo(0, innerHeight * 1.4));
    await page.waitForTimeout(500);
    await letGo(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await at(page, 2, 0);
    await rests(page, CABINS);
    await settledOn(page, "cabins");
  });
});
