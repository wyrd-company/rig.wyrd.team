// The camera on the climb goes after the page's place: docs/features/the-climb.yml.
// The live stage and the views are the real ones, and only what draws stands in, so
// each camera here is one that a picture would be drawn from.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { cameraOrbit, ease } from "../camera.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { STOPS } from "../../rig/shots.ts";
import { handing } from "./climb.js";
import { createLiveStage } from "./live-stage.js";

const ink = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 1 }) : () => {}, set: () => true });
before(() => { globalThis.document = { createElement: () => ({ getContext: () => ink }) }; });
after(() => { delete globalThis.document; });

const scene = await sceneDefinitions(), parts = readSceneParts(), FRAME = 1 / 60;
const at = station => ({ at: "climb", station });

/** A stage at a stop, `frame` for the next picture and `orbit` for where that is from. */
function live(t, stop, state = {}) {
  let now = 0, pose, pictures = 0;
  t.mock.method(performance, "now", () => now);
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, style: {} });
  const stage = createLiveStage(canvas, parts, {
    scene, inPage: true, viewOf: ({ station }) => STOPS[station],
    createScene: () => ({
      resize() {}, frame() {}, drawPose(next) { pose = next; pictures++; return {}; },
      async sampleIndex() {}, where: () => null, partAt: () => null, fixAll: () => ({}), dispose() {},
    }),
  });
  state = { place: at(stop), yaw: 0, walking: false, reducedMotion: false, ...state };
  const self = {
    stage,
    get pose() { return pose; },
    get pictures() { return pictures; },
    get orbit() { return cameraOrbit(scene.views, "desk", pose.camera, pose.yaw); },
    frame(change = {}) {
      now += 1000 * FRAME;
      return stage.show(state = { ...state, ...change }, FRAME);
    },
    /** Frames until the camera is still, and how many. */
    rest() {
      for (let frames = 1; frames < 600; frames++) if (self.frame().settled) return frames;
      throw Error("It never comes to rest");
    },
    choose(station) { state = { ...state, place: at(station), yaw: 0 }; stage.take(state); },
    /** The page passes the middle on its way to a stop. */
    passes(station) { const place = at(station); stage.climb.passes(place); state = { ...state, place }; stage.take(state); },
  };
  self.rest();
  return self;
}
const view = stop => cameraOrbit(scene.views, "desk", STOPS[stop]);
/** Two cameras apart, in metres and degrees and shares of a picture together. */
const apart = (a, b) => a.target.distanceTo(b.target) + Math.abs(a.distance - b.distance) + Math.abs(a.el - b.el) * 60
  + Math.abs(Math.atan2(Math.sin(a.az - b.az), Math.cos(a.az - b.az))) * 60 + Math.abs(a.fov - b.fov) + Math.hypot(...a.focal.map((v, i) => v - b.focal[i])) * 10;
const near = (a, b, by = 1e-4) => assert.ok(apart(a, b) < by, `${apart(a, b)} apart`);

test("inside a stop's pause the camera stands at its view, and the page moves with no new picture", t => {
  const rig = live(t, 2);
  for (const place of [2.1, 2.2, 1.95, 1.8]) {
    assert.equal(rig.stage.climb.to(place), false, String(place));
    assert.equal(rig.frame().settled, true);
    assert.equal(rig.pose.camera, "cabins");
  }
  assert.equal(rig.stage.climb.to(2.201), true);
});

test("between two pauses it is on the way that a flight takes, the same up and down", t => {
  const seen = new Map();
  for (const [from, way] of [[3, [3.25, 3.4, 3.5, 3.7, 3.79]], [4, [3.79, 3.7, 3.5, 3.4, 3.25]]]) {
    const rig = live(t, from);
    for (const place of way) {
      rig.stage.climb.to(place);
      rig.rest();
      near(rig.orbit, cameraOrbit(scene.views, "desk", { from: "bench", to: "mast", t: ease("flight", (place - 3.2) / 0.6) }));
      if (seen.has(place)) near(rig.orbit, seen.get(place));
      seen.set(place, rig.orbit);
      // Nobody has arrived, though nothing moves.
      assert.deepEqual([rig.frame().arrived, rig.frame().settled], [false, true]);
    }
  }
  assert.ok(apart(seen.get(3.25), seen.get(3.79)) > 10);
});

