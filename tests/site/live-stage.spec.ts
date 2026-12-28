// The live stage in the site's pages, where it is not as the frames stage is:
// the turn, the page's keys and fingers, names that stand while something is
// at work, the container's own sequence, and how a view's module joins. What
// both stages do is in the specs that run over both.
import { expect, type Page } from "@playwright/test";
import { fit, fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { openWords, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { hold, LIVE, loseContext, open, rig } from "./live.ts";

const LEGS = "/levels/legs-and-keel/", LEVEL = "/levels/cabins/", CONTAINER = "/parts/new-cabin/";
const CANNOT_DRAW = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";
const FROM_PICTURES = "The Rig is now shown from pictures; every level, wire and plate still works.";
const STEP = Math.PI / 36;

const yaws = (page: Page) => rig(page, ({ state, stage }) => ({ state: state.yaw, stage: stage.yaw, seen: stage.angle }));
/** The container, as the control, the list, the address, the state and the
 * picture each have it. */
const container = (page: Page) => rig(page, ({ stage: { container, view, flying }, state: { place } }) => ({
  control: document.querySelector("[data-play-steps]")!.textContent,
  listed: document.querySelector("li[aria-current=step]")?.id ?? null,
  address: location.hash,
  state: "step" in place ? place.step : undefined,
  mode: container.mode, step: container.step, view, flying,
}));
const heldAt = (step: number, named = true) => ({
  control: "Play the steps", listed: named ? `step-${step}` : null, address: named ? `#step-${step}` : "", state: named ? step : null,
  mode: "held", step, view: `container-step-${step}`, flying: false,
});
/** Asks for a picture and waits until it is drawn. */
const nextPicture = (page: Page) => rig(page, (rig) => new Promise<void>((done) => {
  const heard = new AbortController();
  rig.on("picture", () => { heard.abort(); done(); }, heard.signal);
  rig.draw();
}));
/** Counts the fonts the page makes, in `faces`. */
function countFaces() {
  const faces: string[] = ((window as unknown as { faces: string[] }).faces = []);
  (window as { FontFace: unknown }).FontFace = class extends FontFace {
    constructor(family: string, ...rest: [string, FontFaceDescriptors?]) { super(family, ...rest); faces.push(family); }
  };
}
/** The steps the state names from here on, in order. */
const steps = {
  watch: (page: Page) => rig(page, (rig) => {
    const seen: unknown[] = ((window as unknown as { steps: unknown[] }).steps = []);
    rig.on("change", () => seen.push("step" in rig.state.place ? rig.state.place.step : null));
  }),
  seen: (page: Page) => page.evaluate(() => (window as unknown as { steps: number[] }).steps),
};
const tags = (page: Page) => page.locator(".callouts > a, .callouts > .marker").evaluateAll((all) =>
  Object.fromEntries(all.map((el) => { const { x, y } = el.getBoundingClientRect(); return [el.id, [Math.round(x), Math.round(y)]]; })));

test("the scene is given the parts list, in the list's own order", async ({ page }) => {
  // A rule places a part by its turn among those beside it, so another order
  // is another Rig than the one the pictures are of.
  await page.route(/\/_astro\//, (route) => route.abort());
  await page.goto("/");
  const { parts } = await (await page.request.get((await page.locator("the-rig").getAttribute("data-rig"))!)).json();
  const list = readSceneParts();
  expect(Object.keys(parts)).toEqual(Object.keys(list));
  for (const [slug, { name, kind, level, on, also_on, on_unknown }] of Object.entries(list))
    expect(parts[slug]).toEqual(JSON.parse(JSON.stringify({ name, kind, level, on: on ?? null, also_on, on_unknown })));
});

test("each of the desk's views is live, with its names where the page's own picture has them", async ({ page, context }) => {
  // A cut to each is a picture or two, and a flight is many.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, LEVEL);
  const { shots, frames, places, parts } = await rig(page, ({ data }) => ({ shots: data.shots!, frames: data.frames!, places: data.places, parts: data.parts }));
  const one = new Map(Object.entries(shots).filter(([address]) => !address.includes("#")).map(([address, { desk }]) => [desk[0], address]));
  expect(one.size).toBeGreaterThan(25);
  // The same pages before their Rig, in a window of the same size: the browser has laid
  // each one's own picture out from its style, and nothing here asks the live stage.
  const before = await context.newPage();
  await before.setViewportSize(page.viewportSize()!);
  await hold(before, /\/_astro\/the-rig\.[^/]+\.js$/);
  for (const [shot, address] of one) {
    await rig(page, ({ navigator }, address) => void navigator.go(address), address);
    await shown(page, address);
    await settledOn(page, shot);
    const record: FrameRecord = await (await page.request.get(frames.base + frames.files.desk[shot][1])).json();
    const callouts = Object.values(places).find((place) => place.address === address)?.callouts.map(({ part }) => part) ?? [];
    const marks = shots[address].desk[1], names = [...callouts, ...marks];
    const { box, fixes, standing } = await rig(page, ({ host, stage }, names) => ({
      box: host.box(),
      fixes: names.map((name) => stage.where(name)),
      standing: [...document.querySelectorAll<HTMLElement>('.callouts > [id^="callout-"], .callouts > .marker, .callouts > [id^="name-"][aria-current]:not([hidden])')].map((el) => el.dataset.mark ?? el.id.replace(/^(callout|name)-/, "")),
    }), names);
    await before.goto(address, { waitUntil: "domcontentloaded" });
    // The legend stays as the last stop had it, and a picture can keep clear of it.
    const stop = await page.evaluate(() => document.body.dataset.stop);
    const still = await before.evaluate((stop) => {
      if (stop) document.body.dataset.stop = stop;
      const [own, frame] = ["[data-frame] > .still", "[data-frame]"].map((at) => document.querySelector(at)!.getBoundingClientRect());
      return { x: own.left - frame.left, y: own.top - frame.top, w: own.width, h: own.height };
    }, stop);
    // The edges are those of what is clear.
    const placed = { ...fit(record, box), ...still };
    const want = names.map((name) => fixFrom(record.parts[name], placed));
    for (const [i, name] of names.entries()) {
      // The build holds each to be seen, or outside the picture. How many pixels
      // of a thin part a window of this size has is not what is asked here.
      expect(want[i].seen, `${address}: ${name}`).not.toBe("covered");
      expect.soft(fixes[i]?.seen === "off", `${address}: ${name}`).toBe(want[i].seen === "off");
      // Of a pod that stands on several legs, another can be the one outside.
      if (want[i].seen === "off" && parts[name]?.also_on) continue;
      expect.soft(Math.hypot(fixes[i]!.x - want[i].x, fixes[i]!.y - want[i].y), `${address}: ${name}`).toBeLessThan(2);
    }
    expect.soft(standing.sort(), address).toEqual([
      ...callouts.filter((_, i) => want[i].seen === "seen"),
      ...marks,
    ].sort());
  }
});

test("the front page's Rig stands where its picture does, and stays there", async ({ page }) => {
  // Without a cut: this is about what it does as the visitor arrives.
  await open(page, "/");
  await page.waitForTimeout(1500);
  const { frames, parts } = await rig(page, ({ data }) => ({ frames: data.frames!, parts: data.parts }));
  const record: FrameRecord = await (await page.request.get(frames.base + frames.files.desk.ground[1])).json();
  // One that stands in several places can be read at another of them.
  const names = Object.keys(record.parts).filter((name) => parts[name] && !parts[name].also_on);
  const { box, fixes } = await rig(page, ({ host, stage }, names) => ({ box: host.box(), fixes: names.map((name) => stage.where(name)) }), names);
  const placed = fit(record, box);
  const away = names.flatMap((name, i) => {
    const fix = fixes[i], want = fixFrom(record.parts[name], placed), pixels = fix && Math.hypot(fix.x - want.x, fix.y - want.y);
    return pixels != null && pixels < 2 ? [] : [`${name} ${pixels?.toFixed(1)}`];
  });
  expect(names.length).toBeGreaterThan(100);
  expect(away).toEqual([]);
});

test("the side arrows turn the view with its names, and Escape brings it back", async ({ page }) => {
  await open(page, LEGS);
  const authored = await tags(page);
  expect(Object.keys(authored)).toHaveLength(7);
  for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBeCloseTo(2 * STEP, 5);
  expect(await yaws(page)).toEqual({ state: 2 * STEP, stage: 2 * STEP, seen: 2 * STEP });
  const turned = await tags(page);
  expect(turned).not.toEqual(authored);
  // Each stands where the stage says its part is.
  const wrong = await rig(page, ({ stage }) => [...document.querySelectorAll<HTMLElement>(".callouts > a.callout")].filter((el) => {
    const fix = stage.where(el.id.replace("callout-", ""))!;
    return Math.abs(parseFloat(el.style.left) - fix.x) > 0.5 || Math.abs(parseFloat(el.style.top) - fix.y) > 0.5;
  }).map((el) => el.id));
  expect(wrong).toEqual([]);
  // Alt and an arrow is the browser's Back, and a field uses the arrows itself.
  const used = await page.evaluate(() => {
    const field = document.body.appendChild(document.createElement("input"));
    const press = (target: EventTarget, init: KeyboardEventInit) => !target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }));
    const taken = [press(document.body, { key: "ArrowLeft", altKey: true }), press(field, { key: "ArrowLeft" }), press(document.body, { key: "ArrowUp" })];
    field.remove();
    return taken;
  });
  expect(used).toEqual([false, false, false]);
  expect((await yaws(page)).state).toBe(2 * STEP);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBe(0);
  await expect.poll(() => tags(page)).toEqual(authored);
  await expect(page).toHaveURL(new RegExp(`${LEGS}$`));
});

