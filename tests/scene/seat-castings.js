// A seat needs a complete painted casting. A draw call may expose only a
// subset of its triangles; those triangles still obstruct foreign segments.
import { Box3, BufferAttribute, BufferGeometry, Matrix3, Vector3 } from "three";
import { containmentGeometry, finiteAffine, rankRatio, positionStorage } from "./closed-shells.js";

function triangleCount(geometry) {
  return geometry.index?.count ?? geometry.attributes.position.count;
}
export function fullyDrawn(mesh) {
  const g = mesh.geometry, count = triangleCount(g);
  if (!(g instanceof BufferGeometry) || count < 3 || count % 3 || g.drawRange.start !== 0 || !(g.drawRange.count >= count)) return false;
  if (!g.groups.length) return !Array.isArray(mesh.material) && mesh.material.visible;
  if (!Array.isArray(mesh.material) && !mesh.material.visible) return false;
  let cursor = 0;
  for (const group of [...g.groups].sort((a, b) => a.start - b.start)) {
    if (group.start !== cursor || !Number.isSafeInteger(group.count) || group.count <= 0 || group.count % 3) return false;
    if (Array.isArray(mesh.material) && !mesh.material[group.materialIndex]?.visible) return false;
    cursor += group.count;
  }
  return cursor === count;
}

export function drawnGeometry(mesh, geometry) {
  const count = triangleCount(geometry);
  const { start, count: length } = mesh.geometry.drawRange;
  const groups = Array.isArray(mesh.material) ? mesh.geometry.groups.filter(g => mesh.material[g.materialIndex]?.visible)
    : mesh.material.visible ? [{ start: 0, count }] : [];
  const indices = [];
  for (const group of groups) {
    const end = Math.min(count, start + length, group.start + group.count);
    for (let i = Math.max(0, start, group.start); i + 2 < end; i += 3) {
      for (let j = i; j < i + 3; j++) indices.push(geometry.index ? geometry.index.getX(j) : j);
    }
  }
  const drawn = new BufferGeometry();
  drawn.setAttribute("position", geometry.attributes.position);
  drawn.setIndex(indices);
  return drawn;
}

export const seatOriginLimit = 1e4;
export function originDistance(matrix) {
  const e = matrix.elements;
  return Math.hypot(e[12], e[13], e[14]);
}

// The spectral radius of AᵀA is bounded by its maximum absolute row
// sum. This bounds the square of the largest singular
// value, even for shear. Applying it to A⁻¹ bounds the reciprocal minimum.
function maxStretchSquared(matrix) {
  const a = new Vector3().fromArray(matrix.elements, 0), b = new Vector3().fromArray(matrix.elements, 3);
  const c = new Vector3().fromArray(matrix.elements, 6);
  const ab = Math.abs(a.dot(b)), ac = Math.abs(a.dot(c)), bc = Math.abs(b.dot(c));
  return Math.max(a.lengthSq() + ab + ac, b.lengthSq() + ab + bc, c.lengthSq() + ac + bc);
}

export function seatTransform(matrix) {
  if (!finiteAffine(matrix) || originDistance(matrix) > seatOriginLimit || !(rankRatio(matrix) >= 0.01)) return false;
  const linear = new Matrix3().setFromMatrix4(matrix);
  return maxStretchSquared(linear) <= 100 && maxStretchSquared(linear.invert()) <= 100;
}

// Registration checks the immutable local paint before building its shell.
// seatTopology itself describes the shell independently of its eligibility.
export function localSeatCasting(geometry) {
  const { min, max } = geometry.boundingBox;
  const extent = max.clone().sub(min);
  if (![extent.x, extent.y, extent.z].every(v => v >= 0.001 && v <= 1000)) return;
  if (Math.max(...min.toArray().map(Math.abs), ...max.toArray().map(Math.abs)) > 1000) return;
  return seatTopology(geometry);
}

