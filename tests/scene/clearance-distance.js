// A cable sweeps a point; a painted span sweeps its end polygon. Find the
// interval along the sweep within the given world-space distance of a triangle.
import { Box3, Matrix3, Matrix4, Ray, Triangle, Vector3 } from "three";

import { fullRank, positionStorage } from "./closed-shells.js";

const epsilon = 1e-8;
const geometryTrees = new WeakMap();

function partition(faces) {
  const box = new Box3();
  for (const face of faces) box.union(face.box);
  if (faces.length <= 12) return { box, faces };
  const size = box.getSize(new Vector3());
  const axis = size.x > size.y && size.x > size.z ? "x" : size.y > size.z ? "y" : "z";
  faces.sort((a, b) => a.box.min[axis] + a.box.max[axis] - b.box.min[axis] - b.box.max[axis]);
  const mid = Math.floor(faces.length / 2);
  return { box, children: [partition(faces.slice(0, mid)), partition(faces.slice(mid))] };
}

function treeFor(geometry) {
  if (geometryTrees.has(geometry)) return geometryTrees.get(geometry);
  const pos = geometry.attributes.position, index = geometry.index;
  const vertex = i => new Vector3().fromBufferAttribute(pos, index ? index.getX(i) : i);
  const faces = [];
  for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
    const triangle = new Triangle(vertex(i), vertex(i + 1), vertex(i + 2));
    faces.push({ triangle, index: i / 3, box: new Box3().setFromPoints([triangle.a, triangle.b, triangle.c]) });
  }
  const tree = partition(faces);
  geometryTrees.set(geometry, tree);
  return tree;
}

