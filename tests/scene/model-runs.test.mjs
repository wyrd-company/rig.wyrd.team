import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { maxModelBends, modelCrossings } from "./model-runs.js";

test("each Model Exchanges run has at most four bends, including numbered fittings", async () => {
  const { cables } = (await sceneDefinitions()).routes.get("model-exchanges");
  assert.equal(cables.length, 2);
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
