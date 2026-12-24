// The shapes that more than one level uses. `design/briefs/finish-rules.md`
// lists them with their triangles. Those that are fixed to a surface face +z,
// with x, y, z on that surface.
import { BufferGeometry, LatheGeometry, Quaternion, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { C, V, add, box, cyl, flat, group } from "./levels/cabins/cast.js";

// What is fixed to a surface runs this far into it, so that no line is drawn
// along the hidden back edges.
const SUNK = 0.03;

/** Flat faces from a list of corners, three to a triangle. */
function facets(corners) {
  const geometry = new BufferGeometry().setFromPoints(corners);
  geometry.computeVertexNormals();
  return geometry;
}

/** Hex heads in one mesh, `size` across the flats, that stand on the surface at
 * `points` and face along `normal`. Under 8 pixels they are laid on, as paint. */
export function bolts(parent, points, size, paint, normal, { laid = false } = {}) {
  const turn = new Quaternion().setFromUnitVectors(V(0, 0, 1), V(...normal).normalize());
  const corners = points.flatMap(point => {
    const ring = height => Array.from({ length: 6 }, (_, i) => {
      const angle = i * Math.PI / 3, r = size / Math.sqrt(3);
      return V(r * Math.cos(angle), r * Math.sin(angle), height).applyQuaternion(turn).add(V(...point));
    });
    const top = ring(laid ? 0.01 : size / 2), foot = ring(-SUNK);
    const face = [1, 2, 3, 4].flatMap(i => [top[0], top[i], top[i + 1]]);
    if (laid) return face;
    return [...face, ...top.flatMap((a, i) => {
      const j = (i + 1) % 6;
      return [foot[i], foot[j], top[j], foot[i], top[j], a];
    })];
  });
  const mesh = add(parent, facets(corners), paint);
  // The six sides are meant, so the finish table does not judge them as a curve.
  mesh.userData.flats = true;
  return laid ? flat(mesh) : mesh;
}

/** A vent: a raised frame, and slats in it that slope down and out. 24 triangles
 * and 4 a slat. The slats run into the frame's sides and into the surface, so
 * that no end of one is drawn, and the lowest lip is behind the frame. */
export function louvre(parent, w, h, count, paint, x, y, z) {
  const bar = 0.12 * Math.min(w, h), proud = 0.07, lip = 0.05;
  const quad = (a, b, c, d) => [a, b, c, a, c, d];
  const ring = (inset, depth) => [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    .map(([sx, sy]) => V(sx * (w / 2 - inset), sy * (h / 2 - inset), depth));
  const [outer, inner, outerFoot, innerFoot] = [ring(0, proud), ring(bar, proud), ring(0, -SUNK), ring(bar, -SUNK)];
  const frame = [0, 1, 2, 3].flatMap(i => {
    const j = (i + 1) % 4;
    return [
      ...quad(outer[i], outer[j], inner[j], inner[i]),
      ...quad(outerFoot[i], outerFoot[j], outer[j], outer[i]),
      ...quad(innerFoot[j], innerFoot[i], inner[i], inner[j]),
    ];
  });
  const side = (w - bar) / 2, pitch = (h - 1.5 * bar) / count;
  const slats = Array.from({ length: count }, (_, i) => {
    const foot = h / 2 - bar - (i + 1) * pitch;
    // Each comes out of the surface level with the lip above it.
    const top = foot + pitch * (lip + SUNK) / lip;
    return [
      ...quad(V(-side, top, -SUNK), V(-side, foot, lip), V(side, foot, lip), V(side, top, -SUNK)),
      ...quad(V(-side, foot, lip), V(-side, foot, -SUNK), V(side, foot, -SUNK), V(side, foot, lip)),
    ];
  }).flat();
  return add(parent, facets([...frame, ...slats]), paint, x, y, z);
}

/** A door that stands proud by 5 cm, hung on the left, with its ironwork. */
export function hatch(parent, w, h, paint, x, y, z) {
  const g = group(parent, x, y, z);
  const piece = (pw, ph, proud, color, px, py) => box(g, pw, ph, proud + SUNK, color, px, py, (proud - SUNK) / 2);
  piece(w, h, 0.05, paint, 0, 0);
  for (const side of [1, -1]) piece(0.24 * w, 0.1 * h, 0.08, C.dark, -w / 2, 0.3 * side * h);
  piece(0.1 * w, 0.24 * h, 0.1, C.dark, 0.36 * w, 0);
  return g;
}

/** A handwheel `r` to its outside, on a hub that stands on the surface. */
export function handwheel(parent, r, spokes, paint, x, y, z) {
  const g = group(parent, x, y, z), t = 0.1 * r, out = 0.35 * r, inner = r - 2 * t;
  // Round to the front and flat behind. A turn of 45 degrees carries no line,
  // so the rim shows its two outlines and nothing between them.
  const c = (2 - Math.SQRT2) * t;
  const section = [[r, -t], [r, t - c], [r - c, t], [inner + c, t], [inner, t - c], [inner, -t]].map(p => new Vector2(...p));
  const rim = mergeGeometries(section.map((from, i) => new LatheGeometry([from, section[(i + 1) % 6]], 20)));
  add(g, rim.rotateX(Math.PI / 2), paint, 0, 0, out);
  const reach = out + 1.5 * t;
  const hub = cyl(g, 0.22 * r, 0.22 * r, reach + SUNK, 12, paint, 0, 0, (reach - SUNK) / 2);
  hub.rotation.x = Math.PI / 2;
  // Without its hidden back.
  hub.geometry.setIndex([...hub.geometry.index.array].slice(0, -36));
  for (let i = 0; i < spokes; i++) {
    const angle = Math.PI / 2 + i * 2 * Math.PI / spokes, middle = (r - t) / 2;
    const spoke = box(g, r - t, 0.17 * r, t, paint, Math.cos(angle) * middle, Math.sin(angle) * middle, out);
    spoke.rotation.z = angle;
    // Both ends are inside the hub and the rim.
    spoke.geometry.setIndex([...spoke.geometry.index.array].slice(12));
  }
  return g;
}
