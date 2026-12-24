// The shapes that more than one level uses. `design/briefs/finish-rules.md`
// lists them with their triangles. Those that are fixed to a surface face +z,
// with x, y, z on that surface.
import { BufferGeometry, LatheGeometry, Quaternion, Vector2 } from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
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

/** A box with a lit strip along its hard edges, 28 triangles. An edge is cut
 * where a face named in `line` ("top", "front" or "side", each with its
 * opposite) meets one that is not. The named face gives up 6 to the other's
 * 10, which is `cut` in metres, and so keeps the ink line.
 *
 * Name the faces turned away from the nearest view. The edge between two named
 * faces stays sharp: whichever of them carried its line, the outline would be
 * drawn twice from square-on or from level. */
export function block(parent, w, h, d, paint, x, y, z, { cut, line = ["top", "side"] }) {
  const half = [w / 2, h / 2, d / 2], named = ["side", "top", "front"].map(face => line.includes(face));
  const corners = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) for (const sz of [1, -1])
    for (const own of named) {
      const given = own ? 0.6 * cut : cut;
      corners.push(V(...[sx, sy, sz].map((sign, i) => sign * (half[i] - (named[i] === own ? 0 : given)))));
    }
  return add(parent, new ConvexGeometry(corners), paint, x, y, z);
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

/** A vent: a frame that stands proud by 4 cm, with slats that slope down and out. */
export function louvre(parent, w, h, count, paint, x, y, z) {
  const g = group(parent, x, y, z), proud = 0.04, margin = 0.12 * Math.min(w, h);
  box(g, w, h, proud + SUNK, paint, 0, 0, (proud - SUNK) / 2);
  const a = w / 2 - margin, pitch = (h - 2 * margin) / count;
  const corners = Array.from({ length: count }, (_, i) => {
    const top = h / 2 - margin - i * pitch, foot = top - 0.85 * pitch;
    const [l, r] = [-a, a].map(side => [V(side, top, 0), V(side, foot, proud + pitch / 2), V(side, foot, 0)]);
    return [
      l[0], l[1], r[1], l[0], r[1], r[0],
      l[1], l[2], r[2], l[1], r[2], r[1],
      l[2], l[0], r[0], l[2], r[0], r[2],
      l[0], l[2], l[1], r[0], r[1], r[2],
    ];
  }).flat();
  add(g, facets(corners), paint);
  return g;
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
