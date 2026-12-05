import assert from "node:assert/strict";
import * as T from "three";
import { appendEdges, makeStrokeGeometry } from "../../../src/proof/edges.js";

const camera = new T.PerspectiveCamera(45, 1440 / 900, 0.5, 2400);
camera.position.set(4, 4, 8);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
function check(shape) {
  const ink = {
    start: [],
    end: [],
    left: [],
    right: [],
    part: [],
    runs: [],
    runCount: 0,
  };
  const transform = new T.Matrix4();
  appendEdges(shape, transform, ink, [1, 0, 0]);
  shape.computeBoundingSphere();
  const geometry = makeStrokeGeometry(ink, shape.boundingSphere);
  geometry.userData.select(transform, camera, 1440, 900);
  let rims = 0,
    folds = 0,
    longestFoldSegment = 0;
  const point = new T.Vector3(),
    end = new T.Vector3(),
    eye = new T.Vector3(),
    left = new T.Vector3(),
    right = new T.Vector3();
  const attrs = geometry.attributes;
  for (let i = 0; i < geometry.instanceCount; i++) {
    point.fromBufferAttribute(attrs.start, i);
    eye.subVectors(camera.position, point);
    left.fromBufferAttribute(attrs.left, i);
    right.fromBufferAttribute(attrs.right, i);
    if (left.dot(eye) > 0 !== right.dot(eye) > 0 || right.lengthSq() < 0.1) {
      rims++;
      continue;
    }
    folds++;
    point.project(camera);
    end.fromBufferAttribute(attrs.end, i).project(camera);
    longestFoldSegment = Math.max(
      longestFoldSegment,
      Math.hypot((end.x - point.x) * 720, (end.y - point.y) * 450),
    );
  }
  geometry.dispose();
  shape.dispose();
  return { rims, folds, longestFoldSegment };
}
const smallBox = check(new T.BoxGeometry(0.05, 0.05, 0.05));
const longBox = check(new T.BoxGeometry(1, 1, 1));
const smallRing = check(new T.CylinderGeometry(0.01, 0.01, 0.04, 64));
const roundRim = check(new T.CylinderGeometry(0.09, 0.09, 0.04, 64));
for (const result of [smallBox, longBox, smallRing, roundRim])
  assert.ok(result.rims > 0);
assert.equal(smallBox.folds, 0);
assert.equal(smallRing.folds, 0);
assert.ok(longBox.folds > 0);
assert.ok(roundRim.folds > 0 && roundRim.longestFoldSegment < 12);
console.log(
  JSON.stringify({ smallBox, longBox, smallRing, roundRim }, null, 2),
);
