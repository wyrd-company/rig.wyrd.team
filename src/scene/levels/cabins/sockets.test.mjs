import assert from "node:assert/strict";
import test from "node:test";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { pathPose, motionPaths } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { endpoint, obstacles, socketCasting } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";

test("each end of a cable or a sling sits in one casting, at every step that draws it", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), model = assemble(readSceneParts(), defs);
  // Each with the first step it is drawn at.
  const sockets = [
    ["caddy-socket", "in", 1], ["group-connection-strip", "xolotl", 1], ["group-connection-strip", "telemetry", 1],
    ["telemetry-loose-end", "out", 1], ["registry-line", "in", 1], ["menagerie-crane", "in", 1], ["wyrwood", "out", 1],
    ["t3-code", "out", 4], ["nats-unit", "out", 5], ["trowel-unit", "in", 5], ["dagu", "in", 5],
    ["wyrwood-roots", "in", 10], ["identity-keys", "in", 1],
    ...[0, 1, 2, 3].flatMap(i => [["new-cabin", "sling" + i, 1], ["menagerie-crane", "sling" + i, 1]]),
  ];
  for (const step of [1, 1.5, 4, 5, 8, 10, 11, 11.5, 12]) {
    model.pose(pathPose(motionPaths.container, step));
    const meshes = obstacles(model);
    for (const [at, fitting, from] of sockets) {
      if (step < from) continue;
      // Probe single castings, before a tie-break can hide a second seat.
      const seats = meshes.filter(mesh => socketCasting([mesh], endpoint(model, defs, { at, fitting })));
      assert.equal(seats.length, 1, `${at}.${fitting} at step ${step}`);
    }
  }
});
