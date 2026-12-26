// The container in the live Rig, with its steps beside it: what is picked plays,
// what a press does while it plays, what is at work at step 11, and the wires that
// meet it, as docs/features/the-workspace-opens.yml says. The control that plays,
// and who has the step, are in live-stage.spec.ts.
import { expect, type Page } from "@playwright/test";
import { focused, settledOn, shown, test } from "./helpers.ts";
import { open, rig } from "./live.ts";

const CONTAINER = "/parts/new-cabin/", CABINS = "/levels/cabins/";
const SLOW = { timeout: 120_000 };
const look = (page: Page) => rig(page, ({ stage: { container, view }, state: { place } }) => ({
  mode: container.mode, step: container.step, view, address: location.hash,
  state: "step" in place ? place.step : undefined, listed: document.querySelector(".panel li[aria-current=step]")?.id,
}));
const held = (step: number) => ({ mode: "held", step, view: `container-step-${step}`, address: `#step-${step}`, state: step, listed: `step-${step}` });
const holds = (page: Page, step: number) => expect.poll(() => look(page), SLOW).toEqual(held(step));
const pick = (page: Page, step: number) => page.locator(`#part-new-cabin-s-${step}`).click();
const control = (page: Page) => page.locator("[data-play-steps]");
/** Keeps what the container is seen to do from here on: where each picture has
 * it, and each time one picture is faded over another. */
const watch = (page: Page) => rig(page, (rig) => {
  const seen = ((window as unknown as { seen: { at: number[]; fades: number } }).seen = { at: [], fades: 0 });
  rig.on("picture", () => { seen.at.push(rig.stage.pose!.container.step); });
  const { animate } = Element.prototype;
  Element.prototype.animate = function (...args) {
    if (this.matches("canvas.fade")) seen.fades++;
    return animate.apply(this, args);
  };
});
const watched = (page: Page) => page.evaluate(() => (window as unknown as { seen: { at: number[]; fades: number } }).seen);
const names = (page: Page) => page.locator(".callouts > .wire-name").evaluateAll((all) =>
  Object.fromEntries(all.filter((el) => getComputedStyle(el).visibility === "visible").map((el) => [(el as HTMLElement).dataset.wire, (({ x, y }) => [Math.round(x), Math.round(y)])(el.getBoundingClientRect())])));
const wait = (page: Page, ms: number) => rig(page, (_, ms) => new Promise((done) => setTimeout(done, ms)), ms);

test("a step that is picked plays alone, the next goes on from it, and the first is a picture", async ({ page }) => {
  await open(page, CONTAINER);
  await watch(page);
  const length = await page.evaluate(() => history.length);
  await pick(page, 5);
  await expect(control(page)).toHaveText("Pause");
  await holds(page, 5);
  await expect(control(page)).toHaveText("Play the steps");
  let seen = await watched(page);
  expect(Math.max(...seen.at.filter((step) => step < 11))).toBe(5);
  expect(seen.at.filter((step) => step > 4 && step < 5).length, "it is seen going in").toBeGreaterThan(2);
  expect(seen.at.filter((step) => step < 4)).toEqual([]);
  expect(seen.fades).toBe(1);
  // The picture is already where the next starts.
  await pick(page, 6);
  await holds(page, 6);
  seen = await watched(page);
  expect(seen.fades).toBe(1);
  await pick(page, 1);
  await holds(page, 1);
  await wait(page, 1200);
  await holds(page, 1);
  // Back holds each at its end, and plays nothing.
  await watch(page);
  await page.goBack();
  await holds(page, 6);
  await wait(page, 1000);
  await holds(page, 6);
  await page.goBack();
  await holds(page, 5);
  expect((await watched(page)).at.filter((step) => step % 1)).toEqual([]);
  expect(await page.evaluate(() => history.length)).toBe(length + 3);
});

