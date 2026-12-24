import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { wholeBox } from "../../src/rig/frame-fit.ts";
import { motionPaths, motionPlayer, pathPose, rest } from "../../src/scene/motion-paths.js";
import { newPhases, recordCounts } from "../../src/proof/benchmark.js";
import { working } from "../../src/scene/levels/cabins/cameras.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { advanceFlight, cameraOrbit, ease, flightSeconds, placeCamera, startFlight, viewOrbit } from "../../src/scene/camera.js";
import { pace } from "../../src/scene/pace.js";
import { inspectScene, inspectionViews, readPace } from "../../src/scene/checkpoint.js";
import { besideList } from "../../src/scene/checkpoint-steps.js";
import { assemble } from "../../src/scene/assembly.js";
import { obstacles } from "./clearance.js";
import { shotKeys } from "../../src/rig/shots.ts";
import { readSceneParts } from "../../src/scene/parts.node.js";

test("an interrupted climb retraces just one path and pursues the latest destination", () => {
  const advance = motionPlayer();
  const walk = pathPose(motionPaths.walk, 1), apart = pathPose(motionPaths.manifest, 1), inside = pathPose(motionPaths.container, 11);
  assert.deepEqual(advance(walk, 1), { ...rest, stride: 0.5 });
  assert.deepEqual(advance(apart, 0.25), { ...rest, stride: 0.25 });
  assert.deepEqual(advance(inside, 0.25), rest);
  assert.deepEqual(advance(inside, 1), { ...rest, container: { step: 11.4 } });
  assert.deepEqual(advance(apart, 1), { ...rest, apart: 0.2 });
});

test("indexed and ordinary triangle peaks come from complete individual frames", () => {
  const phase = newPhases().arrival;
  for (const [paint, index] of [[100, 20], [40, 100], [110, 0]]) {
    const passes = Object.fromEntries(["shadow", "ink", "wires"].map(name => [name, { calls: 0, triangles: 0 }]));
    passes.paint = { calls: 1, triangles: paint };
    if (index) passes.index = { calls: 1, triangles: index };
    recordCounts(phase, { passes, calls: index ? 2 : 1, triangles: paint + index });
  }
  assert.equal(phase.trianglesWithIndex, 140);
  assert.equal(phase.trianglesWithoutIndex, 110);
  assert.equal(phase.passes.index.triangles, 100);
});

async function replay(t, stamps) {
  const { runBenchmark } = await import("../../src/scene/checkpoint-benchmark.js");
  let time = 0, frame = 0;
  t.mock.method(performance, "now", () => time);
  globalThis.document = { hasFocus: () => true };
  globalThis.requestAnimationFrame = callback => {
    assert.ok(frame < stamps.length);
    callback(time = stamps[frame++]);
  };
  t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; });
  const pass = { triangles: 1, calls: 1 };
  const result = await runBenchmark({
    params: new URLSearchParams("bench=1&index=1"), revision: "test", reduced: false,
    prepare: () => 80, reset() {}, resize() {}, resizeCount: () => 0, show() {},
    draw() {
      time += 4;
      return {
        buffer: { width: 960, height: 600, viewportWidth: 960, viewportHeight: 600 },
        passes: { paint: pass, shadow: pass, ink: pass, wires: pass }, triangles: 4, calls: 4,
      };
    },
    stage: {
      async sampleIndex(points, stats) {
        time += 2;
        stats.passes.index = pass;
        stats.calls++;
        stats.triangles++;
      },
    },
  });
  assert.equal(frame, stamps.length);
  return result;
}

