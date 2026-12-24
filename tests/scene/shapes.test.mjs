// The shapes more than one level uses, held to the counts in design/briefs/finish-rules.md.
import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { C } from "../../src/proof/primitives.js";
import { bolts, handwheel, hatch, louvre } from "../../src/scene/shapes.js";

function triangles(build) {
  const parent = new Group();
  build(parent);
  let count = 0;
  parent.traverse(node => {
    if (node.isMesh) count += (node.geometry.index ?? node.geometry.attributes.position).count / 3;
  });
  return count;
}

test("each shape has the triangles it is allowed", () => {
  const points = [[0, 0, 0], [1, 0, 0], [2, 0, 0]];
  assert.equal(triangles(p => bolts(p, points, 0.2, C.dark, [0, 1, 0])), 3 * 16);
  assert.equal(triangles(p => bolts(p, points, 0.1, C.dark, [0, 1, 0], { laid: true })), 3 * 4);
  assert.equal(triangles(p => louvre(p, 0.8, 0.6, 5, C.bone, 0, 0, 0)), 12 + 5 * 8);
  assert.equal(triangles(p => hatch(p, 0.7, 0.9, C.bone, 0, 0, 0)), 48);
  assert.deepEqual([3, 4, 5].map(n => triangles(p => handwheel(p, 0.5, n, C.brass, 0, 0, 0))), [300, 308, 316]);
});

test("bolts face the way they are fixed", () => {
  const parent = new Group();
  const heads = bolts(parent, [[1, 2, 3]], 0.2, C.dark, [0, -1, 0]);
  heads.geometry.computeBoundingBox();
  assert.ok(Math.abs(heads.geometry.boundingBox.min.y - 1.9) < 1e-6, "a head stands half its size off the surface");
  assert.ok(!heads.userData.plate);
  assert.ok(heads.userData.flats, "the finish table is told the six sides are meant");
  assert.ok(bolts(parent, [[0, 0, 0]], 0.1, C.dark, [0, 0, 1], { laid: true }).userData.plate, "a laid bolt is paint, with no ink");
});
