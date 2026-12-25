// Two things a page that scrolls and names parts needs of the live stage: to
// be told that the visitor has arrived, apart from the picture being at rest,
// and to keep its own keys and an upright finger. docs/technical-designs/the-scene.yml,
// `the-stage`, has the table the first follows.
import assert from "node:assert/strict";
import test from "node:test";
import { wholeBox } from "../../src/rig/frame-fit.ts";
import { site } from "../../src/rig/routes.ts";
import { CLOSE_VIEWS, containerShot, MANIFEST, STOPS, wireShot } from "../../src/rig/shots.ts";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { frameLoop } from "../../src/scene/live/frame-loop.js";
import { createLiveStage } from "../../src/scene/live/live-stage.js";
import { geometryForShot } from "../../src/scene/motion-paths.js";
import { readSceneParts } from "../../src/scene/parts.node.js";

const scene = await sceneDefinitions(), parts = readSceneParts();
const viewOf = (place, set) => {
  if (place.at === "climb") return STOPS[place.station];
  if (place.at === "wire") return wireShot(place.wire);
  if (place.at === "manifest") return MANIFEST;
  return place.part === "new-cabin" ? containerShot(place.step ?? 12) : CLOSE_VIEWS[set][place.part];
};
const at = address => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"));
const cabins = "/levels/cabins/", legs = "/levels/legs-and-keel/", step = n => "/parts/new-cabin/#step-" + n;

let now = 0, poses = [];
/** A live stage over a scene that draws nothing, with pictures a sixtieth of a
 * second apart. `fades` gives it a canvas that can hold its last picture. */
function live(t, { fades = false, ...options } = {}) {
  t.mock.method(performance, "now", () => now);
  poses = [];
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, width: 1280, height: 800, style: {}, setPointerCapture() {} });
  if (fades) {
    const layer = () => ({ style: {}, setAttribute() {}, remove() {}, getContext: () => ({ drawImage() {} }), animate: () => ({ cancel() {}, play() {}, pause() {} }) });
    canvas.after = () => {};
    globalThis.document = { createElement: layer, timeline: { currentTime: 0 } };
    globalThis.getComputedStyle = () => ({ opacity: "0" });
    t.after(() => { delete globalThis.document; delete globalThis.getComputedStyle; });
  }
  const stage = createLiveStage(canvas, parts, { scene, viewOf, ...options, createScene: () => ({
    resize() {}, frame() {}, async sampleIndex() {}, where: () => null, partAt: () => "xolotl", dispose() {},
    drawPose(pose, seconds, measure) { measure?.(time => Math.min(1, time)); poses.push(pose); return {}; },
  }) });
  let state = { place: at("/"), yaw: 0, walking: false, reducedMotion: false };
  const self = {
    stage, canvas,
    get state() { return state; },
    /** What the picture has come to that is drawn now. */
    draw(change = {}, ms = 0) {
      state = { ...state, ...change };
      const { arrived, settled } = stage.show(state, ms / 1000);
      return { arrived, settled };
    },
    /** The same of the next picture. */
    show(change = {}, ms = 1000 / 60) {
      now += ms;
      return self.draw(change, ms);
    },
    go: address => self.show({ place: at(address) }),
    /** Pictures until `flag` is true. Gives the seconds they took. */
    until(flag) {
      for (let shown = 1; shown < 6000; shown++) if (self.show()[flag]) return shown / 60;
      assert.fail("never " + flag);
    },
  };
  return self;
}
const both = { arrived: true, settled: true }, neither = { arrived: false, settled: false };

test("a flight has neither arrived nor settled, and at its view it has arrived before the paint is still", t => {
  const { show, go, until, stage } = live(t);
  show({ place: at(legs) });
  assert.deepEqual(show(), both);
  assert.deepEqual(go(cabins), neither);
  until("arrived");
  assert.equal(stage.flying, false);
  assert.deepEqual(show(), both);
});

test("the Rig walking and the levels parting have not arrived", t => {
  const ground = live(t);
  assert.deepEqual(ground.show(), neither);
  assert.ok(ground.until("arrived") >= 2.8, "it takes its step");
  assert.deepEqual(ground.go("/manifest/"), neither);
  ground.until("arrived");
  assert.deepEqual(ground.show(), both);
});

