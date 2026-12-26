import assert from "node:assert/strict";
import test from "node:test";
import { OBB } from "three/addons/math/OBB.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

test("no two lantern lines touch, from the masthead light's gallery down to their hems", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  model.pose(rest);
  const { frame } = model.instances.get("lantern-lines")[0];
  // Each length is a square rope. Half a centimetre on every side of each holds
  // two of them a centimetre apart.
  const lengths = frame.children.filter(node => node.userData.line).map(node => {
    node.geometry.computeBoundingBox();
    const rope = new OBB().fromBox3(node.geometry.boundingBox);
    rope.halfSize.addScalar(0.005);
    return { name: node.name, line: node.userData.line, rope: rope.applyMatrix4(node.matrixWorld) };
  });
  assert.equal(lengths.length, 58);
  assert.equal(new Set(lengths.map(({ line }) => line)).size, 13);
  const touching = [];
  for (const [i, a] of lengths.entries()) for (const b of lengths.slice(i + 1))
    if (a.line !== b.line && a.rope.intersectsOBB(b.rope)) touching.push(`${a.line} and ${b.line} (${a.name}, ${b.name})`);
  assert.deepEqual(touching, []);
});
