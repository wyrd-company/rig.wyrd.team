import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { bankShadow, cabins } from "./rack.js";
import { scaffold } from "./scaffold.js";

const build = body => {
  const frame = new Group();
  body({ frame, joint() {} });
  frame.updateMatrixWorld(true);
  return frame;
};
const boxes = root => {
  const list = [];
  root.traverse(node => { if (node.isMesh) list.push({ node, box: new Box3().setFromObject(node, true) }); });
  return list;
};

test("the finished cabin is in the rack's post by 5 cm at one corner, and in nothing else of it", () => {
  const casting = build(cabins).getObjectByName("casting-sill-door-left"), into = new Set();
  // The car stands square in the rack, so the bounds of its boxes are the pieces
  // themselves. The skin is no box, and is flat and 5 cm clear beside the post.
  for (const a of boxes(casting.parent).filter(({ node }) => node.geometry.type === "BoxGeometry")) for (const b of boxes(build(scaffold)).filter(({ node }) => node.geometry.type === "BoxGeometry")) {
    const size = a.box.clone().intersect(b.box).getSize(new Vector3());
    if (Math.min(size.x, size.y, size.z) < 1e-6) continue;
    const post = b.box.getCenter(new Vector3());
    assert.deepEqual([post.x, post.z].map(v => +v.toFixed(3)), [4.7, -6.4], (a.node.name || "a piece") + " is in another part of the rack");
    assert.ok(size.z < 0.0501, (a.node.name || "a piece") + " is " + size.z + " m into the post");
    if (a.node.name) into.add(a.node.name);
  }
  assert.deepEqual([...into].sort(), ["casting-head-door-left", "casting-sill-door-left"]);
});

test("the bank's shadow has its outline in few faces", () => {
  const bank = build(cabins), shadow = build(bankShadow);
  const [a, b] = [bank, shadow].map(root => new Box3().setFromObject(root, true));
  for (const end of ["min", "max"]) assert.ok(a[end].distanceTo(b[end]) < 0.05, end + " " + a[end].distanceTo(b[end]));
  const faces = root => boxes(root).reduce((sum, { node: { geometry } }) => sum + (geometry.index ?? geometry.attributes.position).count / 3, 0);
  assert.ok(faces(shadow) < faces(bank) / 4, faces(shadow) + " of " + faces(bank));
});
