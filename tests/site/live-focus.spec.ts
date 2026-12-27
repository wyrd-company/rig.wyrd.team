// The keyboard's focus while the page changes under a visitor who has not moved,
// by the rule and the table of content-and-pages.yml, `navigation`, "Focus
// through a change". The first test walks one visitor through every change. The
// rest are changes that come on top of one another, in an order the test makes.
import { expect, type Page } from "@playwright/test";
import { focused, openWords, pictureOf, ready, recordOf, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { hold, LIVE, loseContext, open, rig, uncovered } from "./live.ts";

const LEVEL = "/levels/cabins/", CABIN = "/parts/cabin/", CONTAINER = "/parts/new-cabin/", WIRE = "/wires/events/";
const PLAY = "part-new-cabin-play";
/** A place with a picture of its own, for a visitor who goes away and comes back. */
const OTHER = "/parts/xolotl/";
const heading = (page: Page) => page.locator("article[data-words] h1").evaluate((el) => el.id);
/** What the entry in the history says the focus is on. */
const held = (page: Page) => page.evaluate(() => history.state.focus as string | null);
const arrived = async (page: Page) => settledOn(page, await shotOf(page, await page.evaluate(() => location.pathname + location.hash)));
const chosen = (page: Page, address: string) => rig(page, ({ navigator }, address) => void navigator.go(address), address);
/** Waits for a stage after the one that was `created` last, and until the visitor is there. */
async function restaged(page: Page, created: number, kind: "live" | "frames") {
  await expect.poll(async () => { const now = await stage(page); return now && [now.kind, now.created > created]; }, { timeout: 90_000 }).toEqual([kind, true]);
  await arrived(page);
  await uncovered(page);
}

/** A control that only the live stage has, as a view of its own would add it. */
const addReset = (page: Page) => rig(page, (rig) => {
  const reset = document.createElement("button");
  reset.id = "reset";
  reset.textContent = rig.data.controls.reset_view;
  rig.foot.append(reset);
  rig.on("stage", () => rig.reveal(reset, rig.stage?.kind === "live"));
});

/** Writes down in the page, in order, what is given the focus, what has it as
 * each change of the page ends, each time the visitor arrives, and each time that
 * the page scrolls to what is given the focus. */
function record() {
  const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
  document.addEventListener("focusin", ({ target }) => seen.push(`focus on ${(target as Element).id}`), true);
  document.addEventListener("rig:arrive", () => seen.push("arrived"), true);
  // Once all that the same task does is done: whatever is later is late.
  const ended = () => queueMicrotask(() => seen.push(`ended on ${document.activeElement?.id}`));
  document.addEventListener("rig:stage", ended, true);
  document.addEventListener("rig:change", ended, true);
  new MutationObserver(ended).observe(document, { subtree: true, attributeFilter: ["data-ready"] });
  const { focus } = HTMLElement.prototype;
  HTMLElement.prototype.focus = function (...how) {
    const { scrollY } = window;
    focus.apply(this, how);
    if (window.scrollY !== scrollY) seen.push(`scrolled to ${this.id}`);
  };
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen.splice(0));

// What is given the focus in each change, in order: "h" is the words' heading and
// "c" the control. Where nothing is, it stays where it is.
type Walk = { on: string; at: string; control: string; made?: typeof addReset } & Record<"phone" | "desk" | "low" | "high" | "reduced" | "restored" | "lost", string>;
const NAME = { desk: "hc", low: "h", high: "c", reduced: "", restored: "hc", lost: "hc" };
const WALKS: Walk[] = [
  { on: "the control that plays", at: CONTAINER, control: PLAY, phone: "", desk: "hc", low: "h", high: "c", reduced: "h", restored: "c", lost: "" },
  { on: "a name that has a tag on a phone", at: LEVEL, control: "callout-cabin", phone: "hc", ...NAME },
  { on: "a name that is behind More on a phone", at: LEVEL, control: "callout-identity-keys", phone: "h", ...NAME, desk: "c" },
  { on: "a wire's marker", at: WIRE, control: "marker-step-3", phone: "hc", ...NAME },
  { on: "a link in the words", at: LEVEL, control: "level-cabins-n-up", phone: "", desk: "", low: "", high: "", reduced: "", restored: "c", lost: "" },
  { on: "a control only the live stage has", at: LEVEL, control: "reset", phone: "h", desk: "c", low: "h", high: "c", reduced: "", restored: "", lost: "h", made: addReset },
];
for (const { on, at, control, made, ...gives } of WALKS) {
  test(`through every change of the page, with the focus on ${on}`, async ({ page }) => {
    test.setTimeout(400_000);
    await page.addInitScript(record);
    const { width, height } = page.viewportSize()!;
    await open(page, OTHER);
    await chosen(page, at);
    await shown(page, at);
    await arrived(page);
    await made?.(page);
    const words = await heading(page), named: Record<string, string> = { h: words, c: control };
    const isName = /^(callout|marker)-/.test(control);
    if (control === "level-cabins-n-up") await openWords(page);
    await page.locator(`#${control}`).focus();
    // As far from its place as the page goes with the visitor still there, which at a stop
    // is its pause: what comes back does not scroll it.
    await page.evaluate(() => (document.body.hasAttribute("data-climbs") ? scrollBy(0, innerHeight * 0.15) : scrollTo(0, document.documentElement.scrollHeight)));
    let now = "c";
    /** Makes a change, and looks at all that was given the focus on the way, and
     * at what the entry holds. `after` was given it on another page. */
    async function through(what: string, change: () => Promise<unknown>, given: string, after: string[] = []) {
      await seen(page);
      await change();
      now = given.at(-1) ?? now;
      await expect.soft.poll(() => focused(page), { message: what, timeout: 15_000 }).toBe(named[now]);
      // A layout and two more pictures, for what would come late or once more.
      await rig(page, (rig) => new Promise<void>((done) => {
        rig.host.resize();
        rig.draw();
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 200)));
      }));
      const all = await seen(page), ends = all.filter((one) => one.startsWith("ended")), rest = all.filter((one) => !ends.includes(one));
      expect.soft(rest.filter((one) => one !== "arrived"), what).toEqual([...after, ...[...given].map((one) => named[one])].map((id) => `focus on ${id}`));
      // The change ends with the focus where it is to be. A name alone waits for the
      // visitor's arrival, and has it before anything else hears of that.
      expect.soft(ends.at(-1), what).toBe(`ended on ${isName && given.endsWith("c") ? words : named[now]}`);
      if (isName && given.endsWith("c")) expect.soft(rest.slice(rest.lastIndexOf(`focus on ${control}`)), what).toEqual([`focus on ${control}`, "arrived"]);
      expect.soft(await focused(page), what).toBe(named[now]);
      expect.soft(await held(page), `${what}: the entry`).toBe(control);
    }
    const created = async () => (await stage(page))!.created;
    const size = (width: number, height: number, kind: "live" | "frames") => async () => {
      const before = await created();
      await page.setViewportSize({ width, height });
      await restaged(page, before, kind);
    };
    await through("to a phone's width", size(600, height, "frames"), gives.phone);
    await through("and back", size(width, height, "live"), gives.desk);
    let before = 0;
    await through("the window made low, for the page to read", async () => {
      before = await created();
      await page.setViewportSize({ width, height: 400 });
      await expect.poll(() => stage(page)).toBe(null);
    }, gives.low);
    await through("and high again", async () => {
      await page.setViewportSize({ width, height });
      await restaged(page, before, "live");
    }, gives.high);
    const motion = async (reducedMotion: "reduce" | "no-preference") => {
      await page.emulateMedia({ reducedMotion });
      await expect.poll(() => rig(page, ({ state }) => state.reducedMotion)).toBe(reducedMotion === "reduce");
    };
    await through("reduced motion asked for", () => motion("reduce"), gives.reduced);
    await through("and taken back", () => motion("no-preference"), gives.reduced && "c");
    // Such a view would add its control again. This one is the test's.
    if (!made) {
      await through("the page loaded again", async () => {
        await page.reload();
        // At a stop the Rig waits for a visitor who is down in the words.
        await page.evaluate(() => scrollTo(0, 0));
        await ready(page);
        await arrived(page);
      }, gives.restored);
      await through("another place, and Back", async () => {
        await chosen(page, OTHER);
        await shown(page, OTHER);
        await page.goBack();
        await shown(page, at);
        await arrived(page);
      }, gives.restored, ["part-xolotl-heading"]);
      await through("Back to the place before, and Forward", async () => {
        await page.goBack();
        await shown(page, OTHER);
        await page.goForward();
        await shown(page, at);
        await arrived(page);
      }, gives.restored, ["part-xolotl-heading"]);
    }
    await through("the context lost", async () => {
      const before = await created();
      await loseContext(page);
      await restaged(page, before, "frames");
    }, gives.lost);
  });
}

