// The live stage behind the `Stage` interface of the-scene.yml, driven by the
// site's own places. What its moves look like is checkpoint.test.mjs's and
// container-page.test.mjs's, on the inspection page, and live-motion.mjs's.
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { dev } from "astro";
import { wholeBox } from "../../src/rig/frame-fit.ts";
import { LEVELS, site } from "../../src/rig/routes.ts";
import { CLOSE_VIEWS, containerShot, MANIFEST, STOPS, wireShot } from "../../src/rig/shots.ts";
import { bufferCap } from "../../src/scene/buffer-cap.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { frameLoop } from "../../src/scene/live/frame-loop.js";
import { createLiveStage } from "../../src/scene/live/live-stage.js";
import { readSceneParts } from "../../src/scene/parts.node.js";

const scene = await sceneDefinitions(), parts = readSceneParts();
const desk = wholeBox({ width: 1280, height: 800 });
const viewOf = (place, set) => {
  if (place.at === "climb") return STOPS[place.station];
  if (place.at === "wire") return wireShot(place.wire);
  if (place.at === "manifest") return MANIFEST;
  return place.part === "new-cabin" ? containerShot(place.step ?? 12) : CLOSE_VIEWS[set][place.part];
};
const at = address => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"));
const level = slug => site.addressOf({ level: slug });

/** A live stage over a scene that keeps what it is handed and draws nothing. */
function liveStage(t, options = {}) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const calls = { resize: [], boxes: [], poses: [], disposed: 0 };
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, style: {}, setPointerCapture() {} });
  const stage = createLiveStage(canvas, parts, { scene, viewOf, ...options, createScene: () => ({
    resize(...args) { calls.resize.push(args); calls.boxes.push(args[0]); }, frame(box) { calls.boxes.push(box); },
    drawPose(pose, seconds, measure) {
      measure?.(time => Math.min(1, time));
      calls.poses.push(pose);
      return { calls: 1, triangles: 1 };
    },
    async sampleIndex() {},
    where: part => part === "xolotl" ? { x: 1, y: 2, seen: "seen", edge: null } : null,
    partAt: () => "xolotl", fixAll: () => ({}), dispose() { calls.disposed++; },
  }) });
  let state = { place: at("/"), yaw: 0, walking: false, reducedMotion: false };
  return {
    stage, canvas, calls,
    get pose() { return calls.poses.at(-1); },
    get state() { return state; },
    wait(ms) { now += ms; },
    /** One picture, a sixtieth of a second on, of the state so far. */
    show(change = {}, ms = 1000 / 60) {
      state = { ...state, ...change };
      now += ms;
      return stage.show(state, ms / 1000);
    },
    /** Pictures until the stage says it has settled. Gives the seconds. */
    settle(change) {
      let shown = 1;
      for (let { settled } = this.show(change); !settled; shown++) {
        assert.ok(shown < 6000, "it settles");
        ({ settled } = this.show());
      }
      return shown / 60;
    },
  };
}

test("every buffer the live stage asks for is held to the cap in buffer-cap.js", t => {
  const { stage, calls, show } = liveStage(t, { setFor: box => box.width <= 700 ? "phone" : "desk" });
  stage.resize(desk);
  show({ place: at(level("cabins")) });
  for (const box of [{ width: 390, height: 844 }, { width: 5120, height: 2880 }]) stage.resize(wholeBox(box));
  assert.equal(calls.resize.length, 4);
  // One that is handed no cap would draw at stage.js's own.
  for (const [, cap] of calls.resize) assert.equal(cap, bufferCap);
});

test("a container step is seen in the box the host gives, and beside a page's own list", t => {
  const step = { place: at("/parts/new-cabin/#step-11") }, cabins = { place: at(level("cabins")) };
  const plate = { width: 960, height: 600, clear: { top: 0, right: 288, bottom: 24, left: 0 } };
  const live = liveStage(t);
  live.stage.resize(plate);
  live.settle(cabins);
  for (const change of [step, cabins, step, { reducedMotion: true }, cabins, step]) {
    live.show(change);
    for (let i = 0; i < 150; i++) live.show();
    live.stage.resize(plate);
  }
  assert.deepEqual(live.calls.boxes.slice(1).filter(box => box !== plate), [], "nothing takes the plate's room back");
  const listed = liveStage(t, { covers: () => 288 }), whole = wholeBox({ width: 960, height: 600 });
  listed.stage.resize(whole);
  listed.show({ ...step, reducedMotion: true });
  assert.equal(listed.calls.boxes.at(-1).clear.right, 288);
  listed.show(cabins);
  assert.deepEqual(listed.calls.boxes.at(-1), whole);
});

