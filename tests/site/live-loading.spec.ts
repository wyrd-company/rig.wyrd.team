// The page before the live Rig is there, and how the one becomes the other, as
// docs/features/while-the-rig-loads.yml says. Both need a browser that can draw.
// What a browser that cannot draw is given is in loading.desk-only.spec.ts, and
// a context that is lost with a plate open or in a play in live-stage.spec.ts.
import { expect, type Page } from "@playwright/test";
import { pictureOf, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { hold, LIVE, loseContext, open, rig } from "./live.ts";

const LEVEL = "/levels/cabins/", CONTAINER = "/parts/new-cabin/", WIRE = "/wires/events/";
const PAGE = /\/_astro\/Page\.astro_[^/]+\.js$/, ELEMENT = /\/_astro\/the-rig\.[^/]+\.js$/, DATA = /\/rig\.[0-9a-f]+\.json$/;
const DRAWING = "Drawing the Rig. Every plate and route is ready to read below.";
const CANNOT_DRAW = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";
const FROM_PICTURES = "The Rig is now shown from pictures; every level, wire and plate still works.";
const status = (page: Page) => page.locator(".rig-status");
const picture = (page: Page) => page.locator("[data-frame] img[data-frame-img]");

/** Stops the fade as it begins, for `fade.go` to let it run. */
function catchFade() {
  const { animate } = Element.prototype;
  const caught = ((window as unknown as { fade: Fade }).fade = { count: 0, timing: null, target: "", at: null } as Fade);
  Element.prototype.animate = function (...how) {
    const animation = animate.apply(this, how);
    if (this.closest(".stage[data-stage=live]")?.querySelector(".fade") === this) return animation;
    caught.count++;
    caught.at = animation;
    caught.target = this.tagName;
    const { duration, easing } = how[1] as KeyframeAnimationOptions;
    caught.timing = [duration, easing];
    if (!sessionStorage.getItem("run")) animation.pause();
    return animation;
  };
}
type Fade = { count: number; timing: unknown; target: string; at: Animation | null };
const fade = {
  watch: (page: Page) => page.addInitScript(catchFade),
  now: (page: Page) => page.evaluate(() => { const { count, timing, target } = (window as unknown as { fade: Fade }).fade; return { count, timing, target }; }),
  finish: (page: Page) => page.evaluate(() => (window as unknown as { fade: Fade }).fade.at!.finish()),
};

test("before its script has come the page is whole, says nothing for a second and then that the Rig is coming", async ({ page }) => {
  const element = await hold(page, ELEMENT);
  await page.goto(LEVEL);
  await picture(page).evaluate((img: HTMLImageElement) => img.decode());
  const early = await page.evaluate(() => new Promise<string | null>((done) => setTimeout(() => done(document.querySelector(".rig-status")!.textContent), 500)));
  expect(early).toBe("");
  const place = await picture(page).boundingBox();
  await expect(status(page)).toHaveText(DRAWING);
  // It is told once, politely, and there is no bar and nothing that spins.
  await expect(page.getByRole("status")).toHaveCount(1);
  await expect(page.locator("progress, [role=progressbar], .stage")).toHaveCount(0);
  await expect(page.locator("article[data-words]")).toBeVisible();
  element.release();
  await ready(page);
  await expect(status(page)).toHaveText("");
  expect(await picture(page).boundingBox()).toEqual(place);
});

test("a link before the Rig is ready is followed by the browser", async ({ page }) => {
  const live = await hold(page, LIVE);
  await page.goto(LEVEL);
  await expect.poll(live.asked).toBe(1);
  await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; });
  await page.locator("#level-cabins-n-up").click();
  await expect(page.locator("article[data-words]")).toHaveAttribute("data-address", "/levels/workbench/");
  expect(await page.evaluate(() => "same" in window)).toBe(false);
  live.release();
  await ready(page);
});

test("a Rig that is ready soon says nothing", async ({ page }) => {
  // Software takes seconds to draw it, so the page's clock goes on by 5 ms each
  // time this looks, and by five seconds once the Rig is there.
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await page.addInitScript(() => {
    const told: string[] = ((window as unknown as { told: string[] }).told = []);
    new MutationObserver((changes) => { for (const { target } of changes) if ((target as Element).matches?.(".rig-status")) told.push(target.textContent!); })
      .observe(document, { subtree: true, childList: true });
  });
  await page.goto(LEVEL);
  await expect.poll(async () => {
    await page.clock.runFor(5);
    return page.locator("the-rig").getAttribute("data-ready");
  }, { timeout: 60_000, intervals: [100] }).not.toBeNull();
  await page.clock.runFor(5000);
  expect((await page.evaluate(() => (window as unknown as { told: string[] }).told)).filter(Boolean)).toEqual([]);
});

