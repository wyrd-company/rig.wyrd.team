import { BufferAttribute, BufferGeometry, Vector3 } from "three";

// Three.js splits vertices at material, UV and normal seams. Reconnect the
// triangles into individual shells before counting a ray's entries and exits.
// Authored seams duplicate vertices. sin(2π) introduces double-precision
// residue even in Float32 attributes. Allow only this arithmetic residue,
// with the resulting world displacement independently capped at one nm.
const resolutions = new WeakMap();
function resolution(geometry) {
  if (!resolutions.has(geometry)) {
    geometry.computeBoundingBox();
    const size = geometry.boundingBox.getSize(new Vector3());
    resolutions.set(geometry, size.multiplyScalar(32 * Number.EPSILON));
  }
  return resolutions.get(geometry);
}

export function weldable(mesh) {
  return resolution(mesh.geometry).length() * Math.sqrt(3) * mesh.matrixWorld.getMaxScaleOnAxis() <= 1e-9;
}

function vertexKeys(geometry, weld) {
  const pos = geometry.attributes.position;
  const unit = weld ? resolution(geometry).toArray() : [0, 0, 0];
  return Array.from({ length: pos.count }, (_, i) =>
    [pos.getX(i), pos.getY(i), pos.getZ(i)].map((x, axis) => unit[axis] ? Math.round(x / unit[axis]) : x).join(","));
}

const welded = new WeakMap(), exact = new WeakMap();
export function closedShells(geometry, weld = true) {
  const cached = weld ? welded : exact;
  if (cached.has(geometry)) return cached.get(geometry);
  const { position } = geometry.attributes, index = geometry.index;
  const count = (index?.count ?? position.count) / 3;
  const parent = Array.from({ length: count }, (_, i) => i);
  function root(i) {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  const corners = vertexKeys(geometry, weld);
  const edges = new Map(), open = new Set();
  for (let face = 0; face < count; face++) {
    const ids = [0, 1, 2].map(j => corners[index ? index.getX(face * 3 + j) : face * 3 + j]);
    if (new Set(ids).size < 3) continue;
    for (let j = 0; j < 3; j++) {
      const a = ids[j], b = ids[(j + 1) % 3], key = a < b ? a + "/" + b : b + "/" + a;
      if (!edges.has(key)) edges.set(key, [[], []]);
      edges.get(key)[Number(a > b)].push(face);
    }
  }
  // Unambiguous seams first. At coincident seams prefer another face of
  // the same connected surface, then source order for duplicate surfaces.
  for (const [a, b] of edges.values())
    if (a.length === 1 && b.length === 1) parent[root(a[0])] = root(b[0]);
  for (const [a, b] of edges.values()) {
    if (a.length === 1 && b.length === 1) continue;
    const remaining = b.slice();
    for (const face of a) {
      if (!remaining.length) { open.add(face); continue; }
      let target = remaining.findIndex(f => root(f) === root(face));
      if (target < 0) target = remaining.reduce((best, f, i) =>
        Math.abs(f - face) < Math.abs(remaining[best] - face) ? i : best, 0);
      parent[root(face)] = root(remaining.splice(target, 1)[0]);
    }
    for (const f of remaining) open.add(f);
  }
  const incomplete = new Set([...open].map(root));
  // A two-sided sheet can have paired manifold edges and still enclose no
  // volume. Sum signed tetrahedra relative to a vertex of each shell, so
  // translation from the model origin does not affect the error bound.
  const volumes = new Map();
  const vertices = Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i));
  for (let face = 0; face < count; face++) {
    const shell = root(face);
    if (incomplete.has(shell)) continue;
    const [a, b, c] = [0, 1, 2].map(j => vertices[index ? index.getX(3 * face + j) : 3 * face + j]);
    if (!volumes.has(shell)) volumes.set(shell, { origin: a, sum: 0, magnitude: 0, faces: 0 });
    const v = volumes.get(shell);
    const u = a.clone().sub(v.origin), p = b.clone().sub(v.origin), q = c.clone().sub(v.origin);
    v.sum += u.dot(p.clone().cross(q));
    v.magnitude += u.length() * p.length() * q.length();
    v.faces++;
  }
  for (const [shell, v] of volumes) {
    if (Math.abs(v.sum) <= Number.EPSILON * (16 + v.faces) * v.magnitude) incomplete.add(shell);
  }
  const shells = parent.map((_, i) => incomplete.has(root(i)) ? -1 : root(i));
  cached.set(geometry, shells);
  return shells;
}


