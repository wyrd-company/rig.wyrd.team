import assert from "node:assert/strict";
import test from "node:test";
import { assemble } from "../../src/scene/assembly.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { withoutPixels } from "./paintless.js";
import { sideSwing } from "./side-swing.js";

// The clearance sweep runs the whole of it. These are the two nearest things.
test("the container's side is held clear through its swing, and the check can fail", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const only = slug => ["postgresql", "group-connection-strip"].includes(slug);
  const { failures, checked, byGap } = sideSwing(model, { only });
  assert.deepEqual(failures, []);
  assert.deepEqual(checked.sort(), ["beside group-connection-strip", "round postgresql"]);
  assert.deepEqual(byGap, ["beside group-connection-strip"]);
  // The strip is 2.4 cm off and the tank 2.9 m.
  const wider = sideSwing(model, { only, beside: 0.03, round: 3 }).failures;
  assert.ok(wider.some(f => f.name.startsWith("beside") && f.state === "hit"));
  assert.ok(wider.some(f => f.name.startsWith("round") && f.state === "hit"));
});