test("the assembled benchmark keeps the original headline, phases and index split", async t => {
  // Animation timestamps from the indexed 960 × 600 SwiftShader run at 908cce4.
  // The expected figures below are from that build's unmodified report.
  const stamps = [
    772.37, 972.3, 1005.7, 1622.4, 2339, 2372.3, 2688.9, 3355.6, 3372.3, 3738.9,
    4422.2, 4438.9, 5105.6, 5122.2, 5472.2, 5805.5, 6472.1, 6488.8, 6822.1, 7488.8,
    7505.4, 8155.4, 8538.7, 8922, 9288.7, 9638.6, 10005.4, 10355.3, 10721.9, 11071.9,
    11438.6, 11788.6, 12188.5, 12555.2, 12938.5, 13305.2, 13688.6, 14055.2, 14421.8, 14805.1,
    15188.4, 15571.8, 15938.4, 16321.7, 16721.7, 17105, 17488.3, 17855.1, 18205, 18588.3,
    18805, 19038.3, 19271.6, 19504.9, 19738.3, 19971.6, 20204.9, 20421.6, 20654.9, 20888.2,
    21121.6, 21354.9, 21588.2, 21821.5, 22071.5, 22304.8, 22538.2, 22771.5, 23004.8, 23238.2,
    23471.4, 23704.8, 23938.1, 24188.1, 24638, 24988.1, 25321.4, 25654.7, 25988, 26321.4,
    26654.6, 26988, 27321.3, 27654.6, 27987.9, 28321.3, 28671.2, 29004.6, 29337.9, 29654.5,
    29971.2, 30287.8, 30604.5, 30904.5, 31237.8, 31571.1, 31871.1, 32171.1, 32454.4, 32737.8,
    33004.4, 33287.7, 33571.1, 33854.4, 34154.4, 34437.7, 34937.6, 35304.3, 35954.3, 37137.6,
    37770.9, 38087.5, 38370.9, 38654.2, 38954.2, 39220.9, 39504.2, 39787.5, 40070.8, 40354.1,
    40637.5, 40904.1, 41187.4, 41470.7, 41754, 42037.4, 42337.4, 42620.7, 42904.1,
  ];
  const { runs: [run], readings } = await replay(t, stamps);
  assert.equal(run.headline, "Fixed run, 30 s · contour ink\nMean 324.0 ms\n95th percentile 666.7 ms");
  const rounded = ms => Number(ms.toFixed(1));
  assert.deepEqual(Object.values(run.phases).map(p => [
    p.intervals, rounded(p.mean), rounded(p.p95), rounded(p.worst),
    p.indexed.intervals, rounded(p.indexed.mean), rounded(p.others.mean),
  ]), [
    [18, 336.1, 716.6, 716.6, 9, 251.8, 420.4],
    [29, 380.4, 650, 666.7, 15, 406.7, 352.4],
    [25, 243.3, 349.9, 383.3, 12, 244.4, 242.3],
    [21, 331.7, 350.1, 449.9, 11, 321.2, 343.3],
    [16, 389.6, 1183.3, 1183.3, 8, 414.6, 364.6],
    [19, 303.5, 633.3, 633.3, 9, 283.3, 321.7],
  ]);
  assert.equal(run.gapMs, 0);
  assert.equal(run.startupMs, stamps[0]);
  assert.equal(run.firstFrameMs, 80);
  assert.deepEqual(run.openingMs.map(rounded), [199.9, 33.4, 616.7, 716.6]);
  assert.deepEqual(run.phases.arrival.submissionMs, { mean: 5, p95: 6 });
  assert.equal(run.phases.arrival.callsWithIndex, 5);
  assert.equal(run.phases.arrival.callsWithoutIndex, 4);
  assert.deepEqual(run.longFrames.map(f => f.atMs), stamps.filter((s, i) => stamps[i + 1] - s > 50));
  assert.match(readings, /arrival\t772.4\t199.9\t4.0\t2.0\tcause not known/);
  assert.match(readings, /arrival\t5.0\t6.0\t5\t4/);
});

test("long frames keep their actual times through a start-up reset and a later gap", async t => {
  const { runs: [run] } = await replay(t, [
    100, 1100, 1150, 1200, 1250, 1300, 2300, ...Array.from({ length: 839 }, (_, i) => 2350 + i * 50),
  ]);
  assert.equal(run.startupMs, 1100);
  assert.deepEqual(run.startupGaps, [1000]);
  assert.deepEqual(run.phases.arrival.gaps, [1000]);
  assert.equal(run.phases.arrival.mean, 50);
  assert.deepEqual(run.longFrames.map(f => [f.phase, f.atMs, f.intervalMs, f.indexMs]), [
    ["arrival", 100, 1000, 2], ["arrival", 1300, 1000, null],
  ]);
});

test("the matrix exports each drawn buffer and asks to repeat only resized runs", async t => {
  const { runBenchmark } = await import("../../src/scene/checkpoint-benchmark.js");
  let time = 0, run = 0, draws = 0, resizes = 0;
  t.mock.method(performance, "now", () => time);
  Object.defineProperty(globalThis, "document", { configurable: true, value: { hasFocus: () => true } });
  globalThis.requestAnimationFrame = callback => callback(time += 100);
  t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; });
  const large = { width: 960, height: 600, deviceDpr: 1, capped: false };
  const small = { ...large, width: 640 };
  const passes = Object.fromEntries(["paint", "shadow", "ink", "wires"].map(name => [name, { triangles: 1, calls: 1 }]));
  let screen;
  const result = await runBenchmark({
    params: new URLSearchParams("bench=matrix"), stage: {}, revision: "test", reduced: false,
    prepare: () => time, reset() {}, resize() { run++; draws = 0; }, resizeCount: () => resizes,
    draw() {
      draws++;
      if (run === 4 && draws === 10) resizes += 2; // Resize and restore before the next draw.
      const buffer = run === 2 && draws >= 10 && draws <= 20 ? small : large;
      return { buffer, triangles: 4, calls: 4, passes };
    },
    show(value) { screen = value; },
  });
  assert.deepEqual(result.runs.map(r => r.repeat), [false, true, false, true, false]);
  assert.deepEqual(result.runs[1].buffers, [large, small, large]);
  assert.deepEqual(result.runs[1].disturbances, ["resized"]);
  assert.deepEqual(result.runs[3].buffers, [large]);
  assert.deepEqual(result.runs[3].disturbances, ["resized"]);
  assert.equal(result.readings, screen);
  assert.match(screen, /Run 2 resized during measurement\. Repeat this run/);
  assert.match(screen, /640 × 600 pixels.*\(run 2\)/);
  assert.match(screen, /960 × 600 pixels.*\(run 1, 2, 3, 4, 5\)/);
});