test("a picked step is paused and carried on, and its address is held where it is opened", async ({ page }) => {
  await open(page, `${CONTAINER}#step-8`);
  await holds(page, 8);
  await pick(page, 4);
  await expect.poll(async () => (await look(page)).mode, SLOW).toBe("playing");
  // Space pauses it where the focus is on nothing, and scrolls nothing as well.
  await page.locator("#part-new-cabin-heading").evaluate((heading: HTMLElement) => heading.focus({ preventScroll: true }));
  const scrolled = () => page.evaluate(() => [scrollY, document.querySelector(".panel")!.scrollTop]);
  const before = await scrolled();
  await page.keyboard.press("Space");
  await expect(control(page)).toHaveText("Carry on");
  await wait(page, 500);
  expect(await scrolled()).toEqual(before);
  expect(await look(page)).toMatchObject({ mode: "paused", step: 4, address: "#step-4", state: 4 });
  await control(page).click();
  await holds(page, 4);
});

test("a press on the Rig while it plays pauses it and chooses nothing, and the next one chooses", async ({ page }) => {
  await open(page, CONTAINER);
  // The crane's lifting bar stands over the container at every step.
  const spot = await rig(page, ({ stage }) => {
    const { left, top, width, height } = document.querySelector(".stage")!.getBoundingClientRect();
    for (let y = 20; y < height; y += 10) for (let x = 20; x < width; x += 10)
      if (stage.partAt(x, y) === "menagerie-crane" && document.elementFromPoint(x + left, y + top)?.matches(".stage canvas")) return { x: x + left, y: y + top };
    throw Error("the crane is not in the picture");
  });
  await control(page).click();
  await expect.poll(async () => (await look(page)).mode, SLOW).toBe("playing");
  await page.mouse.click(spot.x, spot.y);
  await expect(control(page)).toHaveText("Carry on");
  await wait(page, 300);
  expect(new URL(page.url()).pathname).toBe(CONTAINER);
  await page.mouse.click(spot.x, spot.y);
  await expect.poll(() => new URL(page.url()).pathname, SLOW).toBe("/parts/menagerie-crane/");
});

test("turned while it is paused, the view goes back to its own angle before the sequence goes on", async ({ page }) => {
  await open(page, `${CONTAINER}#step-3`);
  await pick(page, 5);
  await expect.poll(async () => (await look(page)).mode, SLOW).toBe("playing");
  await page.keyboard.press("a");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rig(page, ({ stage }) => stage.angle), SLOW).toBeGreaterThan(0.08);
  await rig(page, (rig) => {
    const seen: [number, number][] = ((window as unknown as { turns: unknown }).turns = []) as never;
    rig.on("picture", () => seen.push([rig.stage.angle, rig.stage.pose!.container.step]));
  });
  await control(page).click();
  await holds(page, 5);
  const turns = await page.evaluate(() => (window as unknown as { turns: [number, number][] }).turns);
  const from = turns[0][1];
  expect(turns.filter(([angle, step]) => angle !== 0 && step !== from)).toEqual([]);
  expect(turns.at(-1)![0]).toBe(0);
});

test("what is at work can be stood still, from the container's plate and from a part inside it", async ({ page }) => {
  for (const address of [`${CONTAINER}#step-11`, "/parts/dagu/"]) {
    await open(page, address);
    const stand = page.locator("#rig-stand");
    await expect(stand).toHaveText("Stand still");
    await expect(stand).toBeVisible();
    const screens = () => rig(page, ({ stage }) => JSON.stringify(stage.pose!.container));
    const first = await screens();
    await expect.poll(screens, SLOW).not.toBe(first);
    await stand.click();
    await expect(stand).toHaveText("Carry on");
    await wait(page, 300);
    const still = await screens();
    await wait(page, 2500);
    expect(await screens()).toBe(still);
    await stand.click();
    await expect(stand).toHaveText("Stand still");
    await expect.poll(screens, SLOW).not.toBe(still);
    expect(await focused(page)).toBe("rig-stand");
  }
  // The sequence's own control does both while it plays, or is paused.
  await open(page, `${CONTAINER}#step-10`);
  await expect(page.locator("#rig-stand")).toBeHidden();
  await pick(page, 11);
  await expect.poll(async () => (await look(page)).mode, SLOW).toBe("playing");
  await expect(page.locator("#rig-stand")).toBeHidden();
  await page.keyboard.press("a");
  await expect(control(page)).toHaveText("Carry on");
  await expect(page.locator("#rig-stand")).toBeHidden();
});