for (const { reduced, timing } of [
  { reduced: false, timing: [600, "cubic-bezier(0.65, 0, 0.35, 1)"] },
  { reduced: true, timing: [120, "cubic-bezier(0.2, 0, 0, 1)"] },
])
  test(`the picture fades over the live Rig where it stands, with the names on it${reduced ? ", and quickly for reduced motion" : ""}`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await fade.watch(page);
    const live = await hold(page, LIVE);
    await page.goto(LEVEL);
    await expect.poll(live.asked).toBe(1);
    const before = await picture(page).boundingBox();
    live.release();
    await ready(page);
    await settledOn(page, "cabins");
    expect(await fade.now(page)).toEqual({ count: 1, timing, target: "IMG" });
    // Whole over the Rig, and in the place it was painted in. That the Rig has its
    // parts there too is held for each view in live-stage.spec.ts.
    await expect(picture(page)).toBeVisible();
    expect(await picture(page).boundingBox()).toEqual(before);
    await expect(page.locator(".callouts .callout:visible")).toHaveCount(6);
    // The picture is over the canvas and takes no press from it.
    expect(await page.evaluate(() => { const { x, y, width, height } = document.querySelector("canvas")!.getBoundingClientRect(); return document.elementFromPoint(x + width / 2, y + height * 0.9)!.tagName; })).toBe("CANVAS");
    await fade.finish(page);
    await expect(picture(page)).toBeHidden();
    await expect(page.locator(".callouts .callout:visible")).toHaveCount(6);
  });

test("nothing on the Rig moves until the picture has gone: a wire's pulse waits", async ({ page }) => {
  await fade.watch(page);
  await page.goto(WIRE);
  await ready(page);
  await settledOn(page, "wire-events");
  const pictures = () => rig(page, (rig) => new Promise<number>((done) => {
    let drawn = 0;
    const heard = new AbortController();
    rig.on("picture", () => { drawn++; }, heard.signal);
    setTimeout(() => { heard.abort(); done(drawn); }, 1500);
  }));
  await pictures();
  expect(await pictures()).toBe(0);
  await fade.finish(page);
  await expect.poll(pictures, { timeout: 60_000 }).toBeGreaterThan(0);
});

test("an address with a step: the Rig comes up at the step in the picture, and then shows its own", async ({ page }) => {
  await fade.watch(page);
  await page.goto(`${CONTAINER}#step-6`);
  await ready(page);
  await expect.poll(() => fade.now(page)).toMatchObject({ count: 1 });
  await page.waitForTimeout(500);
  const at = () => rig(page, ({ stage }) => ({ view: stage.view, step: stage.container.step, mode: stage.container.mode }));
  expect(await at()).toEqual({ view: "container-step-12", step: 12, mode: "held" });
  expect(await picture(page).evaluate((img: HTMLImageElement) => img.currentSrc)).toContain("container-step-12.");
  await fade.finish(page);
  await expect.poll(at).toEqual({ view: "container-step-6", step: 6, mode: "held" });
  await settledOn(page, "container-step-6");
  await expect(page).toHaveURL(/#step-6$/);
  await expect(page.locator("#step-6")).toHaveAttribute("aria-current", "step");
});

test("a visitor who acts while the picture fades has it at once, and the fade goes on", async ({ page }) => {
  await fade.watch(page);
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rig(page, ({ stage }) => stage.angle), { timeout: 60_000 }).not.toBe(0);
  await expect(picture(page)).toBeVisible();
  await page.locator("#callout-cabin").click();
  await shown(page, "/parts/cabin/");
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(picture(page)).toBeVisible();
  await fade.finish(page);
  await expect(picture(page)).toBeHidden();
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
});

const inTheWords: Record<string, { go(page: Page): Promise<unknown>; leave(page: Page): Promise<unknown> }> = {
  "has scrolled down": {
    go: (page) => page.evaluate(() => scrollTo(0, 300)),
    leave: (page) => page.evaluate(() => scrollTo(0, 0)),
  },
  "has chosen words": {
    go: (page) => page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector(".words .sentence")!)),
    leave: (page) => page.evaluate(() => getSelection()!.removeAllRanges()),
  },
  "is on a link": {
    go: (page) => page.locator("#level-cabins-n-up").evaluate((link: HTMLElement) => link.focus({ preventScroll: true })),
    leave: (page) => page.evaluate(() => (document.activeElement as HTMLElement).blur()),
  },
};
for (const [does, { go, leave }] of Object.entries(inTheWords))
  test(`a visitor who ${does} under a stop's picture is not interrupted: the Rig waits until they are back`, async ({ page }) => {
    const live = await hold(page, LIVE);
    await page.goto(LEVEL);
    await expect.poll(live.asked).toBe(1);
    await go(page);
    await expect(status(page)).toHaveText(DRAWING);
    const words = await page.locator("article[data-words]").elementHandle();
    live.release();
    // The line goes as the Rig is there, and nothing else is seen of it.
    await expect(status(page)).toHaveText("", { timeout: 60_000 });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => [scrollY, String(getSelection()).length > 0, document.activeElement!.id])).toEqual(
      [does === "has scrolled down" ? 300 : 0, does === "has chosen words", does === "is on a link" ? "level-cabins-n-up" : ""]);
    await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
    await expect(page.locator(".stage")).toBeHidden();
    await expect(picture(page)).toBeVisible();
    await leave(page);
    await ready(page);
    await settledOn(page, "cabins");
    expect(await words!.evaluate((el) => el.isConnected)).toBe(true);
    // The cabins' own place on the climb.
    expect(await page.evaluate(() => scrollY / innerHeight)).toBe(2);
  });