// All current fitted spans are straight extrusions along local Z. Read the
// actual cap, preserving rectangular corners and polygonal cylinder sides.
export function spanProfile(node) {
  if (!node) return [];
  const pos = node.geometry.attributes.position;
  const bounds = node.geometry.boundingBox ?? (node.geometry.computeBoundingBox(), node.geometry.boundingBox);
  const ends = [new Map(), new Map()];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const end = Math.abs(z - bounds.min.z) < 1e-6 ? 0 : Math.abs(z - bounds.max.z) < 1e-6 ? 1 : -1;
    if (end < 0) throw Error("Clearance needs a straight span with matching end caps");
    ends[end].set(x + "," + y, { x, y });
  }
  if ([...ends[0].keys()].some(k => !ends[1].has(k)) || ends[0].size !== ends[1].size)
    throw Error("Clearance needs matching span end caps");
  const sorted = [...ends[0].values()].sort((a, b) => a.x - b.x || a.y - b.y);
  function half(points) {
    const out = [];
    for (const p of points) {
      while (out.length >= 2) {
        const a = out.at(-2), b = out.at(-1);
        if ((b.x-a.x)*(p.y-a.y) - (b.y-a.y)*(p.x-a.x) > epsilon) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  }
  const origin = new Vector3().applyMatrix4(node.matrixWorld);
  return [...half(sorted), ...half(sorted.reverse())].map(({ x, y }) =>
    new Vector3(x, y, 0).applyMatrix4(node.matrixWorld).sub(origin));
}

// Clip an infinite line against n·p <= bound.
function clip(range, origin, speed, bound) {
  if (Math.abs(speed) < 1e-12) return origin <= bound + epsilon;
  const t = (bound - origin) / speed;
  if (speed > 0) range[1] = Math.min(range[1], t);
  else range[0] = Math.max(range[0], t);
  return range[0] <= range[1] + epsilon;
}

function quadratic(range, x, velocity, radius) {
  const a = velocity.lengthSq(), b = x.dot(velocity), c = x.lengthSq() - radius * radius;
  if (a < 1e-16) return c <= epsilon * epsilon;
  const disc = b * b - a * c;
  if (disc < 0) return false;
  const d = Math.sqrt(disc);
  range[0] = Math.max(range[0], (-b - d) / a);
  range[1] = Math.min(range[1], (-b + d) / a);
  return range[0] <= range[1];
}

function paddedFace(a, b, c, dir, radius, include) {
  // Coordinates are relative to the sweep origin. The Euclidean
  // neighbourhood is a face prism, three finite cylinders and vertex balls.
  const vertices = [a,b,c];
  const normal = new Triangle(a,b,c).getNormal(new Vector3());
  const face = [-Infinity, Infinity];
  let inside = normal.lengthSq() > 0 &&
    clip(face, -normal.dot(a), normal.dot(dir), radius) &&
    clip(face, normal.dot(a), -normal.dot(dir), radius);
  for (let i = 0; i < 3; i++) {
    const v = vertices[i], end = vertices[(i+1)%3], edge = end.clone().sub(v);
    const length = edge.length(), x = v.clone().negate();
    const ball = [-Infinity, Infinity];
    if (quadratic(ball, x, dir, radius)) include(ball);
    if (!length) continue;
    edge.divideScalar(length);
    const outward = edge.clone().cross(normal);
    inside &&= clip(face, outward.dot(x), outward.dot(dir), 0);
    const tube = [-Infinity, Infinity];
    const u = x.dot(edge), du = dir.dot(edge);
    if (clip(tube, -u, -du, 0) && clip(tube, u, du, length) &&
        quadratic(tube, x.addScaledVector(edge,-u), dir.clone().addScaledVector(edge,-du), radius))
      include(tube);
  }
  if (inside) include(face);
}

function sweepTriangle(vertices, profile, direction, margin) {
  const range = [Infinity, -Infinity];
  function include([lo,hi]) {
    range[0] = Math.min(lo, range[0]);
    range[1] = Math.max(hi, range[1]);
  }
  if (!profile.length) paddedFace(...vertices, direction, margin, include);
  else {
    // The Minkowski difference of the triangle and the convex section is
    // convex. Its boundary consists of translated faces and edge pairs;
    // the outermost hits therefore bound one interval, including its inside.
    const corners = profile.map(p => vertices.map(v => v.clone().sub(p)));
    for (const cap of corners) paddedFace(...cap, direction, margin, include);
    for (let i = 0; i < 3; i++) {
      for (let k = 1; k+1 < corners.length; k++)
        paddedFace(corners[0][i], corners[k][i], corners[k+1][i], direction, margin, include);
      for (let k = 0; k < corners.length; k++) {
        const a = corners[k], b = corners[(k+1)%corners.length], j = (i+1)%3;
        paddedFace(a[i],a[j],b[i],direction,margin,include);
        paddedFace(a[j],b[j],b[i],direction,margin,include);
      }
    }
  }
  return range;
}

export function surfaceIntervals(mesh, start, end, direction, profile, margin, reach, inspect) {
  const matrix = mesh.matrixWorld;
  // A collapsed casting still has painted triangles. Its local-space
  // inverse is meaningless, so prune using their transformed world bounds.
  const invertible = fullRank(matrix);
  const inverse = invertible ? new Matrix4().copy(matrix).invert() : new Matrix4();
  const a = start.clone().applyMatrix4(inverse), b = end.clone().applyMatrix4(inverse);
  const m = inverse.elements;
  const pad = new Vector3(...[0,1,2].map(i => reach * Math.hypot(m[i],m[i+4],m[i+8])));
  const lineBox = new Box3().setFromPoints([a,b]);
  const ray = new Ray(a,b.clone().sub(a).normalize());
  const box = new Box3(), ranges = [];
  function possible(bounds) {
    box.copy(bounds);
    if (!invertible) box.applyMatrix4(matrix);
    box.expandByVector(pad);
    return box.intersectsBox(lineBox) && ray.intersectsBox(box);
  }
  function visit(node) {
    if (!possible(node.box)) return;
    if (node.children) { node.children.forEach(visit); return; }
    for (const {triangle,box} of node.faces) {
      if (!possible(box)) continue;
      const vs = [triangle.a,triangle.b,triangle.c].map(v => v.clone().applyMatrix4(matrix).sub(start));
      const range = sweepTriangle(vs,profile,direction,margin);
      if (range[0] <= range[1]) {
        ranges.push(range);
        inspect?.(range, radius => sweepTriangle(vs, profile, direction, radius), vs);
      }
    }
  }
  visit(treeFor(mesh.geometry));
  return ranges;
}

// A socket can change containment rank only by reaching a boundary.
// Walk the same local BVH and measure candidate triangle distances in world units.
export function nearBoundary(mesh, geometry, point, distance) {
  if (!fullRank(mesh.matrixWorld)) return true; // never certify an invariant seat from a singular inverse
  const inverse = new Matrix4().copy(mesh.matrixWorld).invert();
  const p = point.clone().applyMatrix4(inverse), e = inverse.elements;
  const pad = new Vector3(...[0, 1, 2].map(i => distance * Math.hypot(e[i], e[i + 4], e[i + 8])));
  const query = new Box3(p.clone().sub(pad), p.clone().add(pad));
  const nearest = new Vector3();
  function visit(node) {
    if (!node.box.intersectsBox(query)) return false;
    if (node.children) return node.children.some(visit);
    return node.faces.some(({ triangle, box }) => {
      if (!box.intersectsBox(query)) return false;
      const world = triangle.clone();
      for (const v of [world.a, world.b, world.c]) v.applyMatrix4(mesh.matrixWorld);
      return world.closestPointToPoint(point, nearest).distanceToSquared(point) <= distance * distance;
    });
  }
  return visit(treeFor(geometry));
}

// Bit-exact orientation for the few closed triangles whose local bounds
// contain an encoded face pin. Every finite binary64 is an integer multiple
// of 2^-1074. Using those units makes coplanarity and the three edge signs
// exact even at a shared edge or on a nearly axis-aligned triangle.
const bits = new DataView(new ArrayBuffer(8));
function binaryInteger(value) {
  bits.setFloat64(0, value);
  const word = bits.getBigUint64(0);
  const exponent = Number((word >> 52n) & 0x7ffn);
  const mantissa = (word & ((1n << 52n) - 1n)) + (exponent ? 1n << 52n : 0n);
  return (value < 0 ? -mantissa : mantissa) << BigInt(Math.max(0, exponent - 1));
}

function onTriangle(triangle, point) {
  const [a, b, c, p] = [triangle.a, triangle.b, triangle.c, point].map(v => v.toArray().map(binaryInteger));
  const sub = (u, v) => u.map((x, i) => x - v[i]);
  const cross = (u, v) => [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
  const dot = (u, v) => u[0]*v[0] + u[1]*v[1] + u[2]*v[2];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), normal = cross(ab, ac);
  if (normal.every(x => x === 0n) || dot(normal, ap) !== 0n) return false;
  return dot(cross(ab, ap), normal) >= 0n &&
    dot(cross(sub(c, b), sub(p, b)), normal) >= 0n && dot(cross(ap, ac), normal) >= 0n;
}

export function touchesSocketFace(mesh, geometry, shells, worldPoint) {
  const local = mesh.worldToLocal(worldPoint.clone());
  let pin = local;
  // The paint owns the encoding even when containment added cap triangles.
  const Storage = positionStorage(mesh.geometry.attributes.position);
  if (!Storage) return false;
  if (Storage === Float32Array) {
    const encoded = local.toArray().map(Math.fround);
    if (!encoded.every(Number.isFinite)) return false;
    pin = new Vector3(...encoded);
    // A normal Float32 coordinate of binary exponent e has spacing 2^(e-23).
    // Subnormals have spacing 2^-149. Each column of the world transform
    // maps that axis's step into metres. Their summed lengths bound one
    // step on every axis; also reject movements of a micrometre or more.
    const linear = new Matrix3().setFromMatrix4(mesh.matrixWorld);
    const movement = pin.clone().sub(local).applyMatrix3(linear).length();
    const stepBound = local.toArray().reduce((sum, x, axis) => {
      const step = 2 ** Math.max(-149, Math.floor(Math.log2(Math.abs(x))) - 23);
      return sum + step * new Vector3().setFromMatrixColumn(mesh.matrixWorld, axis).length();
    }, 0);
    if (movement >= 1e-6 || movement > stepBound) return false;
  }
  function visit(node) {
    if (!node.box.containsPoint(pin)) return false;
    if (node.children) return node.children.some(visit);
    return node.faces.some(({ triangle, box, index }) =>
      shells[index] >= 0 && box.containsPoint(pin) && onTriangle(triangle, pin));
  }
  return visit(treeFor(geometry));
}