test("a layout keeps the turn, and a visitor's wish for reduced motion", async ({ page }) => {
  await open(page, LEGS);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBeCloseTo(-STEP, 5);
  await rig(page, (rig) => { rig.layout(); rig.host.resize(); });
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width - 60, height });
  await page.waitForTimeout(500);
  expect(await yaws(page)).toEqual({ state: -STEP, stage: -STEP, seen: -STEP });
  expect((await stage(page))!.created).toBe(1);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => rig(page, ({ state }) => state.reducedMotion)).toBe(true);
  // The view stays turned. A cut and a layout after it leave the wish as it is.
  expect((await yaws(page)).seen).toBeCloseTo(-STEP, 5);
  await rig(page, (rig) => { rig.layout(); rig.host.resize(); });
  await rig(page, ({ navigator }) => void navigator.go("/levels/rigging/"));
  await shown(page, "/levels/rigging/");
  expect(await rig(page, ({ stage }) => stage.flying)).toBe(false);
  await settledOn(page, "mast");
  expect(await rig(page, ({ stage }) => stage.container.control)).toBe(null);
});

test("choosing the place that is shown brings a turned view back, and another leaves the turn behind", async ({ page }) => {
  await open(page, LEGS);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBeCloseTo(STEP, 5);
  await rig(page, ({ navigator }, address) => void navigator.go(address), LEGS);
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBe(0);
  await page.keyboard.press("ArrowRight");
  await rig(page, ({ navigator }, address) => void navigator.go(address), LEVEL);
  await settledOn(page, "cabins");
  expect(await yaws(page)).toEqual({ state: 0, stage: 0, seen: 0 });
});