test("the opening place is stood at, and the next is flown to", t => {
  const live = liveStage(t), { stage } = live;
  // A wire shows the container open. It is not seen opening as the page does.
  live.show({ place: at("/wires/events/") });
  assert.equal(live.pose.camera, "wire-events");
  assert.equal(live.pose.container.step, 11);
  assert.deepEqual(live.pose.focus, { wire: "events", step: null });
  for (const [i, slug] of LEVELS.entries()) {
    assert.equal(live.show({ place: at(level(slug)) }).settled, false);
    assert.ok(stage.flying);
    assert.equal(typeof live.pose.camera, "object");
    assert.ok(live.settle() >= 0.8, slug);
    assert.equal(live.pose.camera, STOPS[i + 1]);
    assert.ok(live.show().settled, "it stays settled");
  }
  live.settle({ place: at("/parts/xolotl/") });
  assert.deepEqual([live.pose.camera, live.pose.focus], ["part-xolotl", { parts: ["xolotl"] }]);
  live.settle({ place: at("/manifest/") });
  assert.equal(live.pose.camera, "manifest");
  assert.ok(Math.abs(live.pose.apart - 1) < 1e-9);
  assert.deepEqual([stage.kind, stage.set], ["live", "desk"]);
  assert.deepEqual(stage.where("xolotl"), { x: 1, y: 2, seen: "seen", edge: null });
  assert.equal(stage.partAt(1, 2), "xolotl");
});

test("a choice sets off from what was on screen when it was made", t => {
  const live = liveStage(t), { stage } = live;
  live.settle({ place: at(level("workbench")) });
  live.settle({ place: at(level("rigging")) });
  const { state } = live, back = { ...state, place: at(level("workbench")) };
  assert.equal(stage.take(back), true);
  assert.equal(stage.view, "bench");
  // Home again before a picture is drawn is a flight all the same.
  assert.equal(stage.take({ ...state, place: at(level("rigging")) }), true);
  assert.ok(stage.flying);
  live.settle();
  assert.equal(stage.take(live.state), false, "the same state is no choice");
  assert.equal(live.pose.camera, "mast");
});

test("the state's turn is where the view comes to stand", t => {
  const live = liveStage(t), { stage, canvas } = live, turned = [];
  live.settle({ place: at(level("legs-and-keel")) });
  live.settle({ yaw: 0.3 });
  assert.equal(live.pose.yaw, 0.3);
  assert.ok(live.settle({ yaw: 0 }) >= 0.4, "the way back takes its 0.4 seconds");
  assert.equal(live.pose.yaw, 0);
  // The visitor's own hand is told to whoever keeps the state.
  stage.onturn = () => turned.push(stage.yaw);
  canvas.onpointerdown({ pointerId: 1, button: 0, isPrimary: true, clientX: 640 });
  canvas.onpointermove({ pointerId: 1, clientX: 320 });
  canvas.onpointerup({ pointerId: 1 });
  assert.deepEqual(turned, [Math.PI / 18]);
  live.settle({ yaw: stage.yaw });
  assert.equal(live.pose.yaw, Math.PI / 18);
  // A flight back to the view they turned arrives at that turn, and says so.
  live.show({ place: at(level("cabins")), yaw: 0 });
  live.show();
  live.settle({ place: at(level("legs-and-keel")) });
  assert.deepEqual(turned, [Math.PI / 18, Math.PI / 18]);
  assert.equal(live.pose.yaw, Math.PI / 18);
});

