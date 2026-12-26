import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Matrix4 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

/** The box round everything under a root, in the root's own space. */
function extent(root) {
  root.updateWorldMatrix(true, true);
  const home = root.matrixWorld.clone().invert(), box = new Box3();
  root.traverse(({ isMesh, geometry, matrixWorld }) => {
    if (!isMesh) return;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox.clone().applyMatrix4(new Matrix4().multiplyMatrices(home, matrixWorld)));
  });
  return box;
}

// A shadow is built in a frame of its own, away from the part's place.
test("no rack, tool, extension or hoist casts a shadow past its own body", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  let checked = 0;
  for (const { part, frame } of [...model.instances.values()].flat()) {
    if (!["rack", "tool", "extension", "hoist"].includes(part.kind)) continue;
    const body = extent(frame).expandByScalar(0.001);
    assert.ok(body.containsBox(extent(model.shadows.get(frame))), part.slug);
    checked++;
  }
  assert.equal(checked, 54);
});