test("in a page the Rig stands at the ground as its picture does, when it opens there and when it is come back to", t => {
  const { show, go, until } = live(t, { inPage: true }), { stride } = geometryForShot("ground");
  const strides = [];
  assert.deepEqual(show(), both, "there is no step to wait for");
  for (let i = 0; i < 240; i++) { show(); strides.push(poses.at(-1).stride); }
  go(legs);
  until("settled");
  go("/");
  until("settled");
  for (let i = 0; i < 240; i++) { show(); strides.push(poses.at(-1).stride); }
  assert.deepEqual([...new Set(strides)], [stride]);
});

test("a view being turned, or on its way back, stays arrived", t => {
  const { show, go, until, stage } = live(t);
  go(legs);
  until("settled");
  assert.ok(stage.turnStep(1));
  assert.deepEqual(show({ yaw: stage.yaw }), { arrived: true, settled: false });
  until("settled");
  assert.deepEqual(show({ yaw: 0 }), { arrived: true, settled: false });
});

test("a wire has arrived while its pulse runs, and the open container while its agents work", t => {
  const { show, go, until } = live(t);
  go(legs);
  until("settled");
  go("/wires/ingress/");
  until("arrived");
  assert.deepEqual(show(), { arrived: true, settled: false });
  assert.ok(until("settled") > 0.5, "the pulse runs on");
  go(step(11));
  until("arrived");
  for (let i = 0; i < 600; i++) assert.deepEqual(show(), { arrived: true, settled: false });
});

test("the sequence has not arrived while it plays, and has where it is paused or ends", t => {
  const { show, go, until, stage } = live(t);
  go(step(12));
  until("settled");
  stage.container.press();
  for (let i = 0; i < 120; i++) assert.deepEqual(show(), neither);
  stage.container.pause();
  assert.deepEqual(show(), both);
  stage.container.press();
  assert.deepEqual(show(), neither);
  until("arrived");
  assert.deepEqual([stage.container.step, stage.container.mode], [12, "held"]);
});

test("a play pressed on the way to the container starts there: the flight ends, and the steps go on from the first", t => {
  for (const paused of [false, true]) {
    const { show, go, until, stage } = live(t);
    go(cabins);
    until("settled");
    go(step(12));
    for (let i = 0; i < 20; i++) show();
    stage.container.press();
    assert.equal(stage.container.mode, "playing");
    if (paused) {
      stage.container.pause();
      // As the page does, which records the step a play has stopped in.
      const place = at(step(1));
      stage.container.recorded?.(place);
      show({ place });
      assert.equal(stage.container.mode, "paused");
    }
    assert.ok(stage.flying);
    let pictures = 0;
    while (stage.flying) { assert.ok(pictures++ < 200, "the flight ends"); show(); }
    if (paused) {
      until("arrived");
      assert.deepEqual([stage.container.step, stage.container.mode, stage.view], [1, "paused", containerShot(1)]);
      stage.container.press();
    }
    for (let i = 0; i < 60 * 4; i++) show();
    assert.ok(stage.container.step >= 2 && stage.container.mode === "playing", `step ${stage.container.step}`);
    assert.equal(stage.view, containerShot(stage.container.step));
  }
});

test("a step that is chosen is held at its end, whatever the sequence was doing in it or in another", t => {
  const held = (stage, n) => assert.deepEqual([stage.container.step, stage.container.mode, stage.container.control], [n, "held", "play_steps"]);
  // The step the camera is on its way to, once a play has left it.
  for (const paused of [false, true]) {
    const { show, go, until, stage } = live(t);
    go(cabins);
    until("settled");
    go(step(12));
    for (let i = 0; i < 20; i++) show();
    stage.container.press();
    if (paused) stage.container.pause();
    go(step(12));
    assert.ok(stage.flying, "the flight goes on");
    held(stage, 12);
    until("arrived");
    assert.equal(stage.view, containerShot(12));
    held(stage, 12);
  }
  // The step it is playing, or is paused in, as with Back.
  for (const paused of [false, true]) {
    const { show, go, until, stage } = live(t);
    go(step(5));
    until("settled");
    stage.container.press();
    while (stage.container.step < 3) show();
    for (let i = 0; i < 10; i++) show();
    if (paused) stage.container.pause();
    go(step(3));
    held(stage, 3);
    for (let i = 0; i < 300; i++) show();
    held(stage, 3);
    assert.equal(poses.at(-1).container.step, 3);
  }
});

test("a cross-fade to another step has arrived when it has ended, in the time focus-change has", t => {
  const { show, go, until } = live(t, { fades: true });
  go(step(5));
  until("settled");
  assert.deepEqual(go(step(8)), neither);
  const seconds = until("arrived");
  assert.ok(Math.abs(seconds - 0.6) < 0.04, String(seconds));
  assert.deepEqual(show(), both);
  // Under reduced motion another place is there in one picture.
  assert.deepEqual(show({ place: at(cabins), reducedMotion: true }), both);
});