test("it closes two thirds of a gap in a tenth of a second, is at rest within six tenths and never goes past", t => {
  const rig = live(t, 5);
  // How far on it is from the last stop, read back from where it stands.
  const way = () => { const { orbit } = rig, end = view(6); return 1 - apart(orbit, end) / apart(view(5), end); };
  rig.stage.climb.to(5.3);
  rig.rest();
  const from = way();
  rig.stage.climb.to(5.5);
  const seen = Array.from({ length: 36 }, () => (rig.frame(), way()));
  assert.ok(seen.every((share, i) => !i || share >= seen[i - 1] - 1e-9), "it never turns back");
  assert.equal(rig.frame().settled, true);
  const end = way(), then = place => ease("flight", (place - 5.2) / 0.6);
  // The share of the way is eased, so the gap is measured where the page has it.
  const gap = seen[5], place = 5.5 - 0.2 * Math.exp(-1);
  assert.ok(from < gap && gap < end);
  near(cameraOrbit(scene.views, "desk", { from: "Frame", to: "Own", t: then(place) }), (() => {
    const again = live(t, 5);
    again.stage.climb.to(5.3);
    again.rest();
    again.stage.climb.to(5.5);
    for (let i = 0; i < 6; i++) again.frame();
    return again.orbit;
  })(), 1e-6);
});

test("the paint goes to the nearest stop with no flight, and the camera stays with the page", t => {
  const rig = live(t, 0);
  rig.stage.climb.to(0.6);
  for (let i = 0; i < 4; i++) rig.frame();
  const before = rig.orbit;
  rig.passes(1);
  assert.equal(rig.stage.flying, false);
  assert.equal(rig.stage.view, "legs");
  assert.deepEqual(rig.pose.focus, undefined);
  rig.frame();
  assert.deepEqual(rig.pose.focus, { level: "legs-and-keel" });
  assert.ok(apart(before, rig.orbit) < apart(view(0), view(1)) / 8, "no jump");
  rig.stage.climb.to(1);
  rig.rest();
  assert.equal(rig.pose.camera, "legs");
  assert.equal(rig.frame().arrived, true);
});

test("a scroll takes the camera from a flight: no jump, no stop, and there when the flight would have been", t => {
  // How long the flight takes by itself.
  const alone = live(t, 1);
  alone.choose(3);
  const whole = alone.rest();
  for (const flown of [2, Math.round(whole / 3), whole - 6]) {
    const rig = live(t, 1);
    rig.choose(3);
    for (let i = 0; i < flown; i++) rig.frame();
    const steps = [];
    let last = rig.orbit;
    rig.frame();
    steps.push(apart(last, rig.orbit));
    last = rig.orbit;
    rig.stage.climb.to(3.5);
    assert.equal(rig.stage.flying, false);
    const frame = () => {
      const { settled } = rig.frame();
      steps.push(apart(last, rig.orbit));
      last = rig.orbit;
      return settled;
    };
    // What is left of the flight, and never under 0.4 seconds.
    const end = cameraOrbit(scene.views, "desk", { from: "bench", to: "mast", t: 0.5 }), far = apart(last, end);
    for (let left = Math.max(whole - flown, 24) - 4; left > 0; left--) assert.equal(frame(), false, `${left} frames too soon, after ${flown}`);
    for (let i = 0; i < 5; i++) frame();
    // As near as it is to the page's place at any time: this page went half a stop at once.
    near(rig.orbit, end, far * 0.1);
    // From then on it follows the page as it does anywhere.
    while (!frame()) assert.ok(steps.length < 200);
    near(rig.orbit, end, 1e-3);
    // The first step after it is about as long as the last before it.
    if (flown > 2 && flown < whole - 6) assert.ok(steps[1] / steps[0] > 0.7 && steps[1] / steps[0] < 1.4, `${steps[0]} and then ${steps[1]}`);
    assert.ok(Math.max(...steps) < apart(view(1), view(4)) / 8, "no jump");
  }
});

test("the share that is handed over goes one way only, whatever the speed", () => {
  for (const speed of [0, 0.5, 1.5, 3, 40]) {
    const all = Array.from({ length: 101 }, (_, i) => handing(i / 100, speed));
    assert.equal(all[0], 0);
    assert.equal(all[100], 1);
    assert.ok(all.every((share, i) => !i || share >= all[i - 1] - 1e-12), `at ${speed}`);
  }
});

