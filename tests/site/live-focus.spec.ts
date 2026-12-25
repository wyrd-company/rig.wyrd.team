// The keyboard's focus while the page changes under a visitor who has not moved,
// by the rule and the table of content-and-pages.yml, `navigation`, "Focus
// through a change". The first test walks one visitor through every change. The
// rest are changes that come on top of one another, in an order the test makes.
import { expect, type Page } from "@playwright/test";
import { focused, pictureOf, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { hold, LIVE, loseContext, open, rig } from "./live.ts";

const LEVEL = "/levels/cabins/", CABIN = "/parts/cabin/", CONTAINER = "/parts/new-cabin/", WIRE = "/wires/events/";
const PLAY = "part-new-cabin-play";
const heading = (page: Page) => page.locator("article[data-words] h1").evaluate((el) => el.id);
/** What the entry in the history says the focus is on. */
const held = (page: Page) => page.evaluate(() => history.state.focus as string | null);
const arrived = async (page: Page) => settledOn(page, await shotOf(page, await page.evaluate(() => location.pathname + location.hash)));
const chosen = (page: Page, address: string) => rig(page, ({ navigator }, address) => void navigator.go(address), address);
/** Waits for a stage after the one that was `created` last, and until the visitor is there. */
async function restaged(page: Page, created: number, kind: "live" | "frames") {
  await expect.poll(async () => { const now = await stage(page); return now && [now.kind, now.created > created]; }, { timeout: 90_000 }).toEqual([kind, true]);
  await arrived(page);
}

/** A control that only the live stage has, as a view of its own would add it. */
const addReset = (page: Page) => rig(page, (rig) => {
  const reset = document.createElement("button");
  reset.id = "reset";
  reset.textContent = rig.data.controls.reset_view;
  rig.foot.append(reset);
  rig.on("stage", () => rig.reveal(reset, rig.stage?.kind === "live"));
});

// Where the focus ends after each change that the control does not come through.
const WALKS: { on: string; at: string; control: string; phone?: "heading"; low?: "heading"; frames?: "heading"; reduced?: "heading"; made?: typeof addReset }[] = [
  { on: "the control that plays", at: CONTAINER, control: PLAY, low: "heading", reduced: "heading" },
  { on: "a name that has a tag on a phone", at: LEVEL, control: "callout-cabin", low: "heading" },
  { on: "a name that is behind More on a phone", at: LEVEL, control: "callout-identity-keys", phone: "heading", low: "heading" },
  { on: "a wire's marker", at: WIRE, control: "marker-step-3", low: "heading" },
  { on: "a link in the words", at: LEVEL, control: "level-cabins-n-up" },
  { on: "a control only the live stage has", at: LEVEL, control: "reset", phone: "heading", low: "heading", frames: "heading", made: addReset },
];
for (const { on, at, control, phone, low, frames, reduced, made } of WALKS) {
  test(`through every change of the page, with the focus on ${on}`, async ({ page }) => {
    test.setTimeout(400_000);
    const { width, height } = page.viewportSize()!;
    await open(page, CABIN);
    await chosen(page, at);
    await shown(page, at);
    await arrived(page);
    await made?.(page);
    const words = await heading(page);
    await page.locator(`#${control}`).focus();
    /** Makes a change, and looks where the focus ends and what the entry holds. */
    async function through(what: string, change: () => Promise<unknown>, end?: "heading") {
      await change();
      await expect.soft.poll(() => focused(page), { message: what, timeout: 15_000 }).toBe(end ? words : control);
      expect.soft(await held(page), `${what}: the entry`).toBe(control);
    }
    const created = async () => (await stage(page))!.created;
    const size = (width: number, height: number, kind: "live" | "frames") => async () => {
      const before = await created();
      await page.setViewportSize({ width, height });
      await restaged(page, before, kind);
    };
    await through("to a phone's width", size(600, height, "frames"), phone);
    await through("and back", size(width, height, "live"));
    let before = 0;
    await through("the window made low, for the page to read", async () => {
      before = await created();
      await page.setViewportSize({ width, height: 400 });
      await expect.poll(() => stage(page)).toBe(null);
    }, low);
    await through("and high again", async () => {
      await page.setViewportSize({ width, height });
      await restaged(page, before, "live");
    });
    const motion = async (reducedMotion: "reduce" | "no-preference") => {
      await page.emulateMedia({ reducedMotion });
      await expect.poll(() => rig(page, ({ state }) => state.reducedMotion)).toBe(reducedMotion === "reduce");
    };
    await through("reduced motion asked for", () => motion("reduce"), reduced);
    await through("and taken back", () => motion("no-preference"));
    // Such a view would add its control again. This one is the test's.
    if (!made) {
      await through("the page loaded again", async () => {
        await page.reload();
        await ready(page);
        await arrived(page);
      });
      await through("another place, and Back", async () => {
        await chosen(page, CABIN);
        await shown(page, CABIN);
        await page.goBack();
        await shown(page, at);
        await arrived(page);
      });
      await through("Back to the place before, and Forward", async () => {
        await page.goBack();
        await shown(page, CABIN);
        await page.goForward();
        await shown(page, at);
        await arrived(page);
      });
    }
    await through("the context lost", async () => {
      const before = await created();
      await loseContext(page);
      await restaged(page, before, "frames");
    }, frames);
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
  const picture = await hold(page, pictureOf("container-step-12", "desk"));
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

test("a press on the picture leaves a control that is there without the focus, whatever is laid out after it", async ({ page }) => {
  await open(page, CONTAINER);
  const play = page.locator(`#${PLAY}`);
  await play.focus();
  await page.locator(".stage canvas").first().click({ position: { x: 40, y: 40 }, force: true });
  await expect(play).not.toBeFocused();
  await rig(page, (rig) => { rig.layout(); rig.host.resize(); });
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(500);
  // Or the space bar, which scrolls the page there, would press it.
  await expect(play).not.toBeFocused();
});

test("a visitor who moves on while the page is loaded again stays there", async ({ page }) => {
  await open(page, CONTAINER);
  await page.locator(`#${PLAY}`).focus();
  const live = await hold(page, LIVE);
  await page.reload();
  await expect.poll(live.asked).toBe(1);
  await page.locator("#part-new-cabin-s-3").focus();
  live.release();
  await ready(page);
  await arrived(page);
  await expect(page.locator("#part-new-cabin-s-3")).toBeFocused();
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
