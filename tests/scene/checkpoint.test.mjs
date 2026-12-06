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