const scene = await sceneDefinitions();
const fly = (from, to, setting = pace, previous) => startFlight(scene.views, "desk", from, to, setting, previous);
const orbit = camera => cameraOrbit(scene.views, "desk", camera);

test("a camera is a view's name, an orbit no view names, or a blend of either", () => {
  const near = viewOrbit(working, "desk"), whole = orbit("container-step-11");
  assert.deepEqual(orbit(near), near);
  assert.notEqual(orbit(near).target, near.target);
  for (const [t, end] of [[0, near], [1, whole]]) {
    const at = orbit({ from: near, to: "container-step-11", t });
    assert.ok(at.target.distanceTo(end.target) < 1e-9);
    assert.ok(Math.abs(at.distance - end.distance) < 1e-9);
  }
});

test("picture distance adds travel, framed width and one metre per three degrees", () => {
  const a = orbit("legs");
  const b = { ...a, el: 0, target: a.target.clone() };
  a.el = 0;
  b.target.x += 10;
  b.az += Math.PI / 6;
  b.distance += 5 / (2 * Math.tan(a.fov * Math.PI / 360) * 1920 / 1200);
  assert.ok(Math.abs(flightSeconds(a, b, "desk", pace) - (pace.shortest + pace.longest) / 2) < 1e-8);
  for (const [from, to] of [["legs", "cabins"], ["bench", "mast"]])
    assert.ok(fly(from, to).duration > 1.6);
  assert.equal(fly("container-step-1", "container-step-2").duration, pace.shortest);
  assert.equal(fly("manifest", "legs").duration, pace.longest);
  assert.equal(fly("legs", "manifest").duration, pace.longest);
});

test("each design curve passes through its cubic midpoint", () => {
  for (const [name, x] of [["flight", 0.5], ["plate-enter", 0.2], ["plate-exit", 0.6125], ["linear", 0.5]])
    assert.ok(Math.abs(ease(name, x) - 0.5) < 1e-6, name);
  assert.ok(Math.abs(ease("flight", 0.3390625) - 0.15625) < 1e-6);
  assert.equal(ease("linear", 0.25), 0.25);
});

test("redirects use the drawn orbit and the next pace", () => {
  const first = fly("bench", "mast");
  const camera = advanceFlight(first, 0.6);
  const next = fly(camera, "Own", { shortest: 1, longest: 2, curve: "linear" }, first);
  assert.deepEqual(orbit(advanceFlight(next, 0)), orbit(camera));
  assert.equal(next.duration, flightSeconds(orbit(camera), orbit("Own"), "desk", { shortest: 1, longest: 2 }));
  assert.equal(advanceFlight(next, next.duration / 2).t, 0.5);
  assert.equal(advanceFlight(next, next.duration / 2), "Own");
});

test("retraces replay the flown slice in reverse, with a 400 ms floor", () => {
  for (const elapsed of [0.15, 0.65]) {
    const out = fly("bench", "mast", { ...pace, curve: "plate-enter" });
    const halfway = advanceFlight(out, elapsed / 2);
    const camera = advanceFlight(out, elapsed / 2);
    const back = fly(camera, "bench", pace, out);
    assert.equal(back.duration, Math.max(elapsed, 0.4));
    assert.deepEqual(advanceFlight(back, 0), camera);
    assert.deepEqual(advanceFlight(back, back.duration / 2), halfway);
    assert.equal(advanceFlight(back, back.duration / 2), "bench");
  }
});

test("the menu covers each frame set and picks up new cameras", () => {
  for (const set of ["desk", "phone"]) {
    const views = inspectionViews(scene, set);
    assert.deepEqual([...views.keys()].sort(), shotKeys(set).sort());
    assert.equal(views.get("part-treeTop"), "wyrwood");
    const extended = new Map(scene.views).set("new-view", { [set]: {} });
    assert.ok(inspectionViews({ ...scene, views: extended }, set).has("new-view"));
  }
});

test("an unreadable line uses the pace file, a readable one respects the control limits", () => {
  assert.equal(readPace(null), pace);
  assert.equal(readPace("bad,2,linear"), pace);
  assert.equal(readPace("1,,linear"), pace);
  assert.deepEqual(readPace("-1,5,missing"), { shortest: 0.4, longest: 3, curve: "flight" });
  assert.deepEqual(readPace("1.43,1,linear"), { shortest: 1.45, longest: 1.45, curve: "linear" });
});