test("a press gives its part, and a drag does not", t => {
  const { stage, canvas, show } = liveStage(t), pressed = [];
  show();
  stage.onpress = part => pressed.push(part);
  for (const dx of [0, 40]) {
    canvas.onpointerdown({ pointerId: 1, button: 0, isPrimary: true, clientX: 100, offsetX: 100, offsetY: 50 });
    canvas.onpointerup({ pointerId: 1, clientX: 100 + dx, offsetX: 100 + dx, offsetY: 50 });
  }
  assert.deepEqual(pressed, ["xolotl"]);
});

test("the sequence plays on past the step the state names, until another is chosen", t => {
  const live = liveStage(t), { stage } = live, step = n => at("/parts/new-cabin/#step-" + n);
  live.settle({ place: step(1) });
  stage.container.press();
  for (let i = 0; i < 60 * 8; i++) live.show();
  assert.ok(stage.container.step > 3 && stage.container.mode === "playing");
  assert.equal(stage.view, containerShot(stage.container.step));
  live.show({ place: step(1) });
  assert.deepEqual([stage.container.step, stage.container.mode, live.pose.container.step], [1, "held", 1]);
  stage.container.pick(2);
  live.settle({ place: step(2) });
  assert.deepEqual([stage.container.step, stage.container.mode, live.pose.container.step], [2, "held", 2]);
});

test("under reduced motion one picture settles a change", t => {
  const live = liveStage(t), { stage } = live, still = { reducedMotion: true };
  for (const address of ["/", level("rigging"), "/wires/events/", "/parts/new-cabin/#step-5", "/manifest/"]) {
    assert.equal(live.show({ ...still, place: at(address) }).settled, true, address);
    assert.equal(live.pose.camera, viewOf(at(address), "desk"));
    assert.equal(live.pose.pulse ?? null, null);
  }
  live.show({ place: at("/parts/new-cabin/#step-11") });
  assert.equal(live.pose.container.still, true);
  assert.equal(stage.container.control, null);
  // One who takes the wish back has the sequence again.
  live.show({ reducedMotion: false });
  assert.equal(stage.container.control, "play_steps");
});

test("reduced motion that comes in mid-flight ends the flight, at the place chosen then or before", t => {
  for (const [change, camera] of [[{ place: at(level("rigging")) }, "mast"], [{}, "cabins"]]) {
    const live = liveStage(t);
    live.settle({ place: at(level("legs-and-keel")) });
    live.show({ place: at(level("cabins")) });
    live.show();
    assert.ok(live.stage.flying);
    assert.equal(live.show({ ...change, reducedMotion: true }).settled, true, camera);
    assert.deepEqual([live.stage.flying, live.stage.view, live.pose.camera], [false, camera, camera]);
  }
  // A turn on its way is where it was going.
  const live = liveStage(t);
  live.settle({ place: at(level("legs-and-keel")) });
  live.show({ yaw: 0.3 });
  assert.equal(live.show({ reducedMotion: true }).settled, true);
  assert.equal(live.pose.yaw, 0.3);
});

test("a loop that is stopped does nothing more, whatever it was waiting for", async t => {
  let due = [], cut;
  const globals = {
    requestAnimationFrame: callback => due.push(callback),
    cancelAnimationFrame: id => { due[id - 1] = null; },
    document: { startViewTransition: callback => { cut = callback; return { ready: Promise.resolve() }; } },
  };
  Object.assign(globalThis, globals);
  t.after(() => { for (const name of Object.keys(globals)) delete globalThis[name]; });
  /** Stops and disposes with something still to come, then lets it come. */
  async function stopped(reducedMotion, begin) {
    due = [];
    const live = liveStage(t), { stage, calls } = live;
    let state = { ...live.state, reducedMotion }, settled = 0, shown = 0;
    stage.onsettle = () => settled++;
    const loop = frameLoop(stage, () => state, () => shown++);
    const pending = begin(loop, change => { state = { ...state, ...change }; });
    loop.stop();
    stage.dispose();
    const before = [calls.poses.length, shown, settled];
    await pending;
    cut?.();
    loop.wake();
    loop.change();
    for (const callback of due) callback?.(1000);
    assert.deepEqual([calls.poses.length, shown, settled], before);
    assert.deepEqual(due.filter(Boolean), [], "no frame is asked for, and one that was is given back");
  }
  await stopped(false, loop => loop.open());
  await stopped(false, loop => loop.wake());
  await stopped(true, (loop, set) => { set({ place: at("/") }); loop.change(); set({ place: at(level("rigging")) }); loop.change(); });
  assert.ok(cut, "the change was waiting for the browser");
});