test.describe("with a touch screen", () => {
  test.use({ hasTouch: true });
  test("a finger that sets off up scrolls the page, and one that sets off sideways turns the view, until it is lifted", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "the finger is moved through the Chrome DevTools Protocol");
    await open(page, LEGS);
    const cdp = await page.context().newCDPSession(page);
    // The browser goes on by itself for a while once a finger that scrolled is lifted, and
    // says when that is over.
    await page.evaluate(() => {
      addEventListener("scroll", () => { document.body.dataset.scrolls = ""; });
      addEventListener("scrollend", () => { delete document.body.dataset.scrolls; });
    });
    const still = () => expect(page.locator("body:not([data-scrolls])")).toBeAttached({ timeout: 30_000 });
    /** A finger on a clear spot of the picture, moved along these lengths. */
    async function swipe(...lengths: [number, number][]) {
      // From the legs' own place on the page.
      await page.evaluate(() => scrollTo(0, innerHeight));
      await settledOn(page, "legs");
      await still();
      let [x, y] = await page.evaluate(() => {
        const { left, top, width, height } = document.querySelector(".stage canvas")!.getBoundingClientRect();
        for (let v = 0.8; v > 0.3; v -= 0.05) for (let u = 0.4; u < 0.7; u += 0.05) {
          const at = [left + u * width, top + v * height] as const;
          if (document.elementFromPoint(...at)?.matches(".stage canvas")) return at as unknown as [number, number];
        }
        throw Error("no clear spot");
      });
      const send = (type: "touchStart" | "touchMove" | "touchEnd") => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
      await send("touchStart");
      for (const [dx, dy] of lengths) for (let i = 0; i < 10; i++) {
        x += dx / 10;
        y += dy / 10;
        await send("touchMove");
        await page.waitForTimeout(16);
      }
      await send("touchEnd");
      await page.waitForTimeout(300);
      await still();
      return { scrolled: await page.evaluate(() => scrollY - innerHeight), yaw: (await yaws(page)).state };
    }
    const up = await swipe([-15, -150]);
    expect(up.scrolled).toBeGreaterThan(80);
    expect(up.yaw).toBe(0);
    const sideways = await swipe([-150, 0]);
    expect(sideways.scrolled).toBe(0);
    expect(sideways.yaw).toBeGreaterThan(0.05);
    const then = await swipe([-60, 0], [-60, -120]);
    expect(then.scrolled).toBe(0);
    expect(then.yaw).toBeGreaterThan(sideways.yaw);
  });
});