for (const mode of ["1", "matrix"]) test(`bench=${mode} retains the 750 ms smoothstep despite a pace override`, async t => {
  let time = 0;
  t.mock.method(performance, "now", () => time);
  const globals = {
    document: { fonts: { load() {} }, hasFocus: () => true },
    window: { addEventListener() {} },
    location: { search: "?bench=" + mode + "&pace=3,3,linear" },
    requestAnimationFrame: callback => callback(time += 187.5),
    matchMedia: () => ({ matches: false }),
    Option: class {},
  };
  Object.assign(globalThis, globals);
  t.after(() => { for (const key of Object.keys(globals)) delete globalThis[key]; });
  let fences = 0, polls = 0;
  const gl = {
    TIMEOUT_EXPIRED: 1,
    fenceSync() { fences++; return {}; }, flush() {},
    clientWaitSync() { return ++polls % 2 ? 1 : 2; }, deleteSync() {},
  };
  const element = { clientWidth: 900, clientHeight: 600, replaceChildren() {}, getContext: () => gl };
  const root = { querySelector: () => element, dataset: {} };
  const passes = Object.fromEntries(["paint", "shadow", "ink", "wires"].map(name => [name, { triangles: 1, calls: 1 }]));
  const samples = [];
  const stage = {
    resize() {}, frame() {},
    drawPose({ camera }) {
      if (camera.to === "part-xolotl") samples.push(camera.t);
      return { buffer: { width: 900, height: 600 }, triangles: 4, calls: 4, passes };
    },
  };
  await inspectScene(root, readSceneParts(), { createScene: () => stage, scene });
  assert.deepEqual(samples, Array(mode === "1" ? 1 : 5).fill([0.15625, 0.5, 0.84375]).flat());
  assert.equal(root.dataset.benchmark, "complete");
  assert.equal(fences, mode === "1" ? 1 : 5);
  assert.equal(polls, fences * 2);
  for (const run of window.rigBenchmark.runs) {
    assert.equal(run.firstFrameMs, 0);
    assert.equal(run.startupMs, 3 * 187.5);
    assert.deepEqual(run.openingMs, Array(4).fill(187.5));
  }
});

// Drive the inspection page's own handlers and clock. Observe the camera
// passed to the renderer, including its progress between named views.
async function inspectionClock(t, search = "?pace=0.8,0.8,linear", reduced = false, sampleIndex = async () => {}) {
  let now = 0, frame, camera, yaw, focusSeconds, container, stride;
  t.mock.method(performance, "now", () => now);
  const globals = {
    document: { fonts: { load() {} } },
    window: new EventTarget(),
    location: { search },
    requestAnimationFrame: callback => { frame = callback; },
    matchMedia: () => ({ matches: reduced }),
    Option: class {
      constructor(label, value) { this.value = value; }
      get selected() { return view.value === this.value; }
      set selected(selected) { if (selected) view.value = this.value; }
      remove() {}
    },
  };
  Object.assign(globalThis, globals);
  t.after(() => { for (const key of Object.keys(globals)) delete globalThis[key]; });
  const view = Object.assign(new EventTarget(), { replaceChildren() {}, add() {} });
  const elements = {
    canvas: Object.assign(new EventTarget(), { clientWidth: 960, clientHeight: 600, style: {}, setPointerCapture() {} }),
    "[data-view]": view, "[name=curve]": { add() {} },
    "[name=shortest]": {}, "[name=longest]": {}, "[data-line]": {},
    "[data-next]": {}, "[data-prev]": {},
  };
  function press(key) {
    elements.canvas.dispatchEvent(Object.assign(new Event("keydown"), { key }));
  }
  const root = { querySelector: selector => elements[selector], dataset: {} };
  const stage = {
    resize() {}, frame() {},
    drawPose(pose, seconds) {
      ({ camera, yaw, container, stride } = pose);
      focusSeconds = seconds;
      return { stride };
    },
    async sampleIndex(points, stats) {
      await sampleIndex(points, stats, press);
      now += 1200;
      assert.equal(frame, undefined);
    },
  };
  await inspectScene(root, readSceneParts(), { createScene: () => stage, scene });
  return {
    get stride() { return stride; },
    get yaw() { return yaw; },
    get camera() { return camera; },
    get focusSeconds() { return focusSeconds; },
    get container() { return container; },
    get scheduled() { return !!frame; },
    canvas: elements.canvas,
    press,
    choose(key, afterMs = 0) {
      now += afterMs;
      if (view.value === key) return;
      view.value = key;
      view.dispatchEvent(new Event("change"));
    },
    change(name, value) {
      const input = elements[`[name=${name}]`];
      input.value = value;
      input.onchange();
    },
    tick(ms) {
      const draw = frame;
      frame = null;
      draw(now += ms);
      return camera;
    },
  };
}

test("the opening index is read at rest and its wait costs none of the walk", async t => {
  const draws = [];
  const clock = await inspectionClock(t, undefined, false, async (points, stats) => {
    draws.push([points.length, stats.stride]);
  });
  assert.deepEqual(draws, [[7, 0]]);
  clock.tick(30);
  assert.equal(clock.stride, 0.01);
});

