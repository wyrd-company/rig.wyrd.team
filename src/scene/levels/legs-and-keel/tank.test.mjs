import assert from "node:assert/strict";
import test from "node:test";
import { apart } from "../../../../tests/scene/solid-geometry.js";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { motionPaths, pathPose } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

// The solids cases stand still. When the Rig walks, leg 03 lifts its knee and the
// tank toward the container on the crane's hook. They are nearest halfway through
// its swing, and a foot that lifts higher takes the knee into the container.
test("leg 03 and its tank pass under the hanging container when the leg swings", async t => {
  // Only the texture pixels need a canvas.
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const [tank] = model.instances.get("postgresql"), leg = tank.carrier, [container] = model.instances.get("new-cabin");
  const hangs = owner => { for (let at = owner; at; at = at.carrier) if (at === container) return true; return false; };
  for (let stride = 0.06; stride < 0.285; stride += 0.01) {
    model.pose(pathPose(motionPaths.walk, stride));
    const items = obstacles(model);
    const near = apart(items.filter(item => item.owner === tank || item.owner === leg), items.filter(item => hangs(item.owner)), 0.15);
    assert.equal(near, undefined, `at stride ${stride.toFixed(2)}, ${near?.point.toArray().map(x => x.toFixed(3))}`);
  }
});