test("the loop says once that the visitor has arrived, and goes on drawing until the picture is at rest", async t => {
  let due = [], now = 0, came = [], drawn = 0;
  globalThis.requestAnimationFrame = callback => { due.push(callback); };
  t.after(() => { delete globalThis.requestAnimationFrame; });
  const shown = [];
  const pictures = [[false, false], [false, false], [true, false], [true, false], [true, true], [false, false], [true, true]];
  const stage = {
    show() { const [arrived, settled] = pictures[drawn++]; return { arrived, settled }; },
    take: () => true, onsettle: () => came.push(drawn),
  };
  const loop = frameLoop(stage, () => ({}), () => shown.push(loop.arrived));
  const run = () => { while (due.length) due.shift()(now += 16); };
  loop.wake();
  run();
  assert.deepEqual([drawn, came], [5, [3]]);
  assert.deepEqual(shown, [false, false, true, true, true]);
  loop.change();
  assert.equal(loop.arrived, false, "a choice sets off at once");
  run();
  assert.deepEqual([drawn, came], [7, [3, 7]]);
});

const pointer = (x, y, more) => ({ pointerId: 1, button: 0, isPrimary: true, clientX: x, clientY: y, offsetX: x, offsetY: y, ...more });

test("in a page a finger that sets off up or down turns nothing, and one that sets off sideways turns until it is lifted", t => {
  const { show, go, until, stage, canvas } = live(t, { inPage: true });
  stage.resize(wholeBox({ width: 1280, height: 800 }));
  assert.equal(canvas.style.touchAction, "pan-y pinch-zoom");
  go(legs);
  until("settled");
  const touch = { pointerType: "touch" };
  canvas.onpointerdown(pointer(600, 400, touch));
  for (const [x, y] of [[602, 390], [560, 380], [400, 380]]) canvas.onpointermove(pointer(x, y, touch));
  canvas.onpointercancel(pointer(400, 380, touch));
  assert.equal(stage.yaw, 0);
  canvas.onpointerdown(pointer(600, 400, touch));
  for (const [x, y] of [[590, 401], [560, 300]]) canvas.onpointermove(pointer(x, y, touch));
  canvas.onpointerup(pointer(560, 300, touch));
  assert.ok(Math.abs(stage.yaw - 40 / 1280 * Math.PI * 2 / 9) < 1e-9, String(stage.yaw));
  // A mouse has no page to scroll, and turns by what it moves sideways.
  show({ yaw: 0 });
  until("settled");
  canvas.onpointerdown(pointer(600, 400, { pointerType: "mouse" }));
  for (const [x, y] of [[599, 360], [580, 300]]) canvas.onpointermove(pointer(x, y, { pointerType: "mouse" }));
  assert.ok(stage.yaw > 0);
});

test("in a page the keys are the page's, and it turns the view as they did", t => {
  const key = name => Object.assign(new Event("keydown", { cancelable: true }), { key: name });
  const own = live(t, { inPage: true }), was = live(t);
  const together = (ms, change = () => ({})) => {
    now += ms;
    for (const one of [own, was]) one.draw(change(one), ms);
  };
  for (const { go, until } of [own, was]) { go(legs); until("settled"); }
  const event = key("ArrowRight");
  own.canvas.dispatchEvent(event);
  assert.deepEqual([event.defaultPrevented, own.stage.yaw], [false, 0]);
  for (let i = 0; i < 12; i++) {
    assert.ok(own.stage.turnStep(1));
    was.canvas.dispatchEvent(key("ArrowRight"));
    together(50);
    assert.equal(own.stage.yaw, was.stage.yaw, "press " + i);
    assert.equal(own.stage.angle, was.stage.angle);
  }
  // From a view on its way back it goes on from what is seen.
  together(150, ({ stage }) => ({ yaw: stage.yaw }));
  together(20, () => ({ yaw: 0 }));
  together(100);
  assert.ok(own.stage.angle > 0.2 && own.stage.yaw === 0);
  own.stage.turnStep(-1);
  was.canvas.dispatchEvent(key("ArrowLeft"));
  assert.equal(own.stage.yaw, was.stage.yaw);
  assert.ok(own.stage.yaw > 0.2);
  // There is nothing to turn in a flight, or where the levels are apart.
  own.go(cabins);
  assert.equal(own.stage.turnStep(1), false);
  own.until("settled");
  own.go("/manifest/");
  own.until("settled");
  assert.equal(own.stage.turnStep(1), false);
});