test("a wire's markers stand while its pulse runs, and are not read again until something turns", async ({ page }) => {
  await open(page, LEGS);
  await rig(page, ({ stage }) => {
    const { where } = stage, count = ((window as unknown as { read: { n: number } }).read = { n: 0 });
    stage.where = (part) => { count.n++; return where(part); };
  });
  const read = () => page.evaluate(() => (window as unknown as { read: { n: number } }).read.n);
  let pictures = 0;
  await page.exposeFunction("drew", () => { pictures++; });
  await rig(page, ({ navigator }) => void navigator.go("/wires/telemetry/"));
  await settledOn(page, "wire-telemetry");
  const first = await tags(page);
  expect(Object.keys(first)).toHaveLength(3);
  await page.waitForTimeout(300);
  const before = await read();
  await rig(page, (rig) => rig.on("picture", () => (window as unknown as { drew(): void }).drew()));
  await rig(page, (rig) => rig.draw());
  await expect.poll(() => pictures).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  expect(await read()).toBe(before);
  expect(await tags(page)).toEqual(first);
  await page.keyboard.press("ArrowRight");
  await expect.poll(read).toBeGreaterThan(before);
});

test("the container's one control plays the stage's own sequence, and any press pauses it in the step it names", async ({ page }) => {
  await open(page, CONTAINER);
  const control = page.locator("[data-play-steps]"), length = await page.evaluate(() => history.length);
  const sequence = () => rig(page, ({ stage: { container }, state: { place } }) => ({ step: container.step, mode: container.mode, state: "step" in place ? place.step : null }));
  await expect(control).toHaveText("Play the steps");
  await control.click();
  await expect(control).toHaveText("Pause");
  // The list keeps up with it, and the state and the address do not change.
  await expect(page.locator("#step-2[aria-current=step]")).toHaveCount(1, { timeout: 60_000 });
  expect(await sequence()).toMatchObject({ mode: "playing", state: null });
  await expect(page).toHaveURL(new RegExp(`${CONTAINER}$`));
  await page.locator(".stage canvas").first().dispatchEvent("pointerdown", { button: 0, isPrimary: true, pointerId: 1 });
  await expect(control).toHaveText("Carry on");
  const { step, mode, state } = await sequence();
  expect(mode).toBe("paused");
  expect(state).toBe(step);
  await expect(page).toHaveURL(new RegExp(`#step-${step}$`));
  await expect(page.locator(`#step-${step}[aria-current=step]`)).toHaveCount(1);
  expect(await page.evaluate(() => history.length)).toBe(length);
  // The press that pauses it on the control does not play it again.
  await control.click();
  await expect(control).toHaveText("Pause");
  await control.click();
  await expect(control).toHaveText("Carry on");
  // A step chosen from the list is another place. It plays alone, and the sequence is over.
  await page.locator("#part-new-cabin-s-6").click();
  await expect(control).toHaveText("Play the steps", { timeout: 60_000 });
  await settledOn(page, "container-step-6");
  expect(await sequence()).toEqual({ step: 6, mode: "held", state: 6 });
});