// Use the generated surface's actual rim vertices, including deformations
// made by the builder. Only seal a complete planar radial ring. A missing
// triangle, broken seam or extra opening leaves the surface unseated.
const capped = new WeakMap();
export const containmentCaps = new WeakMap();
export function containmentGeometry(geometry, weld = true) {
  if (!weld) return geometry;
  if (capped.has(geometry)) return capped.get(geometry);
  const result = withCaps(geometry);
  capped.set(geometry, result);
  return result;
}

// Only these two unnormalized position encodings have a face-seat rule.
// Interleaving changes the stride and offset, not the stored scalar precision.
export function positionStorage(position) {
  if (position.normalized || position.isFloat16BufferAttribute || position.itemSize !== 3) return;
  const array = position.isInterleavedBufferAttribute ? position.data.array : position.array;
  if (array instanceof Float32Array) return Float32Array;
  if (array instanceof Float64Array) return Float64Array;
}

function withCaps(geometry) {
  const p = geometry.parameters, pos = geometry.attributes.position;
  let rings;
  if (geometry.type === "TubeGeometry" && !p.closed) {
    rings = [0, p.tubularSegments].map(row => Array.from({ length: p.radialSegments + 1 },
      (_, i) => row * (p.radialSegments + 1) + i));
  } else if (geometry.type === "LatheGeometry" && Math.abs(p.phiLength - 2 * Math.PI) < 1e-8) {
    rings = [0, p.points.length - 1].map(row => Array.from({ length: p.segments + 1 },
      (_, i) => i * p.points.length + row));
  } else return geometry;
  if (!geometry.index || !closedShells(geometry).includes(-1)) return geometry;
  const verts = Array.from({ length: pos.count }, (_, j) => new Vector3().fromBufferAttribute(pos, j));
  const xyz = verts.flatMap(v => v.toArray());
  const indices = Array.from({ length: geometry.index.count }, (_, i) => geometry.index.getX(i));
  // Unsupported encodings still supply decoded coordinates for strict
  // interior and foreign obstruction. Preserve those values as binary64.
  const Storage = positionStorage(pos) ?? Float64Array;
  const keys = vertexKeys(geometry, true);
  // A whole radial row must close, including the longitudinal seam at
  // intermediate rings. Checking just the rims misses a slit in the wall.
  const seam = geometry.type === "LatheGeometry"
    ? p.points.map((_, i) => [i, p.segments * p.points.length + i])
    : Array.from({ length: p.tubularSegments + 1 }, (_, i) => {
      const first = i * (p.radialSegments + 1);
      return [first, first + p.radialSegments];
    });
  if (seam.some(([a, b]) => keys[a] !== keys[b])) return geometry;
  const edges = new Map();
  function key(a, b) { return keys[a] + "/" + keys[b]; }
  for (let j = 0; j < indices.length; j += 3) {
    const face = indices.slice(j, j + 3);
    if (new Set(face.map(i => keys[i])).size < 3) continue;
    for (let k = 0; k < 3; k++) {
      const a = face[k], b = face[(k + 1) % 3], id = key(a, b);
      edges.set(id, (edges.get(id) ?? 0) + 1);
    }
  }
  for (const ids of rings) {
    if (ids.some(id => !verts[id]) || keys[ids[0]] !== keys[ids.at(-1)]) return geometry;
    const rim = ids.slice(0, -1);
    if (rim.every(j => keys[j] === keys[rim[0]])) continue; // a turned tip on the axis
    const center = rim.reduce((v, j) => v.add(verts[j]), new Vector3()).divideScalar(rim.length);
    const radius = verts[rim[0]].distanceTo(center), normal = new Vector3();
    // Bound the precision of the stored rim and the sum used for its centre.
    const precision = Storage === Float32Array ? 2 ** -23 : Number.EPSILON;
    const planeError = (8 * precision + rim.length * Number.EPSILON) * (center.length() + radius);
    let winding;
    for (let k = 0; k < rim.length; k++) {
      const a = rim[k], b = rim[(k + 1) % rim.length];
      const n = verts[a].clone().sub(center).cross(verts[b].clone().sub(center));
      if (!n.lengthSq()) return geometry;
      if (!k) normal.copy(n).normalize();
      if (n.dot(normal) <= 0 || Math.abs(verts[a].clone().sub(center).dot(normal)) > planeError) return geometry;
      const forward = (edges.get(key(a, b)) ?? 0) - (edges.get(key(b, a)) ?? 0);
      if (Math.abs(forward) !== 1 || (k && forward !== winding)) return geometry;
      winding = forward;
    }
    const tip = xyz.length / 3;
    xyz.push(...center.toArray());
    for (let k = 0; k < rim.length; k++) {
      const a = rim[k], b = rim[(k + 1) % rim.length];
      indices.push(...(winding > 0 ? [b, a, tip] : [a, b, tip]));
    }
  }
  const solid = new BufferGeometry();
  solid.setAttribute("position", new BufferAttribute(new Storage(xyz), 3));
  solid.setIndex(indices);
  if (closedShells(solid).some(id => id < 0)) return geometry;
  const caps = new BufferGeometry();
  caps.setAttribute("position", solid.attributes.position);
  caps.setIndex(indices.slice(geometry.index.count));
  containmentCaps.set(solid, caps);
  return solid;
}

