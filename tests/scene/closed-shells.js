import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";

// Three.js splits vertices at material, UV and normal seams. Reconnect the
// triangles into individual shells before counting a ray's entries and exits.
const cached = new WeakMap();
export function closedShells(geometry) {
  if (cached.has(geometry)) return cached.get(geometry);
  const { position } = geometry.attributes, index = geometry.index;
  const count = (index?.count ?? position.count) / 3;
  const parent = Array.from({ length: count }, (_, i) => i);
  function root(i) {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  const corners = Array.from({ length: position.count }, (_, i) =>
    [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 1e6)).join(","));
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
  const shells = parent.map((_, i) => incomplete.has(root(i)) ? -1 : root(i));
  cached.set(geometry, shells);
  return shells;
}


// Use the generated surface's actual rim vertices, including deformations
// made by the builder. Only seal a complete planar radial ring. A missing
// triangle, broken seam or extra opening leaves the surface unseated.
const capped = new WeakMap();
export const containmentCaps = new WeakMap();
export function containmentGeometry(geometry) {
  if (capped.has(geometry)) return capped.get(geometry);
  const result = withCaps(geometry);
  capped.set(geometry, result);
  return result;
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
  const xyz = Array.from(pos.array), indices = Array.from(geometry.index.array);
  const verts = Array.from({ length: pos.count }, (_, j) => new Vector3().fromBufferAttribute(pos, j));
  const keys = verts.map(v => v.toArray().map(x => Math.round(x * 1e6)).join(","));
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
    let winding;
    for (let k = 0; k < rim.length; k++) {
      const a = rim[k], b = rim[(k + 1) % rim.length];
      const n = verts[a].clone().sub(center).cross(verts[b].clone().sub(center));
      if (!n.lengthSq()) return geometry;
      if (!k) normal.copy(n).normalize();
      if (n.dot(normal) <= 0 || Math.abs(verts[a].clone().sub(center).dot(normal)) > 1e-5 * Math.max(1, radius)) return geometry;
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
  solid.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  solid.setIndex(indices);
  if (closedShells(solid).some(id => id < 0)) return geometry;
  const caps = new BufferGeometry();
  caps.setAttribute("position", solid.attributes.position);
  caps.setIndex(indices.slice(geometry.index.count));
  containmentCaps.set(geometry, caps);
  return solid;
}