test("changing the controls mid-flight applies the new duration and curve only to the next flight", async t => {
  const clock = await inspectionClock(t);
  clock.choose("legs");
  assert.equal(clock.tick(100).t, 0.125);
  clock.change("shortest", "0.50");
  clock.change("longest", "0.50");
  clock.change("curve", "plate-enter");
  for (let i = 2; i <= 7; i++) assert.ok(Math.abs(clock.tick(100).t - i / 8) < 1e-6);
  assert.ok(clock.tick(99).t < 1);
  assert.equal(clock.tick(2), "legs");
  clock.choose("cabins");
  // At 20% of its duration plate-enter has covered half the path.
  assert.ok(Math.abs(clock.tick(100).t - 0.5) < 1e-6);
  for (let i = 0; i < 3; i++) clock.tick(100);
  assert.ok(clock.tick(99).t < 1);
  assert.equal(clock.tick(2), "cabins");
});

test("a long frame stall advances the interactive camera by at most 100 ms", async t => {
  const clock = await inspectionClock(t);
  clock.choose("legs");
  assert.equal(clock.tick(100).t, 0.125);
  assert.equal(clock.tick(2299).t, 0.25);
  assert.ok(Math.abs(clock.tick(100).t - 0.375) < 1e-6);
});

test("steady three-frame-per-second rendering keeps short and long flights within one frame", async t => {
  const clock = await inspectionClock(t, "");
  const frame = 1000 / 3;
  function travel(key) {
    clock.choose(key);
    for (let i = 1; i <= 30; i++) {
      if (clock.tick(frame) === key) return i * frame;
    }
    assert.fail("did not reach " + key);
  }
  travel("part-toha");
  const short = travel("container-step-12");
  travel("legs");
  const long = travel("cabins");
  for (const [elapsed, duration] of [[short, pace.shortest], [long, pace.longest]]) {
    assert.ok(elapsed >= duration * 1000 && elapsed <= duration * 1000 + frame,
      `short took ${short} ms, long took ${long} ms`);
  }
});

test("a 700 ms pause after nine 60 fps draws costs one step of an 800 ms flight", async t => {
  const clock = await inspectionClock(t);
  clock.choose("legs");
  const frame = 1000 / 60;
  for (let i = 1; i <= 9; i++) assert.ok(Math.abs(clock.tick(frame).t - i / 48) < 1e-6);
  assert.ok(Math.abs(clock.tick(700).t - 10 / 48) < 1e-6);
  let elapsed = 9 * frame + 700;
  while (elapsed < 1600) {
    elapsed += frame;
    if (clock.tick(frame) === "legs") break;
  }
  assert.ok(Math.abs(elapsed - (800 + 700 - frame)) <= frame + 1e-6);
});

test("a sustained drop from 60 to 3 fps counts real time after four slow frames", async t => {
  const clock = await inspectionClock(t, "?pace=2,2,linear");
  clock.choose("legs");
  const fast = 1000 / 60, slow = 1000 / 3;
  for (let i = 0; i < 9; i++) clock.tick(fast);
  for (let i = 1; i <= 4; i++)
    assert.ok(Math.abs(clock.tick(slow).t - (9 + i) * fast / 2000) < 1e-6);
  for (let i = 1; i <= 5; i++)
    assert.ok(Math.abs(clock.tick(slow).t - (13 * fast + i * slow) / 2000) < 1e-6);
  assert.equal(clock.tick(slow), "legs");
});

test("a new flight starts with the median of the available frame intervals", async t => {
  const clock = await inspectionClock(t);
  clock.tick(0); // Establish the preceding draw for the four measured intervals.
  clock.choose("legs");
  for (const ms of [15, 25, 35, 45]) clock.tick(ms);
  clock.choose("cabins");
  assert.ok(Math.abs(clock.tick(5).t - 30 / 800) < 1e-6);
});

test("a stall must strictly exceed both 100 ms and four median steps", async t => {
  const clock = await inspectionClock(t, "?pace=2,2,linear");
  clock.choose("legs");
  for (let i = 0; i < 8; i++) clock.tick(20);
  assert.ok(Math.abs(clock.tick(100).t - 260 / 2000) < 1e-6);
  for (let i = 0; i < 8; i++) clock.tick(30);
  assert.ok(Math.abs(clock.tick(120).t - 620 / 2000) < 1e-6);
  assert.ok(Math.abs(clock.tick(121).t - 650 / 2000) < 1e-6);
});