test("Play pressed while the camera is on its way: it gets there, and the steps play", async ({ page }) => {
  await open(page, LEVEL);
  const control = page.locator("[data-play-steps]");
  await page.locator("#callout-new-cabin").click();
  await expect(control).toBeVisible();
  expect(await rig(page, ({ stage }) => {
    document.querySelector<HTMLElement>("[data-play-steps]")!.click();
    return [stage.flying, stage.container.mode];
  })).toEqual([true, "playing"]);
  await expect(control).toHaveText("Pause");
  await expect(page.locator("#step-2[aria-current=step]")).toHaveCount(1, { timeout: 90_000 });
  expect(await rig(page, ({ stage }) => [stage.flying, stage.container.mode])).toEqual([false, "playing"]);
});

test("a step chosen while the camera is on its way, after Play: that step is held when it gets there", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-new-cabin").click();
  await expect(page.locator("[data-play-steps]")).toBeVisible();
  // Both in one task, so that the camera cannot have arrived between them.
  expect(await rig(page, ({ stage }) => {
    const press = (selector: string) => {
      const target = document.querySelector<HTMLElement>(selector)!;
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      target.click();
      return stage.flying;
    };
    return [press("[data-play-steps]"), press("#part-new-cabin-s-12")];
  })).toEqual([true, true]);
  await settledOn(page, "container-step-12");
  await nextPicture(page);
  expect(await container(page)).toEqual(heldAt(12));
});

for (const [opened, named] of [[`${CONTAINER}#step-1`, true], [CONTAINER, false]] as const) {
  test(`Back while the sequence is in step 1, to the container ${named ? "at that step" : "as it opened"}: it is held there, and nothing plays on`, async ({ page }) => {
    await open(page, opened);
    await page.locator("#part-new-cabin-s-6").click();
    // A picked step plays, from within the click, and Play would pause it. What the stage
    // says of its last picture can be from before the click. Its player's mode cannot.
    await expect.poll(() => container(page), { timeout: 60_000 }).toEqual(heldAt(6));
    // The browser's own Back is no press on the page. It is pressed in the task
    // that starts the play, which begins with step 1.
    await rig(page, ({ stage }) => new Promise<void>((done, failed) => {
      document.querySelector<HTMLElement>("[data-play-steps]")!.click();
      if (stage.container.step !== 1 || stage.container.mode !== "playing") return failed(Error("it does not play step 1"));
      window.addEventListener("popstate", () => setTimeout(done), { once: true });
      history.back();
    }));
    await settledOn(page, `container-step-${named ? 1 : 12}`);
    await steps.watch(page);
    for (let i = 0; i < 3; i++) await nextPicture(page);
    expect(await container(page)).toEqual(heldAt(named ? 1 : 12, named));
    expect(await steps.seen(page)).toEqual([]);
    await expect(page).toHaveURL(new RegExp(`${opened}$`));
  });
}

test("Back to another part while the sequence plays: that part's address is not given a step", async ({ page }) => {
  await open(page, "/parts/cabin/");
  await rig(page, ({ navigator }, address) => void navigator.go(address), CONTAINER);
  await settledOn(page, "container-step-12");
  await page.reload();
  await ready(page);
  await settledOn(page, "container-step-12");
  // Its words have to be fetched again, and the play goes on until they come.
  const words = await hold(page, /\/parts\/cabin\/$/);
  await page.locator("[data-play-steps]").click();
  await page.goBack({ waitUntil: "commit" });
  await expect.poll(words.asked).toBe(1);
  await page.keyboard.press("a");
  expect(await rig(page, ({ stage }) => stage.container.mode)).toBe("paused");
  await expect(page).toHaveURL(/\/parts\/cabin\/$/);
  words.release();
  await shown(page, "/parts/cabin/");
  await expect(page).toHaveURL(/\/parts\/cabin\/$/);
});

test("a reload with the focus on Play: it has it again", async ({ page }) => {
  await open(page, CONTAINER);
  await page.locator("[data-play-steps]").focus();
  await expect.poll(() => page.evaluate(() => history.state.focus)).toBe("part-new-cabin-play");
  await page.reload();
  await ready(page);
  await expect(page.locator("[data-play-steps]")).toBeFocused();
});

test("a visitor who is in the words when the Rig comes stays there", async ({ page }) => {
  const live = await hold(page, LIVE);
  await page.goto("/parts/cabin/");
  await expect.poll(live.asked).toBe(1);
  await page.locator("#part-cabin-n-events").focus();
  live.release();
  await ready(page);
  await expect(page.locator(".panel #part-cabin-n-events")).toBeFocused();
});