test("the six wires have their names at the open container, and none moves while the agents work", async ({ page }) => {
  await open(page, `${CONTAINER}#step-11`);
  await expect.poll(async () => Object.keys(await names(page)).sort(), SLOW).toEqual(["credentials", "events", "ingress", "model-exchanges", "skills", "telemetry"]);
  const stood = await names(page);
  // Each is watched through two changes of the agents' screens.
  const moved = await rig(page, (rig) => new Promise<string[]>((done) => {
    const layer = document.querySelector(".callouts")!, seen: string[] = [], changes = new Set<string>();
    new MutationObserver((all) => seen.push(...all.map(({ type }) => type))).observe(layer, { childList: true, subtree: true, attributes: true });
    rig.on("picture", () => { if (changes.add(String(rig.stage.pose!.container.agents)).size > 2) done(seen); });
  }));
  expect(moved).toEqual([]);
  expect(await names(page)).toEqual(stood);
  // One is a link to its wire, at the step that stands there. Back is the container.
  await page.locator(".wire-name[data-wire=model-exchanges]").click();
  await shown(page, "/wires/model-exchanges/");
  expect(new URL(page.url()).hash).toBe("#step-1");
  await expect.poll(() => rig(page, ({ stage }) => stage.wire.step), SLOW).toBe(1);
  await page.goBack();
  await holds(page, 11);
  await expect.poll(() => names(page), SLOW).toEqual(stood);
  await pick(page, 10);
  await holds(page, 10);
  expect(await names(page)).toEqual({});
});

test("the list keeps up with what plays, says each step once, and leaves the focus on the control", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 560 });
  await open(page, CONTAINER);
  await page.evaluate(() => {
    const seen = ((window as unknown as { list: unknown }).list = { said: [] as string[], out: [] as string[], page: 0 });
    const said = document.querySelector(".panel .said")!, panel = document.querySelector(".panel")!;
    new MutationObserver(() => seen.said.push(said.textContent!)).observe(said, { childList: true });
    document.querySelector("the-rig")!.addEventListener("rig:picture", () => requestAnimationFrame(() => {
      const step = panel.querySelector("li[aria-current=step]")!, box = step.getBoundingClientRect(), head = panel.querySelector("[data-play-steps]")!.getBoundingClientRect();
      const top = panel.getBoundingClientRect().top + panel.clientTop;
      if (box.top < head.bottom - 1 || box.bottom > top + panel.clientHeight + 1 || head.top < top - 1) seen.out.push(step.id);
      seen.page = Math.max(seen.page, scrollY);
    }));
  });
  await control(page).focus();
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await look(page)).step, SLOW).toBe(9);
  expect(await focused(page)).toBe("part-new-cabin-play");
  await page.keyboard.press("Space");
  await expect(control(page)).toHaveText("Carry on");
  const { said, out, page: scrolled } = await page.evaluate(() => (window as unknown as { list: { said: string[]; out: string[]; page: number } }).list);
  expect(said.slice(0, 9)).toEqual(["Closed", "Toha workspace template", "Devcontainer", "T3 Code", "Automation", "Setup", "Toolchain", "Projects", "Repos"]);
  expect(new Set(said).size).toBe(said.length);
  expect(out).toEqual([]);
  expect(scrolled).toBe(0);
});

test("closed with its side down, the camera sets off at once and the side closes on the way", async ({ page }) => {
  await open(page, `${CONTAINER}#step-11`);
  await holds(page, 11);
  await watch(page);
  await page.locator("#rig-close").click();
  await shown(page, CABINS);
  await settledOn(page, "cabins");
  const { at } = await watched(page);
  expect(at.filter((step) => step > 11 && step < 12).length).toBeGreaterThan(1);
  expect(at.at(-1)).toBe(12);
});