test("the loop runs until the picture is at rest, and says when it is", async t => {
  let due = [];
  globalThis.requestAnimationFrame = callback => { due.push(callback); };
  t.after(() => { delete globalThis.requestAnimationFrame; });
  const live = liveStage(t), { stage } = live;
  let state = live.state, now = 0, settled = 0, shown = 0;
  function frame() {
    const [callback, ...more] = due;
    assert.equal(more.length, 0, "one picture is asked for at a time");
    due = [];
    live.wait(20);
    callback(now += 20);
  }
  stage.onsettle = () => settled++;
  const loop = frameLoop(stage, () => state, () => shown++);
  const opening = loop.open();
  // The picture is there before the first frame, and its clock is not running.
  assert.deepEqual([shown, due.length, live.pose.stride], [1, 0, 0]);
  loop.wake();
  assert.equal(due.length, 0);
  await opening;
  await stage.ready;
  while (due.length) frame();
  assert.deepEqual([settled, live.pose.stride], [1, 1]);
  state = { ...state, place: at(level("cabins")) };
  loop.change();
  loop.change();
  frame();
  assert.equal(settled, 1);
  while (due.length) frame();
  assert.deepEqual([settled, live.pose.camera], [2, "cabins"]);
});

test("in a browser: the buffer at its cap, a part where it is drawn, and nothing left behind", async t => {
  const server = await dev({
    root: fileURLToPath(new URL("../../", import.meta.url)), server: { host: "127.0.0.1", port: 0 }, logLevel: "silent",
  });
  t.after(() => server.stop());
  const browser = await chromium.launch({
    executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("**/fixture", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><main><canvas></canvas></main>" }));
  await page.goto("http://127.0.0.1:" + server.address.port + "/fixture");
  const seen = await page.evaluate(async parts => {
    const { createScene, scene } = await import("/src/scene/index.js");
    const { createLiveStage } = await import("/src/scene/live/live-stage.js");
    const { wholeBox } = await import("/src/rig/frame-fit.ts");
    const canvas = document.querySelector("canvas");
    const stage = createLiveStage(canvas, parts, { createScene, scene, viewOf: place => place.view });
    const pixels = [[480, 300], [5120, 2880]].map(([width, height]) => {
      stage.resize(wholeBox({ width, height }));
      return canvas.width * canvas.height;
    });
    stage.resize(wholeBox({ width: 480, height: 300 }));
    const still = view => stage.show({ place: { view }, yaw: 0, walking: false, reducedMotion: true }, 0);
    const { settled, stats } = still("part-xolotl");
    const fix = stage.where("xolotl"), part = stage.partAt(fix.x, fix.y), canvases = document.querySelectorAll("canvas").length;
    // What a plate of the host's covers is off, at a step of the container too.
    stage.resize({ width: 960, height: 600, clear: { top: 0, right: 288, bottom: 0, left: 0 } });
    still("container-step-11");
    const behind = Object.entries(stage.fixAll()).filter(([, { x }]) => x > 672);
    stage.dispose();
    return { pixels, settled, calls: stats.calls, fix, part, canvases, behind: behind.length, seen: behind.filter(([, { seen }]) => seen !== "off").map(([slug]) => slug), left: document.querySelectorAll("canvas").length, deaf: canvas.onpointerdown === null };
  }, parts);
  const [small, large] = seen.pixels;
  assert.equal(small, 480 * 300);
  assert.ok(Math.abs(large / (bufferCap * 1e6) - 1) < 0.001, `${large} pixels at a cap of ${bufferCap} million`);
  assert.ok(seen.settled && seen.calls > 0);
  assert.deepEqual([seen.fix.seen, seen.part], ["seen", "xolotl"]);
  assert.ok(seen.behind > 0);
  assert.deepEqual(seen.seen, [], "none of them is given for one that can be seen");
  assert.deepEqual([seen.canvases, seen.left, seen.deaf], [2, 1, true]);
});