test("the control needs nothing more from the network once the live Rig is there", async ({ page }) => {
  await open(page, LEVEL);
  const asked: string[] = [];
  await page.route(/\/_astro\//, (route) => { asked.push(route.request().url()); return route.abort(); });
  await page.locator("#callout-new-cabin").click();
  await expect(page.locator("[data-play-steps]")).toBeVisible();
  await expect(page.locator("[data-play-steps]")).toHaveText("Play the steps");
  expect(asked).toEqual([]);
});

test("a window widened while the pictures play: they stop in their step, only the live sequence can go on, and the focus stays with Play", async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: 600, height });
  await open(page, CONTAINER);
  const control = page.locator("[data-play-steps]");
  await control.focus();
  await page.keyboard.press("Enter");
  await settledOn(page, "container-step-1");
  await expect(control).toBeFocused();
  // The live Rig comes after the next picture would have.
  const live = await hold(page, LIVE);
  await page.setViewportSize({ width, height });
  await expect.poll(live.asked).toBe(1);
  // There is nothing to play until it is there, and the heading has the focus.
  await expect(control).toBeHidden();
  await expect(page.locator("#part-new-cabin-heading")).toBeFocused();
  await steps.watch(page);
  await page.waitForTimeout(3000);
  live.release();
  await expect.poll(async () => (await stage(page))?.kind, { timeout: 90_000 }).toBe("live");
  await settledOn(page, "container-step-1");
  await expect(control).toBeFocused();
  await page.waitForTimeout(3000);
  expect(await steps.seen(page)).toEqual([]);
  await expect(page).toHaveURL(/#step-1$/);
  await expect(control).toHaveText("Play the steps");
  await control.click();
  await expect(control).toHaveText("Pause");
  expect(await rig(page, ({ stage }) => stage.container.mode)).toBe("playing");
});

test("a context lost while the sequence plays: the step it was in is shown from its picture, and plays on from there", async ({ page }) => {
  await open(page, CONTAINER);
  const control = page.locator("[data-play-steps]");
  await control.click();
  await expect(page.locator("#step-2[aria-current=step]")).toHaveCount(1, { timeout: 60_000 });
  const step = await rig(page, ({ stage }) => {
    const { step } = stage.container;
    document.querySelector<HTMLCanvasElement>(".stage canvas")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
    return step;
  });
  await expect.poll(async () => (await stage(page))?.kind).toBe("frames");
  await expect(page.locator(".rig-status")).toHaveText(FROM_PICTURES);
  const now = Number((await page.locator("li[aria-current=step]").getAttribute("id"))!.slice(5));
  expect(now).toBeGreaterThanOrEqual(step);
  await settledOn(page, `container-step-${now}`);
  await expect(page).toHaveURL(new RegExp(`#step-${now}$`));
  await steps.watch(page);
  await expect(control).toHaveText("Carry on");
  await page.waitForTimeout(3000);
  expect(await steps.seen(page), "nothing plays by itself").toEqual([]);
  await control.click();
  await expect(control).toHaveText("Pause");
  await settledOn(page, `container-step-${now + 1}`);
  expect((await steps.seen(page))[0]).toBe(now + 1);
  await expect(page.locator(`#step-${now + 1}[aria-current=step]`)).toHaveCount(1);
});

test("a context lost with a plate open: the frames take over at the same place, with the same plate and focus", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await shown(page, "/parts/cabin/");
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await page.locator("#part-cabin-n-events").focus();
  await loseContext(page);
  await expect.poll(async () => (await stage(page))?.kind).toBe("frames");
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(page.locator(".rig-status")).toHaveText(FROM_PICTURES);
  await expect(page.locator(".stage canvas")).toHaveCount(0);
  await expect(page.locator("#part-cabin-n-events")).toBeFocused();
  // It is not tried again until the page is loaded anew.
  await page.locator("#rig-close").click();
  await settledOn(page, "cabins");
  expect(await stage(page)).toMatchObject({ kind: "frames", created: 2 });
  await page.reload();
  await ready(page);
  expect((await stage(page))!.kind).toBe("live");
});

