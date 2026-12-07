import assert from "node:assert/strict";
import test from "node:test";
import { geometryForShot, motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { intervalCount } from "./motion-sampling.js";
import { margin } from "./clearance.js";

test("the serialized paths include the planted state, every baked cabin stop and the manifest", () => {
  for (const [i, stop] of motionPaths.cabin.stops.entries()) {
    if (i) assert.deepEqual(geometryForShot("cabin-step-" + i), pathPose(motionPaths.cabin, stop));
  }
  assert.deepEqual(geometryForShot("manifest"), pathPose(motionPaths.manifest, 1));
  assert.deepEqual(geometryForShot("legs"), pathPose(motionPaths.walk, 0));
});

test("the motion grid catches a thin sheet crossing between the named poses", () => {
  // A cable moves +1 and a sheet moves -1 per unit of the path parameter.
  // At t=0.1375 they coincide. Both bodies contribute to the step bound.
  const clearance = t => Math.abs(2 * (t - 0.1375));
  assert.ok([0, 0.5, 1].every(t => clearance(t) > margin));
  const count = intervalCount(1, 2, margin);
  assert.ok(2 / count <= margin);
  assert.ok(Array.from({ length: count + 1 }, (_, i) => clearance(i / count)).some(d => d < margin));
});