// Reciprocal Frobenius condition number: |det A| / (||A||F ||adj A||F).
// This is a lower bound on the ratio of the smallest to largest singular
// value. Normalize first, so each product in the determinant is at most 1;
// subtract 64 double epsilons before division to cover cancellation even
// when the cofactor norm is tiny. Ill-conditioned matrices fail closed.
export function finiteAffine(matrix) {
  const e = matrix.elements;
  return e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1 && e.every(Number.isFinite);
}

export function rankRatio(matrix) {
  const a = new Vector3().setFromMatrixColumn(matrix, 0);
  const b = new Vector3().setFromMatrixColumn(matrix, 1);
  const c = new Vector3().setFromMatrixColumn(matrix, 2);
  const scale = Math.max(a.length(), b.length(), c.length());
  if (!scale || !Number.isFinite(scale)) return 0;
  for (const column of [a, b, c]) column.divideScalar(scale);
  const ab = a.clone().cross(b), bc = b.clone().cross(c), ca = c.clone().cross(a);
  const norm = Math.sqrt(a.lengthSq() + b.lengthSq() + c.lengthSq());
  const adjugateNorm = Math.sqrt(ab.lengthSq() + bc.lengthSq() + ca.lengthSq());
  const roundoff = 64 * Number.EPSILON;
  return Math.max(0, Math.abs(ab.dot(c)) - roundoff) / ((norm + roundoff) * (adjugateNorm + roundoff));
}

export function fullRank(matrix) {
  return rankRatio(matrix) > 1e-6;
}

const convexity = new WeakMap();
// For a closed convex shell every triangle supports all the other vertices
// on one side of its plane. A dented or disconnected casting takes the
// general connected-interval path, regardless of its generation parameters.
export function convexCasting(mesh) {
  const g = mesh.geometry;
  if (!weldable(mesh) || !fullRank(mesh.matrixWorld) || !["BoxGeometry", "CylinderGeometry"].includes(g.type)) return false;
  if (convexity.has(g)) return convexity.get(g);
  const pos = g.attributes.position, ix = g.index;
  const vertices = Array.from({ length: pos.count }, (_, k) => new Vector3().fromBufferAttribute(pos, k));
  const shells = closedShells(g);
  let shell, convex = true;
  for (let i = 0; convex && i < shells.length; i++) {
    const [a, b, c] = [0, 1, 2].map(k => vertices[ix ? ix.getX(3 * i + k) : 3 * i + k]);
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    if (!normal.lengthSq()) continue;
    shell ??= shells[i];
    if (shell < 0 || shell !== shells[i]) { convex = false; break; }
    let side = 0;
    for (const v of vertices) {
      if (v.equals(a) || v.equals(b) || v.equals(c)) continue;
      const sign = Math.sign(normal.dot(v.clone().sub(a)));
      if (side && sign && side !== sign) { convex = false; break; }
      if (sign) side = sign;
    }
  }
  convexity.set(g, convex && shell !== undefined);
  return convexity.get(g);
}