for (const moved of [false, true]) {
  test(`a context lost with the focus on a name: ${moved ? "a visitor who moves on meanwhile stays there" : "the name has it again on its picture"}`, async ({ page }) => {
    await open(page, LEVEL);
    await page.locator("#callout-cabin").focus();
    // The page has the picture. Its record is what the names wait for.
    const picture = await hold(page, /\/frames\/cabins\.desk\..*\.json$/);
    await loseContext(page);
    await expect.poll(async () => (await stage(page))?.kind).toBe("frames");
    await expect.poll(picture.asked).toBe(1);
    // Never nowhere: the words' heading has it while there is no picture.
    await expect(page.locator("#level-cabins-heading")).toBeFocused();
    if (moved) {
      await openWords(page);
      await page.locator("#level-cabins-n-up").focus();
    }
    picture.release();
    await settledOn(page, "cabins");
    await expect(page.locator(moved ? "#level-cabins-n-up" : "#callout-cabin")).toBeFocused();
  });
}

test("a context lost with the focus on a wire's marker: the marker has it again", async ({ page }) => {
  await open(page, "/wires/events/");
  await page.locator("#marker-step-3").focus();
  await loseContext(page);
  await expect.poll(async () => (await stage(page))?.kind).toBe("frames");
  await settledOn(page, "wire-events");
  await expect(page.locator("#marker-step-3")).toBeFocused();
});

test("Back before the Rig is ready: the page of that address is loaded, with its own words", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await shown(page, "/parts/cabin/");
  const live = await hold(page, LIVE);
  await page.reload();
  await expect.poll(live.asked).toBe(1);
  expect(await page.locator("the-rig[data-ready]").count()).toBe(0);
  await page.goBack({ waitUntil: "commit" });
  const words = page.locator("article[data-words]");
  // At once, and not when the Rig has come.
  await expect(words).toHaveAttribute("data-address", LEVEL);
  await expect(page).toHaveURL(new RegExp(`${LEVEL}$`));
  live.release();
  await ready(page);
  await settledOn(page, "cabins");
  await expect(words).toHaveCount(1);
  await expect(words).toHaveAttribute("data-address", LEVEL);
  await page.goForward({ waitUntil: "commit" });
  await shown(page, "/parts/cabin/");
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
});

test("a window narrowed while the live Rig is fetched: the phone's page is ready at once, and the scene is not built", async ({ page }) => {
  const { height } = page.viewportSize()!;
  // Making the lettering's faces is the first thing that building a scene does,
  // before anything it has to wait for.
  await page.addInitScript(countFaces);
  const live = await hold(page, LIVE);
  await page.goto(LEVEL);
  await expect.poll(live.asked).toBe(1);
  await page.setViewportSize({ width: 600, height });
  await ready(page);
  await settledOn(page, "cabins");
  await expect(page.locator(".callouts .callout:visible")).toHaveCount(5);
  live.release();
  // The page's own import of the script has gone on by the time this one, of the
  // same script, has.
  const { faces, stages } = await page.evaluate(async (script) => {
    await import(script);
    await new Promise((done) => setTimeout(done));
    return { faces: (window as unknown as { faces: string[] }).faces, stages: document.querySelectorAll(".stage").length };
  }, live.address());
  expect(faces, "no scene is begun").toEqual([]);
  expect(stages).toBe(1);
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "phone", created: 1 });
});

test("a window made a phone's while what starts a desk's Rig is fetched: the live Rig is not asked for, or spoken of", async ({ page }) => {
  const start = await hold(page, /\/_astro\/desk-start\.[^/]+\.js$/), live = await hold(page, LIVE);
  await page.goto(LEVEL);
  await expect.poll(start.asked).toBe(1);
  await expect(page.locator(".rig-status")).not.toHaveText("");
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  await settledOn(page, "cabins");
  await expect(page.locator(".rig-status")).toHaveText("");
  start.release();
  await page.evaluate((script) => import(script), start.address());
  await page.waitForTimeout(1000);
  expect(live.asked()).toBe(0);
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "phone", created: 1 });
  // The desk it can become again has it.
  live.release();
  await page.setViewportSize({ width: 1024, height: 700 });
  await expect.poll(async () => (await stage(page))?.kind, { timeout: 90_000 }).toBe("live");
});

test("a file of the scene that cannot be fetched leaves the frames, and the page says so", async ({ page }) => {
  await page.route(LIVE, (route) => route.abort());
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "desk", created: 1 });
  await expect(page.locator(".rig-status")).toHaveText(CANNOT_DRAW);
  await expect(page.locator(".callouts .callout:visible")).toHaveCount(6);
});