test("a redirect between 333 ms draws keeps the full frame in the cadence history", async t => {
  const clock = await inspectionClock(t);
  clock.tick(20); // The first draw after wake has no predecessor.
  clock.choose("legs");
  clock.tick(333);
  clock.choose("cabins", 313);
  assert.ok(Math.abs(clock.tick(20).t - 333 / 800) < 1e-6);
  // A short draw makes the history [333, 333, 100], so the next first step
  // is 333 ms only if the redirect draw's full frame was recorded; dropping
  // it would leave [333, 100] and a 216.5 ms step.
  clock.tick(100);
  // A second choice reads the history that includes the redirect draw.
  clock.choose("bench", 313);
  assert.ok(Math.abs(clock.tick(20).t - 333 / 800) < 1e-6);
  assert.ok(Math.abs(clock.tick(333).t - 666 / 800) < 1e-6);
  assert.equal(clock.tick(333), "bench");
});

test("six choices on consecutive draws at 3 fps keep the final flight within one frame", async t => {
  const clock = await inspectionClock(t);
  const frame = 1000 / 3;
  clock.tick(20);
  clock.tick(frame);
  let camera;
  for (const key of ["legs", "cabins", "bench", "mast", "legs", "cabins"]) {
    clock.choose(key, frame - 20);
    camera = clock.tick(20);
  }
  let frames = 1;
  while (camera !== "cabins" && frames < 12) {
    camera = clock.tick(frame);
    frames++;
  }
  assert.equal(camera, "cabins");
  assert.ok(Math.abs(frames * frame - 800) <= frame, `flight took ${frames} draws`);
});

test("the camera bounds desk yaw about the same subject, with optional shorter sides", () => {
  const legs = orbit("legs"), arc = 40 * Math.PI / 180;
  for (const sign of [-1, 1]) {
    assert.deepEqual(cameraOrbit(scene.views, "desk", "legs", sign * Math.PI),
      { ...legs, az: legs.az + sign * arc });
  }
  const views = new Map(scene.views);
  views.set("limited", { desk: { ...views.get("legs").desk, turn: { dragRight: 12, dragLeft: 90 } } });
  assert.equal(cameraOrbit(views, "desk", "limited", -1).az, legs.az - 12 * Math.PI / 180);
  assert.equal(cameraOrbit(views, "desk", "limited", 2).az, legs.az + arc);
  assert.deepEqual(cameraOrbit(views, "desk", "manifest", 1), orbit("manifest"));
  assert.deepEqual(cameraOrbit(views, "phone", "bench", 1), cameraOrbit(views, "phone", "bench"));
});

test("the renderer clamps Workbench turns on desk and ignores them on phone", () => {
  function position(set, yaw) {
    const camera = new PerspectiveCamera();
    placeCamera(camera, scene.views, { set, camera: "bench", yaw }, wholeBox({ width: 960, height: 600 }));
    return camera.position;
  }
  const limit = position("desk", 5 * Math.PI / 180);
  assert.notDeepEqual(limit, position("desk", 0));
  assert.deepEqual(position("desk", Math.PI), limit);
  assert.deepEqual(position("phone", Math.PI), position("phone", 0));
});

