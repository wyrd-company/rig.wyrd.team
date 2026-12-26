import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { corners } from "./cabin.solids.js";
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

test("each cabin is in the rack's posts by 5 cm at most, and in nothing else of it", () => {
  // The cars stand square in the rack, so the bounds of their boxes are the pieces
  // themselves. What is no box, the skins and frames of a cabin and the stairs and
  // the rods of the rack, is held apart by the solids' cases.
  const plain = root => boxes(root).filter(({ node }) => node.geometry.type === "BoxGeometry");
  const rack = plain(build(scaffold)), held = new Map();
  for (const car of build(cabins).children) for (const a of plain(car)) for (const b of rack) {
    const size = a.box.clone().intersect(b.box).getSize(new Vector3());
    if (Math.min(size.x, size.y, size.z) < 1e-6) continue;
    const post = b.box.getSize(new Vector3()), what = car.name + "'s " + (a.node.name || "piece");
    assert.ok(post.y > 12 && size.z < 0.0501, what + " is " + size.z + " m into a piece " + post.y + " m high");
    if (a.node.name) held.set(car.name, (held.get(car.name) ?? new Set()).add(a.node.name));
  }
  assert.deepEqual([...held.keys()].sort(), corners.map(([n]) => "cabin-" + n).sort());
  for (const [n, corner] of corners) for (const name of ["sill", "head"])
    assert.ok(held.get("cabin-" + n).has(`casting-${name}-${corner}`), `cabin ${n} is not held by its ${name}, ${corner}`);
});

test("the bank's shadow has its outline in few faces", () => {
  const bank = build(cabins), shadow = build(bankShadow);
  const [a, b] = [bank, shadow].map(root => new Box3().setFromObject(root, true));
  for (const end of ["min", "max"]) assert.ok(a[end].distanceTo(b[end]) < 0.05, end + " " + a[end].distanceTo(b[end]));
  const faces = root => boxes(root).reduce((sum, { node: { geometry } }) => sum + (geometry.index ?? geometry.attributes.position).count / 3, 0);
  assert.ok(faces(shadow) < faces(bank) / 4, faces(shadow) + " of " + faces(bank));
});
