import assert from "node:assert/strict";
import test from "node:test";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { pathPose, motionPaths } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { endpoint, obstacles, socketCasting, waypointShown } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";

test("each end of a cable or a sling sits in one casting, at every step that draws it", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), model = assemble(readSceneParts(), defs);
  // Each with the first step it is drawn at.
  const sockets = [
    ["caddy-socket", "in", 11], ["group-connection-strip", "xolotl", 11], ["group-connection-strip", "telemetry", 1],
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

// docs/features/the-workspace-opens.yml, step 1: nothing is plugged into the
// sockets but the loose telemetry lead. They have power from step 11.
test("no wire's cable is drawn into the connection strip before its sockets have power", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), model = assemble(readSceneParts(), defs);
  const strip = new Set(["caddy-socket", "sshd", "group-connection-strip"]);
  const plugged = [...defs.routes].flatMap(([wire, { cables }]) => cables.filter(cable => cable.some(wp => strip.has(wp.at))).map(cable => ({ wire, cable })));
  assert.deepEqual(plugged.map(({ wire }) => wire).sort(), ["ingress", "model-exchanges", "telemetry"]);
  for (const step of [1, 2, 4, 9, 10, 11, 12]) {
    model.pose(pathPose(motionPaths.container, step));
    for (const { wire, cable } of plugged)
      assert.equal(cable.every(wp => waypointShown(model, wp)), wire === "telemetry" || step > 10, `${wire} at step ${step}`);
  }
});
