import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group } from "three";
import { overlay, overlayShadow } from "./deck.js";
import { scaffold, scaffoldShadow } from "./scaffold.js";

const build = body => {
  const frame = new Group();
  body({ frame, joint() {} });
  frame.updateMatrixWorld(true);
  return frame;
};
const list = root => {
  const meshes = [];
  root.traverse(node => { if (node.isMesh) meshes.push({ faces: (node.geometry.index ?? node.geometry.attributes.position).count / 3, box: new Box3().setFromObject(node, true) }); });
  return meshes;
};

test("the deck is open toward the prow, where the ingress wire crosses it", () => {
  // Only the two covers stand on it there, and they are no higher than a step.
  const top = 0.12, open = list(build(overlay)).filter(({ box }) => box.min.x > 6 && Math.max(Math.abs(box.min.z), Math.abs(box.max.z)) < 5);
  assert.ok(open.length, "the covers are there");
  for (const { box } of open) assert.ok(box.max.y < top + 0.1, "something " + (box.max.y - top) + " m high stands at x " + box.min.x);
});

test("the shadows of the deck and the rack have their outlines in few faces", () => {
  for (const [body, plain] of [[overlay, overlayShadow], [scaffold, scaffoldShadow]]) {
    const [whole, shadow] = [body, plain].map(it => list(build(it))), bounds = meshes => meshes.reduce((all, { box }) => all.union(box), new Box3());
    for (const end of ["min", "max"]) assert.ok(bounds(whole)[end].distanceTo(bounds(shadow)[end]) < 0.5, body.name + " " + end);
    const count = meshes => meshes.reduce((sum, { faces }) => sum + faces, 0);
    assert.ok(count(shadow) < count(whole) / 2, body.name + " " + count(shadow) + " of " + count(whole));
  }
});