test("a turned view goes back to its own angle in 0.4 seconds, while the camera travels", t => {
  const rig = live(t, 1);
  rig.frame({ yaw: 0.4 });
  rig.rest();
  assert.equal(rig.stage.angle, 0.4);
  assert.equal(rig.stage.climb.to(1.1), false);
  assert.equal(rig.stage.angle, 0.4);
  let last = rig.orbit;
  rig.stage.climb.to(1.5);
  rig.frame({ yaw: 0 });
  assert.ok(apart(last, rig.orbit) < 3, "no jump");
  for (let i = 1; i < 22; i++) rig.frame();
  assert.ok(rig.stage.angle > 0);
  for (let i = 0; i < 3; i++) rig.frame();
  assert.equal(rig.stage.angle, 0);
  rig.rest();
  near(rig.orbit, cameraOrbit(scene.views, "desk", { from: "legs", to: "cabins", t: 0.5 }), 1e-4);
});

test("the stop that is nearest, chosen from a little way off, has its view again in 0.4 seconds", t => {
  const rig = live(t, 2);
  rig.stage.climb.to(2.4);
  rig.rest();
  rig.choose(2);
  const frames = rig.rest();
  assert.ok(Math.abs(frames - 24) <= 2, `${frames} frames`);
  assert.equal(rig.pose.camera, "cabins");
});

test("with reduced motion the camera is at a stop's view and nowhere else, and is there at once where it is asked for half way", t => {
  const rig = live(t, 2, { reducedMotion: true });
  rig.stage.climb.to(2.4);
  assert.equal(rig.frame().arrived, true);
  assert.equal(rig.pose.camera, "cabins");
  rig.stage.climb.to(2.6);
  rig.passes(3);
  assert.deepEqual([rig.frame().arrived, rig.pose.camera, rig.stage.flying], [true, "bench", false]);
  const half = live(t, 2);
  half.stage.climb.to(2.4);
  half.rest();
  assert.notEqual(half.pose.camera, "cabins");
  assert.equal(half.frame({ reducedMotion: true }).arrived, true);
  assert.equal(half.pose.camera, "cabins");
});

test("where a part is open the page's place moves nothing", t => {
  const rig = live(t, 2);
  rig.frame({ place: { at: "part", station: 6 } });
  rig.rest();
  assert.equal(rig.stage.climb.to(4), false);
  assert.equal(rig.frame().settled, true);
  assert.equal(rig.pose.camera, "Own");
});

/** That a way has no jump in it: no step is much longer than both of its neighbours. */
function smooth(steps, what) {
  for (const [i, step] of steps.entries()) {
    const beside = Math.max(steps[i - 1] ?? 0, steps[i + 1] ?? 0);
    assert.ok(step <= beside * 1.8 + 0.4, `${what}: a step of ${step.toFixed(2)} at ${i}, beside ${beside.toFixed(2)}`);
  }
}

test("the page takes the camera from a flight while it goes on moving, and a stop is chosen while it does: no jump, and no turn back", t => {
  for (const flown of [3, 30, 60]) {
    const rig = live(t, 1), steps = [], heights = [];
    let last = rig.orbit;
    const frame = () => {
      rig.frame();
      steps.push(apart(last, rig.orbit));
      last = rig.orbit;
      heights.push(last.target.y);
    };
    // Up to the workbench, and before it is there the page scrolls on, frame after frame.
    rig.choose(3);
    for (let i = 0; i < flown; i++) frame();
    const taken = steps.length;
    for (let i = 1; i <= 50; i++) {
      rig.stage.climb.to(3 + i / 50);
      assert.equal(rig.stage.flying, false);
      frame();
    }
    // Down to the legs, chosen while it is still scrolling.
    rig.choose(1);
    const chosen = steps.length;
    assert.equal(rig.stage.flying, true);
    for (let i = 0; i < 20; i++) frame();
    // What was left of the scroll comes after it, and the page is then near the legs.
    for (let i = 1; i <= 6; i++) {
      rig.stage.climb.to(1 + i / 100);
      frame();
    }
    assert.equal(rig.stage.flying, false);
    for (let i = 0; i < 120; i++) frame();
    smooth(steps, `taken after ${flown}`);
    // Up all the way until the choice, and down all the way from it.
    const turns = (from, to, way) => heights.slice(from, to).flatMap((height, i, all) => (i && (height - all[i - 1]) * way < -1e-6 ? [from + i] : []));
    assert.deepEqual(turns(0, chosen, 1), [], `up, taken at ${taken} after ${flown}`);
    assert.deepEqual(turns(chosen, heights.length, -1), [], `down, after ${flown}`);
    near(rig.orbit, view(1));
    assert.equal(rig.pose.camera, "legs");
  }
});
