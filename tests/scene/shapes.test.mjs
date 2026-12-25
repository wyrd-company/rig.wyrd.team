// The shapes more than one level uses, held to the counts in design/briefs/finish-rules.md.
import assert from "node:assert/strict";
import test from "node:test";
import { Group, Matrix4, Vector3 } from "three";
import { appendEdges } from "../../src/proof/edges.js";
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
  assert.equal(triangles(p => louvre(p, 0.8, 0.6, 5, C.bone, 0, 0, 0)), 24 + 5 * 4);
  assert.equal(triangles(p => hatch(p, 0.7, 0.9, C.bone, 0, 0, 0)), 48);
  assert.deepEqual([3, 4, 5].map(n => triangles(p => handwheel(p, 0.5, n, C.brass, 0, 0, 0))), [300, 308, 316]);
});

/** A mesh's corners in the frame of the group it was built in. */
function corners(mesh, root) {
  root.updateMatrixWorld(true);
  const at = mesh.geometry.attributes.position, index = mesh.geometry.index?.array ?? Array.from({ length: at.count }, (_, i) => i);
  return [...new Set(index)].map(i => new Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld));
}
const close = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, not ${b}`);
const span = (points, axis) => Math.max(...points.map(p => p[axis])) - Math.min(...points.map(p => p[axis]));

test("bolts have the size they are given and face the way they are fixed", () => {
  const parent = new Group();
  for (const laid of [false, true]) {
    const mesh = bolts(parent, [[1, 2, 3]], 0.2, C.dark, [0, -1, 0], { laid }), points = corners(mesh, parent);
    close(span(points, "z"), 0.2, "across the flats");
    close(span(points, "x"), 0.4 / Math.sqrt(3), "across the corners");
    close(Math.min(...points.map(p => p.y)), laid ? 1.99 : 1.9, "how far a head stands off");
    assert.ok(mesh.userData.flats, "the finish table is told the six sides are meant");
    assert.equal(Boolean(mesh.userData.plate), laid, "a laid bolt is paint, with no ink");
  }
});

test("a louvre's slats run into the sides of its frame, behind its front", () => {
  const parent = new Group(), points = corners(louvre(parent, 0.8, 0.6, 5, C.bone, 0, 0, 0), parent);
  const [back, front] = [Math.min, Math.max].map(pick => pick(...points.map(p => p.z)));
  const sides = points.filter(p => p.z === front).map(p => Math.abs(p.x));
  // The frame has corners at its front and its back alone, so the rest are the slats' lips.
  const lips = points.filter(p => p.z > back && p.z < front);
  assert.equal(new Set(lips.map(p => p.y)).size, 5);
  for (const { x } of lips)
    assert.ok(Math.abs(x) > Math.min(...sides) + 0.01 && Math.abs(x) < Math.max(...sides) - 0.01, `a slat ends at ${x}`);
});

test("a hatch's door stands 5 cm proud, and its ironwork prouder", () => {
  const parent = new Group(), [door, ...iron] = hatch(parent, 0.7, 0.9, C.bone, 0, 0, 0).children;
  const proud = mesh => Math.max(...corners(mesh, parent).map(p => p.z));
  close(span(corners(door, parent), "x"), 0.7, "the door's width");
  close(proud(door), 0.05, "the door");
  assert.equal(iron.length, 3);
  for (const piece of iron) assert.ok(proud(piece) >= 0.07, "ironwork is 2 cm off the door or more");
});

for (const count of [3, 4, 5]) test(`a handwheel's ${count} spokes stand evenly from its hub to its rim`, () => {
  const parent = new Group(), r = 0.5, radius = p => Math.hypot(p.x, p.y);
  const [rim, hub, ...spokes] = handwheel(parent, r, count, C.brass, 0, 0, 0).children.map(mesh => corners(mesh, parent));
  close(Math.max(...rim.map(radius)), r, "the rim");
  const inner = Math.min(...rim.map(radius)), hubRadius = Math.max(...hub.map(radius)), rimSide = rim.filter(p => Math.abs(radius(p) - inner) < 1e-6);
  const angles = spokes.map(points => {
    const middle = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
    const along = new Vector3(middle.x, middle.y, 0).normalize(), reach = points.map(p => p.dot(along));
    assert.ok(Math.min(...reach) < hubRadius * Math.cos(Math.PI / 12), "it starts inside the hub");
    assert.ok(Math.max(...reach) > inner && Math.max(...points.map(radius)) < r, "it ends inside the rim");
    for (const pick of [Math.min, Math.max]) {
      const z = pick(...points.map(p => p.z));
      assert.ok(z > Math.min(...rimSide.map(p => p.z)) && z < Math.max(...rimSide.map(p => p.z)), "it is no thicker than the rim's side");
      assert.ok(z < Math.max(...hub.map(p => p.z)), "the hub stands before it");
    }
    return Math.atan2(along.y, along.x);
  });
  assert.equal(angles.length, count);
  const turns = angles.map(a => (a - angles[0] + 4 * Math.PI + 1e-9) % (2 * Math.PI)).sort((a, b) => a - b);
  turns.forEach((turn, i) => assert.ok(Math.abs(turn - i * 2 * Math.PI / count) < 1e-6, `spokes at ${turns}`));
});

test("a handwheel's rim is smooth to the front, and has a line at its two back edges alone", () => {
  const parent = new Group(), rim = handwheel(parent, 0.5, 3, C.brass, 0, 0, 0).children[0];
  const { position, normal } = rim.geometry.attributes, back = Math.min(...corners(rim, parent).map(p => p.z)) - rim.position.z;
  const normals = new Map();
  for (let i = 0; i < position.count; i++) {
    const at = new Vector3().fromBufferAttribute(position, i), n = new Vector3().fromBufferAttribute(normal, i);
    if (Math.abs(at.z - back) < 1e-6) continue;
    const key = at.toArray().map(v => Math.round(v * 1e4)).join(), first = normals.get(key);
    if (first) assert.ok(first.dot(n) > 0.9999, "two bands meet at " + key);
    else normals.set(key, n);
  }
  assert.equal(normals.size, 4 * 20);
  const ink = { start: [], end: [], left: [], right: [], part: [], runs: [], runCount: 0 };
  appendEdges(rim.geometry, new Matrix4(), ink, [1, 0, 0]);
  const hard = ink.runs.flatMap((run, i) => run < 0 ? [] : [ink.start[3 * i + 2]]);
  assert.equal(hard.length, 2 * 20);
  for (const z of hard) close(z, back, "a hard edge");
});