// Positions stored with p fraction bits are spaced 2^(floor(log2(M))-p)
// apart at the casting's largest absolute local coordinate M. Four steps
// accommodate seam/pole evaluations from opposite ends of a revolution.
// The Euclidean diameter of every cluster must fit this budget: accepting
// only adjacent pairs would let a chain bridge an arbitrarily wide crack.
function weldedVertices(solid, tolerance) {
  const p = solid.attributes.position, exact = new Map(), vertices = [], ids = [];
  for (let i = 0; i < p.count; i++) {
    const point = new Vector3().fromBufferAttribute(p, i), key = point.toArray().join(",");
    if (!exact.has(key)) { exact.set(key, vertices.length); vertices.push(point); }
    ids.push(exact.get(key));
  }
  const order = vertices.map((_, i) => i).sort((a, b) => vertices[a].x - vertices[b].x);
  const clusters = [], membership = [], welds = [];
  let largestGap = 0;
  for (let j = 0; j < order.length; j++) {
    const i = order[j], p = vertices[i];
    let cluster;
    for (let k = j - 1; k >= 0; k--) {
      const n = order[k], q = vertices[n];
      if (p.x - q.x > tolerance) break;
      if (p.distanceTo(q) > tolerance) continue;
      if (cluster !== undefined && cluster !== membership[n]) return;
      cluster = membership[n];
    }
    if (cluster === undefined) { cluster = clusters.length; clusters.push([]); }
    for (const n of clusters[cluster]) {
      const gap = p.distanceTo(vertices[n]);
      if (gap > tolerance) return;
      largestGap = Math.max(largestGap, gap);
      welds.push({ delta: p.clone().sub(vertices[n]), toRepresentative: n === clusters[cluster][0] });
    }
    membership[i] = cluster;
    clusters[cluster].push(i);
  }
  const points = clusters.map(c => vertices[c[0]]);
  const source = solid.index;
  const indices = Array.from({ length: source?.count ?? p.count }, (_, i) =>
    membership[ids[source ? source.getX(i) : i]]);
  // Compare the original endpoints on both sides of each proxy edge.
  // UV/normal splits that were already coincident introduce no crack.
  const prior = new Map(), seams = [];
  const raw = indices.map((_, i) => ids[source ? source.getX(i) : i]);
  for (let i = 0; i < indices.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = i + k, b = i + (k + 1) % 3;
    const key = Math.min(indices[a], indices[b]) + "/" + Math.max(indices[a], indices[b]);
    const mate = prior.get(key);
    if (!mate) prior.set(key, [raw[a], raw[b]]);
    else if (raw[a] !== mate[1] || raw[b] !== mate[0]) seams.push([points[indices[a]], points[indices[b]]]);
  }
  // A welded vertex can also be a contact even on a triangle away from
  // the longitudinal seam; include every nontrivial cluster explicitly.
  for (const [i, cluster] of clusters.entries()) if (cluster.length > 1) seams.push([points[i], points[i]]);
  return { points, indices, largestGap, welds, seams, sourcePoints: ids.map(i => points[membership[i]]) };
}

// For an oriented triangle mesh every edge needs an opposite mate and
// the incident triangles must form one cycle at each vertex (no pinches).
function manifold(points, indices) {
  const edges = new Map(), links = points.map(() => new Map());
  const faces = indices.length / 3, neighbours = Array.from({ length: faces }, () => []);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3);
    const [a, b, c] = ids.map(k => points[k]);
    if (!a || !b || !c) return;
    const u = b.clone().sub(a).normalize(), v = c.clone().sub(a).normalize();
    if (!(u.cross(v).length() > 64 * Number.EPSILON)) return;
    for (let j = 0; j < 3; j++) {
      const a = ids[j], b = ids[(j + 1) % 3], c = ids[(j + 2) % 3];
      if (links[a].has(b)) return;
      links[a].set(b, c);
      const key = Math.min(a, b) + "/" + Math.max(a, b), prior = edges.get(key);
      if (prior === undefined) edges.set(key, { a, face: i / 3 });
      else {
        if (!prior || prior.a === a) return;
        neighbours[prior.face].push(i / 3);
        neighbours[i / 3].push(prior.face);
        edges.set(key, null);
      }
    }
  }
  if ([...edges.values()].some(Boolean)) return;
  for (const link of links) {
    if (!link.size) continue;
    const start = link.keys().next().value;
    let n = 0, v = start;
    do { v = link.get(v); n++; } while (v !== start && n < link.size);
    if (v !== start || n !== link.size) return;
  }
  const shells = Array(faces).fill(-1), components = [];
  for (let face = 0; face < faces; face++) {
    if (shells[face] >= 0) continue;
    const origin = points[indices[3 * face]], todo = [face], component = [];
    let volume = 0, magnitude = 0;
    while (todo.length) {
      const f = todo.pop();
      if (shells[f] >= 0) continue;
      shells[f] = components.length;
      component.push(f);
      const [a, b, c] = indices.slice(f * 3, f * 3 + 3).map(i => points[i].clone().sub(origin));
      magnitude += a.length() * b.length() * c.length();
      volume += a.dot(b.cross(c));
      for (const next of neighbours[f]) if (shells[next] < 0) todo.push(next);
    }
    if (!(Math.abs(volume) > (16 + component.length) * Number.EPSILON * magnitude)) return;
    components.push({ faces: component, volume });
  }
  return { shells, components };
}

// A reverse-oriented component can bound an actual cavity. Require its
// entire boundary to be disjoint from every other component, and the
// winding of those components at a witness on it to be +1. Disjointness
// makes winding constant on the connected wall. Overlapping triangle
// bounds leave nesting unproved and conservatively disqualify this proxy.
function outwardComponents(components, points, indices, tolerance) {
  const cavities = components.filter(c => c.volume < 0);
  if (!cavities.length) return true;
  const triangles = Array.from({ length: indices.length / 3 }, (_, i) => {
    const v = indices.slice(3 * i, 3 * i + 3).map(j => points[j]);
    return { v, box: new Box3().setFromPoints(v).expandByScalar(tolerance) };
  });
  for (const cavity of cavities) {
    const witness = triangles[cavity.faces[0]].v[0];
    let angle = 0;
    for (const other of components) if (other !== cavity) {
      for (const f of other.faces) {
        const { box, v } = triangles[f];
        if (cavity.faces.some(k => box.intersectsBox(triangles[k].box))) return false;
        // Oriented solid angle of a triangle at a point off the surface.
        const [a, b, c] = v.map(p => p.clone().sub(witness).normalize());
        const denom = 1 + a.dot(b) + b.dot(c) + c.dot(a);
        angle += 2 * Math.atan2(a.dot(b.clone().cross(c)), denom);
      }
    }
    if (!(Math.abs(angle / (4 * Math.PI) - 1) < 1e-8)) return false;
  }
  return true;
}