test("the keyboard on a control over the picture holds nothing back, and stays there", async ({ page }) => {
  const live = await hold(page, LIVE);
  await page.goto(LEVEL);
  await expect.poll(live.asked).toBe(1);
  await page.locator(".open-plate").focus();
  live.release();
  await ready(page);
  await settledOn(page, "cabins");
  await expect(page.locator(".open-plate")).toBeFocused();
});

test("the live Rig comes late, and then what folds a stop's words: what a visitor has selected is theirs through both", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const live = await hold(page, LIVE), furniture = await hold(page, /\/_astro\/furniture\.[^/]+\.js$/);
  const selected = () => page.evaluate(() => String(getSelection()));
  const select = () => page.evaluate(() => {
    getSelection()!.selectAllChildren(document.querySelector("article .sentence")!);
    return String(getSelection());
  });
  await page.goto(LEVEL);
  await expect.poll(live.asked).toBe(1);
  await page.evaluate(() => scrollTo(0, 400));
  const sentence = await select();
  expect(sentence.length).toBeGreaterThan(50);
  live.release();
  await expect(page.locator("the-rig[data-drawn]")).toBeAttached({ timeout: 90_000 });
  await page.waitForTimeout(500);
  expect([await selected(), await page.evaluate(() => scrollY)]).toEqual([sentence, 400]);
  // Back at the top with the words still chosen, it goes on waiting.
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(500);
  await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
  expect(await selected()).toBe(sentence);
  await page.evaluate(() => getSelection()!.removeAllRanges());
  await expect(page.locator("the-rig[data-ready]")).toBeAttached({ timeout: 90_000 });
  await settledOn(page, "cabins");
  // There is a stage now. The words are still under it until the other file comes.
  await expect.poll(furniture.asked).toBe(1);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 500);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  expect(await select()).toBe(sentence);
  furniture.release();
  await page.waitForTimeout(500);
  expect(await selected()).toBe(sentence);
  await page.mouse.wheel(0, -3000);
  await expect(page.locator("body[data-round]")).toBeAttached();
  expect(await selected()).toBe(sentence);
  await expect(page.locator(".stop-plate")).toBeVisible();
});

test("a part's words are in its plate, and nothing there holds the Rig back", async ({ page }) => {
  const live = await hold(page, LIVE);
  await page.goto("/parts/cabin/");
  await expect.poll(live.asked).toBe(1);
  await page.evaluate(() => scrollTo(0, 300));
  live.release();
  await ready(page);
});

test("a stop's page loaded again under a reader goes back to where they were, and the Rig still waits for them", async ({ page }) => {
  const live = await hold(page, LIVE), at = () => page.evaluate(() => scrollY);
  await page.goto(LEVEL);
  await expect.poll(live.asked).toBe(1);
  await page.evaluate(() => scrollTo(0, 420));
  await page.reload();
  await expect.poll(live.asked).toBe(2);
  expect(await at()).toBe(420);
  live.release();
  await page.waitForTimeout(500);
  expect(await at()).toBe(420);
  await expect(page.locator("the-rig")).not.toHaveAttribute("data-ready");
  await page.evaluate(() => scrollTo(0, 0));
  await ready(page);
  await settledOn(page, "cabins");
  // The cabins' own place on the climb.
  expect(await at()).toBe(2 * page.viewportSize()!.height);
});

test("a page loaded again goes back to its place before the Rig's script has come, and stays where it is then moved to", async ({ page }) => {
  // A phone's page is scrolled with the Rig there. The browser then leaves the
  // place to the Rig's script, which can be long in coming.
  await page.setViewportSize({ width: 390, height: 844 });
  const at = () => page.evaluate(() => Math.round(scrollY));
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  await page.evaluate(() => scrollTo(0, 420));
  await expect.poll(() => page.evaluate(() => history.state.scrollY)).toBe(420);
  const element = await hold(page, ELEMENT);
  await page.reload();
  await expect.poll(at).toBe(420);
  await page.evaluate(() => scrollTo(0, 250));
  // Loaded once more while it waits: the browser has kept the newer place.
  await page.reload();
  await expect.poll(at).toBe(250);
  await page.evaluate(() => scrollTo(0, 300));
  element.release();
  await ready(page);
  await settledOn(page, "cabins");
  expect(await at()).toBe(300);
});