test("where follows the turned bench and the rendered part index agrees", async t => {
  const { dev } = await import("astro");
  const { chromium } = await import("@playwright/test");
  const server = await dev({ server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" });
  t.after(() => server.stop());
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--enable-unsafe-swiftshader"] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route("**/fixture", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await page.goto("http://127.0.0.1:" + server.address.port + "/fixture");
  const marks = await page.evaluate(async parts => {
    const { createScene } = await import("/src/scene/index.js");
    const { wholeBox } = await import("/src/rig/frame-fit.ts");
    const stage = createScene(document.createElement("canvas"), parts);
    stage.resize(wholeBox({ width: 960, height: 600 }));
    const pose = { camera: "bench", focus: { level: "workbench" } };
    stage.drawPose(pose);
    const before = stage.fixAll();
    stage.drawPose({ ...pose, yaw: Math.PI / 9 });
    const moved = [];
    for (const [slug, fix] of Object.entries(before)) {
      if (fix.seen !== "seen") continue;
      const after = stage.where(slug);
      if (after?.seen === "seen" && Math.abs(after.x - fix.x) > 10)
        moved.push([slug, stage.partAt(after.x, after.y)]);
    }
    stage.dispose();
    return moved;
  }, readSceneParts());
  assert.ok(marks.some(([slug, picked]) => slug === picked), JSON.stringify(marks));
});

const pointer = clientX => ({ pointerId: 1, button: 0, isPrimary: true, clientX });
const degrees = radians => radians * 180 / Math.PI;

test("pointer direction sets the rack and landing limits, including a blocked side", async t => {
  const clock = await inspectionClock(t, "", true);
  const { canvas } = clock;
  for (const [key, left, right] of [["bench", 5, 17], ["Frame", 2, 13], ["Own", 5, 0], ["Merge", 40, 18]]) {
    clock.choose(key);
    clock.tick(0);
    for (const [dx, expected] of [[-960, left], [960, -right]]) {
      canvas.onpointerdown(pointer(480));
      canvas.onpointermove(pointer(480 + dx));
      canvas.onpointerup(pointer(480 + dx));
      clock.tick(0);
      assert.ok(Math.abs(degrees(clock.yaw) - expected) < 1e-6, key + " drag " + dx);
      clock.press("Escape");
      clock.tick(0);
    }
  }
});

test("drag tracks the canvas width, holds at the limit and flies from the released angle", async t => {
  const clock = await inspectionClock(t);
  const { canvas } = clock;
  canvas.onpointerdown(pointer(960));
  canvas.onpointermove(pointer(0));
  clock.tick(1);
  assert.equal(degrees(clock.yaw), 40);
  canvas.onpointermove(pointer(-100));
  clock.tick(200);
  assert.equal(degrees(clock.yaw), 40);
  canvas.onpointermove(pointer(380));
  canvas.onpointerup(pointer(380));
  canvas.onpointermove(pointer(460));
  clock.tick(1);
  assert.equal(degrees(clock.yaw), 20);
  clock.choose("Own");
  canvas.onpointerdown(pointer(960));
  canvas.onpointermove(pointer(0));
  const flight = clock.tick(20);
  assert.equal(flight.from.az, orbit("ground").az + Math.PI / 9);
  assert.deepEqual(flight.to, orbit("Own"));
  assert.equal(clock.yaw, 0);
  for (let i = 0; i < 10 && clock.scheduled; i++) clock.tick(100);
  assert.equal(clock.yaw, 0);
});

test("an arrow pressed during the opening read eases over 120 ms once drawing resumes", async t => {
  const clock = await inspectionClock(t, undefined, false, (_, __, press) => press("ArrowRight"));
  clock.tick(24);
  assert.ok(Math.abs(degrees(clock.yaw) - 2.5) < 1e-5, `turned ${degrees(clock.yaw)}° after 24 ms`);
  clock.tick(96);
  assert.equal(degrees(clock.yaw), 5);
});

test("keys use control over 120 ms, stop at the arc and return in 400 ms", async t => {
  const clock = await inspectionClock(t);
  clock.press("ArrowRight");
  clock.tick(24);
  assert.ok(Math.abs(degrees(clock.yaw) - 2.5) < 1e-5);
  clock.tick(96);
  assert.equal(degrees(clock.yaw), 5);
  for (let i = 0; i < 10; i++) clock.press("ArrowRight");
  clock.tick(120);
  assert.equal(degrees(clock.yaw), 40);
  for (const reset of [() => clock.press("Escape"), () => clock.choose("ground")]) {
    reset();
    clock.tick(200);
    assert.ok(Math.abs(degrees(clock.yaw) - 20) < 1e-5);
    clock.tick(200);
    assert.equal(clock.yaw, 0);
    clock.canvas.onpointerdown(pointer(912));
    clock.canvas.onpointermove(pointer(0));
    clock.canvas.onpointerup(pointer(0));
    clock.tick(1);
    assert.equal(degrees(clock.yaw), 38);
    clock.press("ArrowRight");
    clock.tick(120);
    assert.equal(degrees(clock.yaw), 40);
  }
});

test("an arrow interrupts Escape from the visible angle", async t => {
  const clock = await inspectionClock(t);
  for (let i = 0; i < 8; i++) clock.press("ArrowRight");
  clock.tick(120);
  clock.press("Escape");
  clock.tick(100);
  assert.ok(degrees(clock.yaw) > 35 && degrees(clock.yaw) < 40);
  clock.press("ArrowRight");
  clock.tick(120);
  assert.equal(degrees(clock.yaw), 40);
});

test("choosing the same place still resets after a drag interrupts the first reset", async t => {
  const clock = await inspectionClock(t);
  for (let i = 0; i < 4; i++) clock.press("ArrowRight");
  clock.tick(120);
  clock.choose("ground");
  clock.tick(200);
  clock.canvas.onpointerdown(pointer(480));
  clock.canvas.onpointermove(pointer(360));
  clock.canvas.onpointerup(pointer(360));
  clock.tick(0);
  assert.ok(Math.abs(degrees(clock.yaw) - 15) < 1e-5);
  clock.choose("ground");
  clock.tick(400);
  assert.equal(clock.yaw, 0);
});

test("reduced motion turns immediately, phones and the manifest stay authored", async t => {
  const clock = await inspectionClock(t, "", true);
  clock.press("ArrowLeft");
  clock.tick(0);
  assert.equal(degrees(clock.yaw), -5);
  assert.equal(clock.focusSeconds, undefined);
  assert.equal(clock.scheduled, false);
  for (const [width, goal] of [[390, "ground"], [960, "manifest"]]) {
    clock.canvas.clientWidth = width;
    window.dispatchEvent(new Event("resize"));
    clock.choose(goal);
    clock.canvas.onpointerdown(pointer(0));
    clock.canvas.onpointermove(pointer(300));
    clock.press("ArrowRight");
    assert.equal(clock.tick(0), goal);
    assert.equal(clock.yaw, 0);
    assert.equal(clock.scheduled, false);
  }
});

test("a short flight keeps drawing until the focus shadow settles", async t => {
  const clock = await inspectionClock(t, "?pace=0.4,0.4,linear");
  clock.choose("bench");
  for (let i = 0; i < 3; i++) clock.tick(100);
  assert.equal(clock.tick(100), "bench");
  assert.equal(clock.focusSeconds, 0.4);
  clock.tick(100);
  clock.tick(100);
  assert.equal(clock.focusSeconds, 0.6);
  assert.equal(clock.scheduled, false);
});

test("navigation before the next paint departs from the last visible turn", async t => {
  const clock = await inspectionClock(t);
  clock.canvas.onpointerdown(pointer(960));
  clock.canvas.onpointermove(pointer(720));
  clock.tick(16);
  assert.equal(degrees(clock.yaw), 10);
  clock.canvas.onpointermove(pointer(0));
  clock.press("PageDown");
  const flight = clock.tick(16);
  assert.equal(flight.from.az, orbit("ground").az + Math.PI / 18);
});

test("a short retrace returns to the exact turned departure in 400 ms", async t => {
  const clock = await inspectionClock(t);
  clock.choose("bench");
  for (let i = 0; i < 9; i++) clock.tick(100);
  clock.canvas.onpointerdown(pointer(0));
  clock.canvas.onpointermove(pointer(480));
  clock.canvas.onpointerup(pointer(480));
  clock.tick(100);
  assert.equal(degrees(clock.yaw), -20);
  clock.choose("mast");
  const first = clock.tick(100);
  const second = clock.tick(100);
  clock.choose("bench");
  const back = clock.tick(100);
  assert.deepEqual(back.from, second.from);
  assert.deepEqual(back.to, second.to);
  assert.ok(Math.abs(back.t - second.t * 0.75) < 1e-6);
  assert.deepEqual(clock.tick(100), first);
  assert.ok(clock.tick(99).t > 0);
  assert.equal(clock.tick(101), "bench");
  assert.equal(degrees(clock.yaw), -20);
  assert.deepEqual(cameraOrbit(scene.views, "desk", "bench", clock.yaw), first.from);
});

test("the whole container stands beside the list of steps at a desk's sizes", async t => {
  const { withoutPixels } = await import("./paintless.js");
  withoutPixels(t);
  const model = assemble(readSceneParts(), scene), corner = new Vector3();
  for (const [width, height] of [[1280, 800], [1366, 768], [1440, 900], [1920, 1080], [1100, 720], [760, 480]]) {
    const listed = 304, box = besideList({ width, height }, listed);
    for (const step of [1, 2, 9, 11, 12]) {
      const pose = { ...rest, container: { step }, set: "desk", camera: "container-step-" + step, yaw: 0 }, camera = new PerspectiveCamera();
      model.pose(pose);
      placeCamera(camera, scene.views, pose, box);
      for (const { owner, mesh } of obstacles(model)) {
        if (owner.part.slug !== "new-cabin" && owner.carrier?.part.slug !== "devcontainer-frame" && owner.part.slug !== "group-repos") continue;
        const points = mesh.geometry.attributes.position;
        for (let i = 0; i < points.count; i++) {
          const { x, y } = corner.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).project(camera);
          assert.ok(x >= -1 && (x + 1) / 2 * width <= width - listed && Math.abs(y) <= 1, `step ${step} at ${width} by ${height}`);
        }
      }
    }
  }
  assert.deepEqual(besideList({ width: 1280, height: 800 }, 304, 0), wholeBox({ width: 1280, height: 800 }));
});

test("a step waits for a turned view to come back before it plays on", async t => {
  for (const ms of [16, 33, 100]) {
    const clock = await inspectionClock(t);
    clock.choose("container-step-6");
    for (let i = 0; i < 80 && clock.camera !== "container-step-6"; i++) clock.tick(100);
    clock.canvas.onpointerdown(pointer(960));
    clock.canvas.onpointermove(pointer(0));
    clock.canvas.onpointerup(pointer(0));
    clock.tick(1);
    assert.equal(degrees(clock.yaw), 40);
    clock.choose("container-step-7");
    // What is drawn turns back a little at a time, on a picture that stands still.
    let before = 40, back = 0;
    for (; before > 0 && back < 60; back++) {
      clock.tick(ms);
      const now = degrees(clock.yaw);
      // The curve's steepest slope is 2.86 times its mean.
      assert.ok(now < before && before - now <= 40 * 2.9 * ms / 400, `from ${before} to ${now} in ${ms} ms`);
      if (now > 0) {
        assert.equal(clock.container.step, 6);
        // A view that has no name of its own is drawn without its turn.
        assert.equal(clock.camera, "container-step-6");
      }
      before = now;
    }
    assert.ok(back * ms >= 400);
    for (let i = 0; i < 100 && clock.container.step < 7; i++) clock.tick(ms);
    assert.equal(clock.container.step, 7);
    assert.equal(clock.yaw, 0);
  }
});
