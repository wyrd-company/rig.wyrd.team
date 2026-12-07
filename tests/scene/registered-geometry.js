// All downstream spatial caches key on an immutable geometry snapshot.
// Three.js allows in-place BufferAttribute edits without bumping version.
// Compare the decoded paint on every registration before reusing a snapshot.
import { BufferAttribute, BufferGeometry } from "three";
import { positionStorage } from "./closed-shells.js";

const registered = new WeakMap();

function radialParameters(g) {
  const p = g.parameters;
  if (g.type === "TubeGeometry" && p) return [p.closed, p.tubularSegments, p.radialSegments];
  if (g.type === "LatheGeometry" && p) return [p.phiLength, p.segments, p.points.length];
  return [];
}

export function registeredGeometry(g) {
  const pos = g.attributes.position, storage = positionStorage(pos), index = g.index;
  const radial = radialParameters(g);
  const old = registered.get(g);
  if (old && old.storage === storage && old.geometry.type === g.type && old.radial.length === radial.length &&
      radial.every((v, i) => v === old.radial[i]) && old.geometry.index?.count === index?.count &&
      old.geometry.attributes.position.count === pos.count) {
    const xyz = old.geometry.attributes.position.array, ix = old.geometry.index;
    let same = true;
    for (let i = 0; same && i < pos.count; i++)
      same = xyz[3 * i] === pos.getX(i) && xyz[3 * i + 1] === pos.getY(i) && xyz[3 * i + 2] === pos.getZ(i);
    for (let i = 0; same && i < (index?.count ?? 0); i++) same = ix.getX(i) === index.getX(i);
    if (same) return old;
  }
  const geometry = new BufferGeometry();
  // Preserve the source scalar encoding for seating. Other representations
  // supply decoded paint for collisions only, recorded by the missing storage.
  const Storage = storage ?? Float64Array, xyz = new Storage(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    xyz[3 * i] = pos.getX(i);
    xyz[3 * i + 1] = pos.getY(i);
    xyz[3 * i + 2] = pos.getZ(i);
  }
  geometry.setAttribute("position", new BufferAttribute(xyz, 3));
  if (index) geometry.setIndex(Array.from({ length: index.count }, (_, i) => index.getX(i)));
  geometry.type = g.type;
  if (g.type === "TubeGeometry" && radial.length)
    geometry.parameters = { closed: radial[0], tubularSegments: radial[1], radialSegments: radial[2] };
  if (g.type === "LatheGeometry" && radial.length)
    geometry.parameters = { phiLength: radial[0], segments: radial[1], points: Array(radial[2]).fill(null) };
  const result = { geometry, storage, radial };
  registered.set(g, result);
  return result;
}