test("a lost context: the same place from pictures, told once, and put away by going on", async ({ page }) => {
  await open(page, LEVEL);
  await rig(page, (rig) => void rig.navigator.go("/parts/xolotl/"));
  await expect.poll(() => rig(page, ({ stage }) => (stage.flying ? stage.view : null)), { timeout: 60_000 }).toBe("part-xolotl");
  await loseContext(page);
  await expect.poll(async () => (await stage(page))?.kind).toBe("frames");
  // The flight ends where it was going.
  await settledOn(page, "part-xolotl");
  await expect(page.locator(".panel [data-address='/parts/xolotl/']")).toBeVisible();
  await expect(status(page)).toHaveText(FROM_PICTURES);
  await page.locator("#rig-close").click();
  await settledOn(page, "cabins");
  await expect(status(page)).toHaveText("");
  // Nor does a window that changes shape bring the line or the live Rig back.
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: 600, height });
  await expect.poll(async () => (await stage(page))?.set).toBe("phone");
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await stage(page))?.set).toBe("desk");
  expect((await stage(page))!.kind).toBe("frames");
  await expect(status(page)).toHaveText("");
});

test("a window made narrow and wide again: the live Rig comes up through the picture of the place that is shown, from the script it has", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: 600, height });
  await expect.poll(async () => (await stage(page))?.set).toBe("phone");
  await expect(page.locator(".stage canvas")).toHaveCount(0);
  const scripts: string[] = [];
  page.on("request", (request) => { if (/\.js$/.test(request.url())) scripts.push(request.url()); });
  await page.evaluate(catchFade);
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await stage(page))?.kind, { timeout: 60_000 }).toBe("live");
  await expect.poll(() => fade.now(page)).toMatchObject({ count: 1, target: "IMG" });
  expect(await picture(page).evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(`/frames/${await shotOf(page, "/parts/cabin/")}.desk.`);
  await fade.finish(page);
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(page).toHaveURL(/\/parts\/cabin\/$/);
  expect(scripts).toEqual([]);
});

for (const [what, file] of [["the page's own script", PAGE], ["the Rig's own script", ELEMENT], ["its data file", DATA]] as const)
  test(`${what} cannot be fetched: the page stays as it was painted, and says so`, async ({ page }) => {
    let asked = 0;
    await page.route(file, (route) => { asked++; return route.abort(); });
    await page.goto(LEVEL);
    const place = await picture(page).boundingBox();
    await expect(status(page)).toHaveText(CANNOT_DRAW);
    await expect(page.locator("html")).toHaveClass(/rig-failed/);
    // Also once the time has come to say that the Rig is on its way.
    await page.waitForTimeout(1500);
    await expect(status(page)).toHaveText(CANNOT_DRAW);
    expect(await picture(page).boundingBox()).toEqual(place);
    await expect(page.locator("article[data-words]")).toBeVisible();
    await page.locator("#level-cabins-n-up").click();
    await expect(page.locator("article[data-words]")).toHaveAttribute("data-address", "/levels/workbench/");
    expect(asked).toBeLessThanOrEqual(2);
    // Nothing beside the container's steps shows them, so each has its picture.
    await page.goto(CONTAINER);
    await expect(status(page)).toHaveText(CANNOT_DRAW);
    await expect(page.locator(".still-small:visible")).toHaveCount(12);
  });

test("a page whose picture cannot be fetched: the live Rig comes up from the sky's plain colour", async ({ page }) => {
  await fade.watch(page);
  await page.route(pictureOf("cabins", "desk"), (route) => route.abort());
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  expect(await fade.now(page)).toMatchObject({ count: 1, target: "DIV" });
  const sky = page.locator(".stage > div");
  await expect(sky).toHaveCSS("background-color", "rgb(36, 69, 107)");
  await fade.finish(page);
  await expect(sky).toHaveCount(0);
  await expect(picture(page)).toBeHidden();
});

test("a visitor who has asked for less data is given pictures, and never the live Rig's script", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "desk", created: 1 });
  await expect(status(page)).toHaveText(FROM_PICTURES);
  await page.waitForTimeout(2500);
  expect(asked.filter((path) => LIVE.test(path))).toEqual([]);
  expect(asked.filter((path) => /\.webp$/.test(path)).map((path) => path.split(/[/.]/)[2]), "nothing is fetched ahead").toEqual(["cabins"]);
  await page.locator("#callout-cabin").click();
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(status(page)).toHaveText("");
});