test("a second change while the first is still coming: the entry goes on holding Play, and Forward leads to it", async ({ page }) => {
  const { width, height } = page.viewportSize()!, play = page.locator(`#${PLAY}`), words = page.locator("#part-new-cabin-heading");
  await page.setViewportSize({ width: 600, height });
  await open(page, CONTAINER);
  await page.locator("#part-new-cabin-s-6").click();
  await settledOn(page, "container-step-6");
  await play.focus();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${CONTAINER}$`));
  const live = await hold(page, LIVE);
  await page.setViewportSize({ width, height });
  await expect.poll(live.asked).toBe(1);
  await page.goForward();
  await expect(page).toHaveURL(/#step-6$/);
  // There is nothing to play until the live Rig is there.
  await expect(words).toBeFocused();
  expect.soft(await held(page)).toBe(PLAY);
  // Narrow again before it comes, and wide again.
  await page.setViewportSize({ width: 600, height });
  await expect(play).toBeFocused();
  await page.setViewportSize({ width, height });
  await expect(words).toBeFocused();
  expect.soft(await held(page)).toBe(PLAY);
  live.release();
  await expect(play).toBeFocused({ timeout: 90_000 });
  expect((await stage(page))!.kind).toBe("live");
  await settledOn(page, "container-step-6");
  await expect(play).toBeFocused();
});

test("Play has the focus again as soon as it is there, and does not wait for the picture", async ({ page }) => {
  const { width, height } = page.viewportSize()!, play = page.locator(`#${PLAY}`), words = page.locator("#part-new-cabin-heading");
  // The pictures' stage is there before its picture is. The live one is not.
  await page.route(LIVE, (route) => route.abort());
  await open(page, CONTAINER);
  await play.focus();
  // Low, there is no stage and nothing to play.
  await page.setViewportSize({ width, height: 400 });
  await expect(words).toBeFocused();
  // Nothing starts before the page's own picture is there. What the stage has to
  // wait for is the picture's record.
  const picture = await hold(page, recordOf("container-step-12", "desk"));
  await page.reload({ waitUntil: "commit" });
  await ready(page);
  await expect(words).toBeFocused();
  await page.setViewportSize({ width, height });
  await expect(play).toBeFocused();
  expect(await stage(page)).toMatchObject({ kind: "frames", settled: false });
  picture.release();
  await settledOn(page, "container-step-12");
  await expect(play).toBeFocused();
});

