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
  const linear = new Matrix3().setFromMatrix4(node.matrixWorld);
  return [...half(sorted), ...half(sorted.reverse())].map(({ x, y }) =>
    new Vector3(x, y, 0).applyMatrix3(linear));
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

// Apply A⁻¹ to the short displacement p − T. A full affine inverse instead
// evaluates A⁻¹p − A⁻¹T, which can erase a real gap before the encoding test.
export function localFrame(matrix) {
  const origin = new Vector3().setFromMatrixPosition(matrix);
  const linear = new Matrix3().setFromMatrix4(matrix), inverse = linear.clone().invert();
  return { origin, linear, inverse, point(p) { return p.clone().sub(origin).applyMatrix3(inverse); } };
}

function clearancePad(inverse, reach) {
  const e = inverse.elements;
  return new Vector3(...[0, 1, 2].map(i => reach * Math.hypot(e[i], e[i + 3], e[i + 6])));
}

export function surfaceIntervals(mesh, start, end, direction, profile, margin, reach, inspect) {
  const matrix = mesh.matrixWorld;
  // A collapsed casting still has painted triangles. Its local-space
  // inverse is meaningless, so prune using their transformed world bounds.
  const invertible = fullRank(matrix);
  const frame = localFrame(matrix), startDelta = start.clone().sub(frame.origin);
  const a = invertible ? frame.point(start) : startDelta;
  const b = invertible ? frame.point(end) : end.clone().sub(frame.origin);
  const collapsed = invertible ? undefined : new Matrix4().setFromMatrix3(frame.linear);
  const pad = invertible ? clearancePad(frame.inverse, reach) : new Vector3().setScalar(reach);
  const lineBox = new Box3().setFromPoints([a,b]);
  const ray = new Ray(a,b.clone().sub(a).normalize());
  const box = new Box3(), ranges = [];
  function possible(bounds) {
    box.copy(bounds);
    if (collapsed) box.applyMatrix4(collapsed);
    box.expandByVector(pad);
    return box.intersectsBox(lineBox) && ray.intersectsBox(box);
  }
  function visit(node) {
    if (!possible(node.box)) return;
    if (node.children) { node.children.forEach(visit); return; }
    for (const {triangle,box} of node.faces) {
      if (!possible(box)) continue;
      const vs = [triangle.a,triangle.b,triangle.c].map(v => v.clone().applyMatrix3(frame.linear).sub(startDelta));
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

// Prune using the local BVH, then measure Euclidean distance in world units.
function nearBoundary(geometry, frame, delta, p, distance) {
  const pad = clearancePad(frame.inverse, distance);
  const query = new Box3(p.clone().sub(pad), p.clone().add(pad));
  const nearest = new Vector3();
  function visit(node) {
    if (!node.box.intersectsBox(query)) return false;
    if (node.children) return node.children.some(visit);
    return node.faces.some(({ triangle, box }) => {
      if (!box.intersectsBox(query)) return false;
      const world = triangle.clone();
      for (const v of [world.a, world.b, world.c]) v.applyMatrix3(frame.linear);
      const gapSquared = world.closestPointToPoint(delta, nearest).distanceToSquared(delta);
      return !(gapSquared > distance * distance);
    });
  }
  return visit(treeFor(geometry));
}

// Use perpendicular probes in a rigid frame carried by the casting. A
// rotation shared with the socket must not change the classification.
const firstProbe = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
const secondProbe = firstProbe.clone().cross(new Vector3(Math.sqrt(5), -Math.sqrt(7), Math.sqrt(11))).normalize();
const probes = [firstProbe, secondProbe, firstProbe.clone().cross(secondProbe)];

function worldDiameter(mesh) {
  const size = mesh.geometry.boundingBox.getSize(new Vector3());
  const linear = new Matrix3().setFromMatrix4(mesh.matrixWorld);
  // The longest transformed box diagonal bounds every world-axis extent,
  // including under shear. It is invariant under a shared rigid rotation.
  let diameter = 0;
  for (const y of [-size.y, size.y]) for (const z of [-size.z, size.z])
    diameter = Math.max(diameter, new Vector3(size.x, y, z).applyMatrix3(linear).length());
  return diameter;
}

// Sum signed forward crossings over the entire oriented casting. A triangle whose
// bounds the ray visits can invalidate the vote even if intersection would
// round to a miss. Require |unit normal · unit direction| > 1e-6 in both
// spaces: ray/plane division then amplifies error by less than one million.
// A crossing within 1e-10 barycentric units of an edge is ambiguous too.
function probeWinding(geometry, ray, worldDirection, normalMatrix, radius) {
  let winding = 0;
  const normal = new Vector3(), hit = new Vector3(), bary = new Vector3();
  const padded = new Box3();
  function possible(box) { return ray.intersectsBox(padded.copy(box).expandByScalar(radius)); }
  function visit(node) {
    if (!possible(node.box)) return true;
    if (node.children) return node.children.every(visit);
    for (const { triangle, box } of node.faces) {
      if (!possible(box)) continue;
      triangle.getNormal(normal);
      if (!normal.lengthSq()) return false;
      const cosine = normal.dot(ray.direction);
      if (Math.abs(cosine) <= 1e-6 ||
          Math.abs(normal.clone().applyNormalMatrix(normalMatrix).dot(worldDirection)) <= 1e-6) return false;
      const t = normal.dot(hit.subVectors(triangle.a, ray.origin)) / cosine;
      // A ball of possible origins projects along this ray to a patch
      // of radius at most r / |cosine| in the plane. A barycentric
      // coordinate varies by at most that radius / its vertex altitude.
      const patch = radius / Math.abs(cosine);
      if (t < -patch) continue;
      ray.at(t, hit);
      if (!triangle.getBarycoord(hit, bary)) return false;
      const twiceArea = 2 * triangle.getArea();
      const { a, b, c } = triangle;
      const ex = 1e-10 + patch * b.distanceTo(c) / twiceArea;
      const ey = 1e-10 + patch * c.distanceTo(a) / twiceArea;
      const ez = 1e-10 + patch * a.distanceTo(b) / twiceArea;
      if (!Number.isFinite(t + ex + ey + ez + bary.x + bary.y + bary.z)) return false;
      if (bary.x < -ex || bary.y < -ey || bary.z < -ez) continue;
      if (t <= patch || bary.x <= ex || bary.y <= ey || bary.z <= ez) return false;
      winding += Math.sign(cosine); // exit +1, entry -1
    }
    return true;
  }
  return visit(treeFor(geometry)) ? winding : undefined;
}

// An expanded edge box and the plane containing its line and parallel
// to the ray provide independent separating tests. Avoid subtracting
// nearly equal squared distances at a near-tangent seam. When the two
// directions are almost parallel there is no reliable separating plane.
function nearWeldedSeam(ray, seams, radius) {
  if (!seams.length) return false;
  const box = new Box3(), normal = new Vector3(), offset = new Vector3();
  for (const [a, b] of seams) {
    const scale = ray.origin.length() + a.length() + b.length();
    const pad = radius + 64 * Number.EPSILON * scale;
    if (!ray.intersectsBox(box.setFromPoints([a, b]).expandByScalar(pad))) continue;
    if (a === b) return true;
    normal.subVectors(b, a).normalize().cross(ray.direction);
    const sine = normal.length();
    if (!(sine > 1e-6)) return true;
    if (!(Math.abs(offset.subVectors(a, ray.origin).dot(normal)) > pad * sine + 64 * Number.EPSILON * scale)) return true;
  }
  return false;
}

// Include world-coordinate uncertainty even when reconstruction is exact:
// the stored world point itself may already have lost low bits.
function pointRoundoff(point, frame, local, diameter) {
  // Each row's dot product can lose precision before cancellation. The
  // Frobenius norm times |local| bounds the norm of the absolute products,
  // including when the computed residual happens to be exactly zero.
  const products = Math.hypot(...frame.linear.elements) * local.length();
  return 64 * Number.EPSILON * (products + point.length() + frame.origin.length() + diameter);
}

// When drift is positive, certify the same result for every possible
// socket position in that world-space ball throughout the time interval.
export function interiorVote(mesh, topology, point, drift = 0) {
  const { geometry, tolerance, weldDisplacement } = topology;
  const matrix = mesh.matrixWorld;
  if (!fullRank(matrix)) return;
  const coordinates = localFrame(matrix), delta = point.clone().sub(coordinates.origin);
  const local = delta.clone().applyMatrix3(coordinates.inverse);
  const diameter = worldDiameter(mesh);
  // Every point of a triangle is a convex combination of its vertices.
  // Moving the vertices by at most weldDisplacement can move its whole
  // face by that far, including locations far from a seam.
  const guard = 1e-6 * Math.max(1, diameter) + weldDisplacement;
  const roundoff = pointRoundoff(point, coordinates, local, diameter) + local.clone().applyMatrix3(coordinates.linear).distanceTo(delta);
  const reach = drift + roundoff;
  if (!(roundoff < 1e-6) || nearBoundary(mesh.geometry, coordinates, delta, local, guard + reach) ||
      nearBoundary(geometry, coordinates, delta, local, guard + reach)) return;
  const x = new Vector3().setFromMatrixColumn(matrix, 0).normalize();
  const z = x.clone().cross(new Vector3().setFromMatrixColumn(matrix, 1)).normalize();
  const frame = new Matrix4().makeBasis(x, z.clone().cross(x), z);
  const normalMatrix = new Matrix3().getNormalMatrix(matrix);
  // Map the weld halo to world units with an upper bound on the largest
  // scale and back along with the motion ball. Only genuinely welded
  // edges and vertices need this extra clearance.
  const weldReach = tolerance * Math.hypot(...new Matrix3().setFromMatrix4(matrix).elements);
  const inverseNorm = Math.hypot(...coordinates.inverse.elements);
  const radius = reach * inverseNorm;
  const seamRadius = (reach + weldReach + weldDisplacement) * inverseNorm;
  let agreed;
  for (const probe of probes) {
    const direction = probe.clone().transformDirection(frame);
    const ray = new Ray(local, direction.clone().applyMatrix3(coordinates.inverse).normalize());
    if (nearWeldedSeam(ray, topology.seams, seamRadius)) return;
    const vote = probeWinding(geometry, ray, direction, normalMatrix, radius);
    if (vote === undefined || (agreed !== undefined && vote !== agreed)) return;
    agreed = vote;
  }
  return agreed === 1 ? "inside" : "outside";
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
  const frame = localFrame(mesh.matrixWorld), delta = worldPoint.clone().sub(frame.origin);
  const local = delta.clone().applyMatrix3(frame.inverse);
  let pin = local, stepBound = Infinity;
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
    const movement = pin.clone().sub(local).applyMatrix3(frame.linear).length();
    stepBound = local.toArray().reduce((sum, x, axis) => {
      const step = 2 ** Math.max(-149, Math.floor(Math.log2(Math.abs(x))) - 23);
      return sum + step * new Vector3().setFromMatrixColumn(mesh.matrixWorld, axis).length();
    }, 0);
    if (!(movement < 1e-6 && movement <= stepBound)) return false;
  }
  const residual = pin.clone().applyMatrix3(frame.linear).distanceTo(delta);
  if (!(residual <= stepBound && residual + pointRoundoff(worldPoint, frame, pin, worldDiameter(mesh)) < 1e-6)) return false;
  function visit(node) {
    if (!node.box.containsPoint(pin)) return false;
    if (node.children) return node.children.some(visit);
    return node.faces.some(({ triangle, box, index }) =>
      shells[index] >= 0 && box.containsPoint(pin) && onTriangle(triangle, pin));
  }
  return visit(treeFor(geometry));
}
