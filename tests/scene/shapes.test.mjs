// The shapes more than one level uses, held to the counts in design/briefs/finish-rules.md.
import assert from "node:assert/strict";
import test from "node:test";
import { Group, Matrix4, PerspectiveCamera, Sphere, Vector3 } from "three";
import { appendEdges, makeStrokeGeometry } from "../../src/proof/edges.js";
import { C } from "../../src/proof/primitives.js";
import { cameraOrbit } from "../../src/scene/camera.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { block, bolts, handwheel, hatch, louvre } from "../../src/scene/shapes.js";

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
  assert.equal(triangles(p => block(p, 2.3, 1.7, 2.3, C.bone, 0, 0, 0, { cut: 0.1 })), 28);
  assert.equal(triangles(p => bolts(p, points, 0.2, C.dark, [0, 1, 0])), 3 * 16);
  assert.equal(triangles(p => bolts(p, points, 0.1, C.dark, [0, 1, 0], { laid: true })), 3 * 4);
  assert.equal(triangles(p => louvre(p, 0.8, 0.6, 5, C.bone, 0, 0, 0)), 12 + 5 * 8);
  assert.equal(triangles(p => hatch(p, 0.7, 0.9, C.bone, 0, 0, 0)), 48);
  assert.deepEqual([3, 4, 5].map(n => triangles(p => handwheel(p, 0.5, n, C.brass, 0, 0, 0))), [300, 308, 316]);
});

test("bolts and handwheels face the way they are fixed", () => {
  const parent = new Group();
  const heads = bolts(parent, [[1, 2, 3]], 0.2, C.dark, [0, -1, 0]);
  heads.geometry.computeBoundingBox();
  assert.ok(Math.abs(heads.geometry.boundingBox.min.y - 1.9) < 1e-6, "a head stands half its size off the surface");
  assert.ok(!heads.userData.plate);
  assert.ok(heads.userData.flats, "the finish table is told the six sides are meant");
  assert.ok(bolts(parent, [[0, 0, 0]], 0.1, C.dark, [0, 0, 1], { laid: true }).userData.plate, "a laid bolt is paint, with no ink");
});

function inkOf(geometry) {
  const ink = { start: [], end: [], left: [], right: [], part: [], runs: [], runCount: 0 };
  appendEdges(geometry, new Matrix4(), ink, [1, 0, 0]);
  return ink;
}

// The strokes the renderer selects, as leg 03's own view would draw a block at its target.
const orbit = cameraOrbit((await sceneDefinitions()).views, "desk", "leg03");
function doubled(geometry, yaw, elevation) {
  const [width, height] = [1920, 1200], camera = new PerspectiveCamera(orbit.fov, width / height, 0.5, 2400);
  const [az, el] = [yaw, elevation].map(degrees => degrees * Math.PI / 180);
  camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(orbit.distance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const strokes = makeStrokeGeometry(inkOf(geometry), new Sphere(new Vector3(), 5));
  strokes.userData.select(new Matrix4(), camera, width, height);
  const { start, end, left, right } = strokes.attributes, drawn = [];
  assert.ok(strokes.instanceCount > 0);
  for (let i = 0; i < strokes.instanceCount; i++) {
    const [a, b, l, r] = [start, end, left, right].map(attribute => new Vector3().fromBufferAttribute(attribute, i));
    const eye = camera.position.clone().sub(a);
    const [p, q] = [a, b].map(v => v.clone().project(camera)).map(v => [v.x * width / 2, v.y * height / 2]);
    drawn.push({
      rim: l.dot(eye) > 0 !== r.dot(eye) > 0, length: Math.hypot(p[0] - q[0], p[1] - q[1]),
      middle: a.clone().add(b).divideScalar(2), along: b.clone().sub(a).normalize(),
    });
  }
  // The two edges of one strip run the same way and are a cut apart.
  return drawn.filter(edge => edge.rim && edge.length >= 12 && drawn.some(other =>
    other !== edge && Math.abs(other.along.dot(edge.along)) > 0.99 && other.middle.distanceTo(edge.middle) < 0.2));
}
const bevelled = line => block(new Group(), 2.3, 1.7, 2.3, C.bone, 0, 0, 0, { cut: 0.1, line }).geometry;

test("a block's inside edges are twelve long runs", () => {
  const ink = inkOf(bevelled()), lengths = new Map();
  for (const [i, run] of ink.runs.entries()) {
    if (run < 0) continue;
    const [a, b] = [ink.start, ink.end].map(list => new Vector3().fromArray(list, i * 3));
    lengths.set(run, (lengths.get(run) ?? 0) + a.distanceTo(b));
  }
  assert.equal(lengths.size, 12);
  for (const length of lengths.values()) assert.ok(length > 1.4, "a run of " + length + " m");
});

test("no outline of a block is drawn twice from square-on to 45 degrees round, or from 15 below to 30 above", () => {
  for (let yaw = -45; yaw <= 45; yaw += 5)
    for (let elevation = -15; elevation <= 30; elevation += 5)
      assert.equal(doubled(bevelled(), yaw, elevation).length, 0, `yaw ${yaw}, elevation ${elevation}`);
});

test("a block whose front carries the line is drawn twice, so the front gives up more", () => {
  assert.ok(doubled(bevelled(["front"]), 0, 0).length);
});
