import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { corners } from "./cabin.solids.js";
import { crane } from "./crane.js";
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

test("no line of ink runs beside a lit pane, on a cabin or on the crane's cab", () => {
  for (const body of [cabins, crane]) {
    const root = build(body), panes = [], inked = [], point = new Vector3();
    root.traverse(node => {
      if (!node.isMesh) return;
      const { type, parameters } = node.geometry;
      if (node.material.isMeshBasicMaterial && type === "PlaneGeometry") panes.push({ node, w: parameters.width / 2, h: parameters.height / 2 });
      else if (!node.userData.plate && !node.material.isMeshBasicMaterial) inked.push(node);
    });
    // The side windows and the cab's have a frame. The doors stand on their own.
    const framed = panes.filter(({ w, h }) => Math.abs(w - 0.55) < 1e-6 && Math.abs(h - 0.35) < 1e-6 || w === 1);
    assert.ok(framed.length, body.name + " has framed windows");
    for (const { node, w, h } of framed) for (const mesh of inked) {
      const at = mesh.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        node.worldToLocal(point.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld));
        assert.ok(Math.abs(point.x) > w + 0.01 || Math.abs(point.y) > h + 0.01 || Math.abs(point.z) > 0.1, body.name + ": ink on a window's edge");
      }
    }
  }
});

test("the bank's shadow has its outline in few faces", () => {
  const bank = build(cabins), shadow = build(bankShadow);
  const [a, b] = [bank, shadow].map(root => new Box3().setFromObject(root, true));
  for (const end of ["min", "max"]) assert.ok(a[end].distanceTo(b[end]) < 0.05, end + " " + a[end].distanceTo(b[end]));
  const faces = root => boxes(root).reduce((sum, { node: { geometry } }) => sum + (geometry.index ?? geometry.attributes.position).count / 3, 0);
  assert.ok(faces(shadow) < faces(bank) / 4, faces(shadow) + " of " + faces(bank));
});