const certified = new WeakMap();
export function seatTopology(geometry) {
  if (!certified.has(geometry)) certified.set(geometry, validateTopology(geometry));
  return certified.get(geometry);
}

// A local cluster is shareable across instances; its physical size is not.
export function measureWeld(topology, matrix) {
  let pairBound = 0, displacement = 0;
  if (topology.welds.length) {
    const linear = new Matrix3().setFromMatrix4(matrix), column = new Vector3();
    const scales = [0, 1, 2].map(i => column.setFromMatrixColumn(matrix, i).length());
    for (const { delta, toRepresentative } of topology.welds) {
      // A*d is a sum of scaled columns. The triangle inequality bounds
      // every pair in metres, even under shear. Translation cancels.
      const bound = Math.abs(delta.x) * scales[0] + Math.abs(delta.y) * scales[1] + Math.abs(delta.z) * scales[2];
      pairBound = Math.max(pairBound, bound);
      if (toRepresentative) displacement = Math.max(displacement, column.copy(delta).applyMatrix3(linear).length());
    }
  }
  return { pairBound, displacement };
}

// Only the decoded local triangles, encoding and weld vectors survive a
// change of linear transform. Rank, scale limits and world distances do not.
export function posedSeatTopology(topology, matrix) {
  if (!topology || !seatTransform(matrix)) return;
  const weld = measureWeld(topology, matrix);
  if (weld.pairBound <= 1e-6) return { ...topology, weldDisplacement: weld.displacement };
}

function validateTopology(g) {
  const pos = g.attributes.position, Storage = positionStorage(pos);
  if (!Storage) return;
  g.computeBoundingBox();
  const bounds = g.boundingBox, extent = bounds.getSize(new Vector3());
  if (!extent.toArray().every(v => v > 0 && Number.isFinite(v))) return;
  const magnitude = Math.max(...bounds.min.toArray().map(Math.abs), ...bounds.max.toArray().map(Math.abs));
  if (!(magnitude > 0 && Number.isFinite(magnitude))) return;
  let exponent = Math.floor(Math.log2(magnitude));
  if (2 ** exponent > magnitude) exponent--; // log2 can round up just below a power of two
  const step = 2 ** (exponent - (Storage === Float32Array ? 23 : 52));
  const tolerance = 4 * step;
  let solid = containmentGeometry(g);
  // An open radial casting may have a seam larger than the historical
  // trigonometric residue guard. Try the same cap construction on bounded,
  // welded rim coordinates. Keep original wall vertices for face contact.
  if (solid === g && g.index && ["LatheGeometry", "TubeGeometry"].includes(g.type)) {
    const wall = weldedVertices(g, tolerance);
    if (!wall) return;
    if (wall.largestGap) {
      const snapped = new BufferGeometry();
      snapped.type = g.type;
      snapped.parameters = g.parameters;
      snapped.setAttribute("position", new BufferAttribute(new Storage(wall.sourcePoints.flatMap(p => p.toArray())), 3));
      snapped.setIndex(g.index);
      const capped = containmentGeometry(snapped);
      if (capped !== snapped) {
        const vertices = Array.from({ length: capped.attributes.position.count }, (_, i) =>
          new Vector3().fromBufferAttribute(i < pos.count ? pos : capped.attributes.position, i).toArray());
        solid = new BufferGeometry();
        solid.setAttribute("position", new BufferAttribute(new Storage(vertices.flat()), 3));
        solid.setIndex(capped.index);
      }
    }
  }
  const welded = weldedVertices(solid, tolerance);
  if (!welded) return;
  const { points, indices, largestGap, welds, seams } = welded;
  const topology = manifold(points, indices);
  if (!topology || !outwardComponents(topology.components, points, indices, tolerance)) return;
  const proxy = new BufferGeometry();
  proxy.setAttribute("position", new BufferAttribute(new Storage(points.flatMap(v => v.toArray())), 3));
  proxy.setIndex(indices);
  let cap;
  if (indices.length > triangleCount(g)) {
    cap = new BufferGeometry();
    cap.setAttribute("position", proxy.attributes.position);
    cap.setIndex(indices.slice(triangleCount(g)));
  }
  return { geometry: proxy, faces: solid, cap, seams, welds, shells: topology.shells, step, tolerance: largestGap ? tolerance : 0, largestGap };
}