for (const moved of [false, true]) {
  test(`reduced motion asked for in the middle of a play, and taken back: ${moved ? "a visitor who moves on meanwhile stays there" : "Play has the focus again"}`, async ({ page }) => {
    await open(page, `${CONTAINER}#step-6`);
    const play = page.locator(`#${PLAY}`), words = page.locator("#part-new-cabin-heading");
    await play.focus();
    await page.keyboard.press("Enter");
    await expect(play).toHaveText("Pause");
    expect(await rig(page, ({ stage: { container } }) => [container.mode, container.step])).toEqual(["playing", 1]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(play).toBeHidden();
    // The step it was in is recorded, which is no choice of the visitor's.
    await expect(page).toHaveURL(/#step-1$/);
    await expect(words).toBeFocused();
    expect.soft(await held(page)).toBe(PLAY);
    if (moved) await page.locator("#part-new-cabin-s-3").focus();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(play).toBeVisible();
    await expect(moved ? page.locator("#part-new-cabin-s-3") : play).toBeFocused();
  });
}

/** The step, as the sequence, the state, the address and the list have it. */
const stepped = (page: Page) => rig(page, ({ stage: { container }, state: { place } }) => ({
  sequence: container.step, state: "step" in place ? place.step : null, address: location.hash, listed: document.querySelector("li[aria-current=step]")?.id ?? null,
}));
const allAt = (step: number) => ({ sequence: step, state: step, address: `#step-${step}`, listed: `step-${step}` });

test("reduced motion asked for after Play and before its first picture: the step is the one that plays", async ({ page }) => {
  await open(page, `${CONTAINER}#step-6`);
  // Both in one task, so that no picture can come between.
  const between = await rig(page, (rig) => {
    document.querySelector<HTMLElement>("[data-play-steps]")!.click();
    const { mode, step } = rig.stage.container, { view } = rig.stage;
    rig.change({ type: "reduced-motion", reduced: true });
    return { mode, step, view };
  });
  expect(between).toEqual({ mode: "playing", step: 1, view: "container-step-6" });
  await expect.poll(() => stepped(page)).toEqual(allAt(1));
  await settledOn(page, "container-step-1");
  expect(await stepped(page)).toEqual(allAt(1));
});

test("reduced motion asked for after a pause on the way to the container: the step is the one that was paused", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-new-cabin").click();
  await shown(page, CONTAINER);
  await expect.poll(() => rig(page, ({ stage }) => stage.flying), { timeout: 60_000 }).toBe(true);
  const flying = await rig(page, (rig) => {
    const play = document.querySelector<HTMLElement>("[data-play-steps]")!;
    play.click();
    play.click();
    const { mode, step } = rig.stage.container, { flying } = rig.stage;
    rig.change({ type: "reduced-motion", reduced: true });
    return { mode, step, flying };
  });
  expect(flying).toEqual({ mode: "paused", step: 1, flying: true });
  await settledOn(page, "container-step-1");
  expect(await stepped(page)).toEqual(allAt(1));
  await rig(page, (rig) => rig.change({ type: "reduced-motion", reduced: false }));
  await settledOn(page, "container-step-1");
  expect(await stepped(page)).toEqual(allAt(1));
});

test("a press on an empty part of the page, while a name's picture is on its way, does not keep the focus from it", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").focus();
  const picture = await hold(page, pictureOf("cabins", "desk"));
  await loseContext(page);
  await expect.poll(picture.asked).toBe(1);
  await expect(page.locator("#level-cabins-heading")).toBeFocused();
  // On the veiled picture. The page's main part takes the focus from the press.
  const { x, y, width, height } = (await page.locator("[data-frame]").boundingBox())!;
  await page.mouse.click(x + width / 2, y + height / 2);
  await expect(page.locator("#level-cabins-heading")).not.toBeFocused();
  expect.soft(await held(page)).toBe("callout-cabin");
  picture.release();
  await settledOn(page, "cabins");
  await expect(page.locator("#callout-cabin")).toBeFocused();
});

