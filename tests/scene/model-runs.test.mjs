import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { maxTurn, visibleTurns, wireFolds } from "./wire-turns.js";
import { maxModelBends, modelCrossings } from "./model-runs.js";

test("each Model Exchanges run has at most four bends, including numbered fittings", async () => {
  const { cables } = (await sceneDefinitions()).routes.get("model-exchanges");
  assert.equal(cables.length, 3);
  assert.deepEqual(cables[0].at(-1), { at: "xolotl", fitting: "in" });
  assert.deepEqual(cables[2][0], cables[0].at(-1));
  assert.deepEqual(cables[1][0], { at: "xolotl", fitting: "out" });
  for (const [i, run] of cables.entries())
    assert.ok(run.length - 2 <= maxModelBends, `run ${i + 1} has ${run.length - 2} bends`);
});

test("a Model Exchanges run cannot cross itself, double back or cross the other run", () => {
  const path = (...xy) => xy.map(([x, y, z = 0]) => new Vector3(x, y, z));
  assert.deepEqual(modelCrossings([path([0, 0], [1, 1], [0, 1], [1, 0])]),
    ["run 1 segment 3 crosses run 1 segment 1"]);
  assert.deepEqual(modelCrossings([path([0, 0], [2, 0], [1, 0])]),
    ["run 1 segment 2 doubles back on run 1 segment 1"]);
  const stay = path([0, 0], [2, 0]);
  assert.deepEqual(modelCrossings([stay, path([1, -1], [1, 1])]),
    ["run 2 segment 1 crosses run 1 segment 1"]);
  assert.deepEqual(modelCrossings([stay, path([1, -1, 1], [1, 1, 1])]), []);
  assert.deepEqual(modelCrossings([stay, path([3, -1], [3, 1])]), []);
});

test("a projected hairpin fails from either direction and a right-angle trunk guide passes", () => {
  const camera = new PerspectiveCamera(60, 1, 0.5, 2400);
  const point = (x, y, z = -3) => new Vector3(x, y, z);
  for (const degrees of [90, 165, 174]) {
    const radians = degrees * Math.PI / 180;
    const run = [point(-1, 0), point(0, 0), point(Math.cos(radians), Math.sin(radians))];
    for (const direction of [run, run.toReversed()]) {
      const [turn] = visibleTurns(direction, camera, 800, 800);
      assert.ok(Math.abs(turn.degrees - degrees) < 1e-8);
      assert.equal(turn.degrees > maxTurn, degrees !== 90);
    }
  }
  const [near] = visibleTurns([point(-1, 0, 1), point(0, 0), point(1, 0)], camera, 800, 800);
  assert.equal(near.degrees, 0, "clip a stay behind the camera before measuring its direction");
});

test("the reviewed drum spur and muzzle hairpin fail in their original pictures", () => {
  // Frozen standing coordinates from the two rejected pictures. Production
  // seats, camera updates and a partially assembled level cannot mask them.
  const pictures = [
    { name: "events", eye: [39, 33, -81], target: [-5, 24, -2], fov: 30, width: 54, focal: [0.39, 0.48],
      points: [[11.365644, 25.04117, -8.745801], [12.970447, 26.055598, -6.144245], [4, 20, -8.8]],
      angle: "173.8" },
    { name: "model-exchanges", eye: [36, 25, -41.57], target: [12, 25, 0], fov: 39, width: 6, focal: [0.5, 0.5],
      points: [[28.656428, 28.139341, -4], [24.445769, 26.632573, 0], [360, 136.6, 70]],
      angle: "168.7" },
  ];
  for (const { name, points, angle, ...view } of pictures) {
    const views = new Map([["wire-" + name, { desk: view, phone: view }]]);
    const failures = wireFolds(name, [points.map(p => new Vector3(...p))], views);
    assert.ok(failures.includes(name + " desk cable 1 waypoint 2 turns " + angle + " degrees"), failures.join("\n"));
  }
});