test("a view adds its control, hears of a press and turns the view, and all of it goes with its words", async ({ page }) => {
  await open(page, LEVEL);
  // As a view's module does it, from what the Rig hands to each.
  await rig(page, (rig) => {
    const heard: unknown[] = ((window as unknown as { heard: unknown[] }).heard = []), left = new AbortController();
    const reset = document.createElement("button");
    reset.id = "reset";
    reset.textContent = rig.data.controls.reset_view;
    reset.onclick = () => rig.change({ type: "turn", yaw: 0 });
    rig.foot.append(reset);
    left.signal.addEventListener("abort", () => reset.remove());
    const { place } = rig.state;
    rig.on("change", () => { heard.push("change"); if (rig.state.place !== place) left.abort(); }, left.signal);
    rig.on("press", (part) => heard.push(part), left.signal);
  });
  const heard = () => page.evaluate(() => (window as unknown as { heard: unknown[] }).heard);
  const canvas = page.locator(".stage canvas").first(), reset = page.locator("#reset");
  // At the foot of the picture, and clear of the words that stand there.
  const [picture, button, words] = [(await canvas.boundingBox())!, (await reset.boundingBox())!, (await page.locator(".names").boundingBox())!];
  expect(button.x).toBeGreaterThan(words.x + words.width);
  expect(button.x + button.width).toBeLessThan(picture.x + picture.width);
  expect(button.y).toBeGreaterThan(picture.y + picture.height - 80);
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBeCloseTo(STEP, 5);
  await reset.click();
  await expect.poll(async () => (await yaws(page)).seen, { timeout: 60_000 }).toBe(0);
  await rig(page, ({ stage }) => stage.onpress!("cabin"));
  expect(await heard()).toContain("cabin");
  // The desk opens what is pressed.
  await shown(page, "/parts/cabin/");
  await expect(reset).toHaveCount(0);
  const last = (await heard()).length;
  await page.keyboard.press("Escape");
  await shown(page, LEVEL);
  expect(await heard()).toHaveLength(last);
});

test("a view takes a press before the rest hear of it, and says what else to mark", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/parts/wyrwood/");
  await expect(page.locator("#marker-wyrwood")).toHaveCount(1);
  const heard = await rig(page, (rig) => {
    // The view that is shown, with what a module of its own would give it.
    const { view } = rig.tour as unknown as { view: import("../../src/rig/views/view.ts").View };
    const heard: unknown[] = [], press = (part: string | null) => rig.stage.onpress!(part);
    rig.on("press", (part) => heard.push(part));
    press("wyrwood");
    view.press = (part) => part === "nats";
    press("nats");
    press(null);
    view.marks = () => ["wyrwood", "openbao-vault"];
    rig.layout();
    return heard;
  });
  expect(heard).toEqual(["wyrwood", null]);
  await expect(page.locator("#marker-wyrwood")).toHaveCount(1);
  await expect(page.locator("#marker-openbao-vault")).toHaveCount(1);
});

test("the page's words keep their own letters while the plates are engraved with the design's", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => { if (/\.woff2$/.test(request.url())) fonts.push(new URL(request.url()).pathname); });
  await page.addInitScript(countFaces);
  await open(page, LEVEL);
  expect(await page.evaluate(() => (window as unknown as { faces: string[] }).faces)).toEqual(["Syne", "Martian Mono"]);
  // The page has the design's four, two of which the plates are engraved with.
  expect([...new Set(fonts)].map((path) => path.replace(/^\/_astro\/(.*)\.[^.]+\.woff2$/, "$1")).sort())
    .toEqual(["instrument-sans-latin-500-normal", "martian-mono-latin-400-normal", "martian-mono-latin-700-normal", "syne-latin-800-normal"]);
  expect(await page.evaluate(() => document.fonts.size)).toBe(4);
});

test("a scene that cannot be built leaves the page its letters", async ({ page }) => {
  // The browser gives the first context, which asks whether it can draw, and
  // refuses the canvas its own.
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    let given = 0;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) && given++ ? null : (getContext as (...all: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof getContext;
  });
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, "cabins");
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "desk", created: 1 });
  expect(await page.evaluate(() => [document.fonts.size, document.querySelectorAll(".stage canvas").length])).toEqual([4, 0]);
});
