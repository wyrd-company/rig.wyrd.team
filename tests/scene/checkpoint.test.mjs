import assert from "node:assert/strict";
import test from "node:test";
import { motionPaths, motionPlayer, pathPose, rest } from "../../src/scene/motion-paths.js";
import { newPhases, recordCounts } from "../../src/proof/benchmark.js";

test("an interrupted climb retraces just one path and pursues the latest destination", () => {
  const advance = motionPlayer();
  const walk = pathPose(motionPaths.walk, 1), apart = pathPose(motionPaths.manifest, 1), cabin = pathPose(motionPaths.cabin, 1);
  assert.deepEqual(advance(walk, 1), { ...rest, stride: 0.5 });
  assert.deepEqual(advance(apart, 0.25), { ...rest, stride: 0.25 });
  assert.deepEqual(advance(cabin, 0.25), rest);
  assert.deepEqual(advance(cabin, 1), { ...rest, cabin: 0.5 });
  assert.deepEqual(advance(apart, 1), { ...rest, apart: 0.25 });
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
    reset() {}, resize() { run++; draws = 0; }, resizeCount: () => resizes,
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