test("a press on the picture leaves a control that is there for good, whatever takes it away and brings it back", async ({ page }) => {
  await open(page, CONTAINER);
  const play = page.locator(`#${PLAY}`), main = page.locator("main"), { width, height } = page.viewportSize()!;
  await play.focus();
  // Where no part is, for one would open.
  const spot = await rig(page, ({ stage }) => {
    const { left, top, width, height } = document.querySelector(".stage")!.getBoundingClientRect();
    for (let y = height - 20; y > 0; y -= 10) for (let x = 20; x < width; x += 10)
      if (!stage.partAt(x, y) && !stage.partAt(x - 8, y) && !stage.partAt(x + 8, y) && document.elementFromPoint(x + left, y + top)?.matches(".stage canvas")) return { x: x + left, y: y + top };
    throw Error("a part is everywhere");
  });
  await page.mouse.click(spot.x, spot.y);
  await expect(main).toBeFocused();
  expect.soft(await held(page)).toBe(null);
  await rig(page, (rig) => { rig.layout(); rig.host.resize(); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(play).toBeHidden();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(play).toBeVisible();
  await expect.soft(main).toBeFocused();
  const { created } = (await stage(page))!;
  await page.setViewportSize({ width, height: 400 });
  await expect(play).toBeHidden();
  await page.setViewportSize({ width, height });
  await restaged(page, created, "live");
  await expect(play).toBeVisible();
  await expect.soft(main).toBeFocused();
  // The space bar scrolls the page there, and presses nothing.
  await page.keyboard.press("Space");
  await expect(play).toHaveText("Play the steps");
  expect(await rig(page, ({ stage }) => stage.container.mode)).toBe("held");
});

for (const { on, at, control, away, back } of [
  { on: "Play, which reduced motion has hidden", at: CONTAINER, control: PLAY,
    away: (page: Page) => page.emulateMedia({ reducedMotion: "reduce" }), back: (page: Page) => page.emulateMedia({ reducedMotion: "no-preference" }) },
  { on: "a name that is behind More", at: LEVEL, control: "callout-identity-keys",
    away: (page: Page) => page.setViewportSize({ width: 600, height: 700 }), back: (page: Page) => page.setViewportSize({ width: 1024, height: 700 }) },
]) {
  test(`a press on an empty part of the page while it is loaded again does not end the wait for ${on}`, async ({ page }) => {
    await open(page, at);
    await page.locator(`#${control}`).focus();
    const words = page.locator(`#${await heading(page)}`);
    await away(page);
    await expect(words).toBeFocused();
    expect(await held(page)).toBe(control);
    const script = await hold(page, /\/_astro\/the-rig\.[^/]+\.js$/);
    await page.reload();
    await expect.poll(script.asked).toBe(1);
    // The page is back where it was, which can be past the picture.
    await page.evaluate(() => scrollTo(0, 0));
    const { x, y } = (await page.locator("[data-frame]").boundingBox())!;
    await page.mouse.click(x + 300, y + 40);
    await expect(page.locator("main")).toBeFocused();
    script.release();
    await ready(page);
    expect.soft(await held(page)).toBe(control);
    await back(page);
    await expect(page.locator(`#${control}`)).toBeFocused({ timeout: 90_000 });
  });
}

test("a visitor who moves on while the page is loaded again stays there, and the entry holds where they are", async ({ page }) => {
  await open(page, "/levels/workbench/");
  await chosen(page, CABIN);
  await shown(page, CABIN);
  await arrived(page);
  // The page never scrolls here, for that would write the entry as well.
  // Its words are in a plate. At a stop the Rig waits for a visitor in the words.
  const events = page.locator("#part-cabin-n-events");
  const still = (link: HTMLElement) => link.focus({ preventScroll: true });
  await page.locator("#part-cabin-n-telemetry").evaluate(still);
  const live = await hold(page, LIVE);
  await page.reload();
  await expect.poll(live.asked).toBe(1);
  await events.evaluate(still);
  live.release();
  await ready(page);
  await arrived(page);
  await expect(events).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect.soft(await held(page)).toBe("part-cabin-n-events");
  await page.goBack();
  await shown(page, "/levels/workbench/");
  await page.goForward();
  await shown(page, CABIN);
  await arrived(page);
  await expect(events).toBeFocused();
});

test("Back to a page whose words are still to come: its entry keeps its own control", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await shown(page, CABIN);
  await page.reload();
  await ready(page);
  const words = await hold(page, /\/levels\/cabins\/$/);
  await page.goBack({ waitUntil: "commit" });
  await expect.poll(words.asked).toBe(1);
  // The plate's words are still there to move in.
  await page.locator("#part-cabin-n-events").focus();
  await page.goForward({ waitUntil: "commit" });
  words.release();
  await page.goBack();
  await shown(page, LEVEL);
  await arrived(page);
  await expect(page.locator("#callout-cabin")).toBeFocused();
});
