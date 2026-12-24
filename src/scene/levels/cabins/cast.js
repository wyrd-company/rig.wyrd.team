// The castings, letters and marks the container is made of. Curves carry
// enough sides for the nearest view of them and no more.
import {
  BufferGeometry, CatmullRomCurve3, Curve, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, Shape,
  ShapeGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { Bm, C, M, V, box, cyl, glow } from "../../../proof/primitives.js";
import { faces, marks } from "./outlines.js";

export { Bm, C, V, box, cyl, glow };

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function add(parent, geometry, paint, x = 0, y = 0, z = 0, lit = false) {
  const mesh = new Mesh(geometry, lit ? Bm(paint) : M(paint));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
/** Paint with no ink rim of its own: letters, seams and wear. */
export function flat(mesh) {
  mesh.userData.plate = true;
  return mesh;
}

const outline = points => new Shape(points.map(([x, y]) => new Vector2(x, y)));

/** A plate with sheared corners and a bevelled edge. */
export function sheet(parent, w, h, d, paint, x, y, z, cut = 0.035) {
  const a = w / 2, b = h / 2;
  const geometry = new ExtrudeGeometry(outline([
    [-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut], [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut],
  ]), { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
  geometry.translate(0, 0, -d / 2);
  return add(parent, geometry, paint, x, y, z);
}
export function prism(parent, points, depth, paint, x, y, z) {
  return add(parent, new ExtrudeGeometry(outline(points), { depth, bevelEnabled: false }), paint, x, y, z);
}
/** A round bar from one point to another. */
export function rod(parent, a, b, radius, paint, sides = 12) {
  const start = V(...a), run = V(...b).sub(start), length = run.length();
  const bar = cyl(parent, radius, radius, length, sides, paint, 0, 0, 0);
  bar.position.copy(start).addScaledVector(run, 0.5);
  bar.quaternion.setFromUnitVectors(V(0, 1, 0), run.normalize());
  return bar;
}
export const curve = points => new CatmullRomCurve3(points.map(p => V(...p)), false, "catmullrom", 0.35);
/** A lead through its points. `wire` names the traced wire that runs in it. */
export function lead(parent, points, radius, paint, wire, steps = 6) {
  const pipe = add(parent, new TubeGeometry(curve(points), (points.length - 1) * steps, radius, 10), paint);
  if (wire) pipe.userData.lead = wire;
  return pipe;
}
/** The stretch of a lead from one place on its path to another, each from 0 to 1.
 * `tucked` is the end that goes into the next stretch, 0 or 1. That end is
 * narrower, so that the edge of the tube, which the ink would draw, is inside. */
export function stretch(parent, path, from, to, radius, paint, wire, segments, tucked) {
  const part = new Curve();
  part.getPoint = (t, target) => path.getPoint(from + (to - from) * t, target);
  const tube = new TubeGeometry(part, segments, radius, 10), at = tube.attributes.position, centre = part.getPointAt(tucked);
  for (let i = 0; i <= 10; i++) {
    const k = tucked * segments * 11 + i;
    at.setXYZ(k, ...new Vector3().fromBufferAttribute(at, k).lerp(centre, 0.2).toArray());
  }
  const pipe = add(parent, tube, paint);
  pipe.userData.lead = wire;
  return pipe;
}
/** A disc that faces out of the rack. */
export function disc(parent, r, depth, paint, x, y, z, sides = 32, lit = false) {
  const mesh = cyl(parent, r, r, depth, sides, paint, x, y, z);
  mesh.rotation.x = Math.PI / 2;
  if (lit) mesh.material = Bm(paint);
  return mesh;
}
export const ring = (parent, r, wire, paint, x, y, z, sides = 40) =>
  add(parent, new TorusGeometry(r, wire, 10, sides), paint, x, y, z);
export const turned = (parent, profile, paint, x, y, z, sides = 32) =>
  add(parent, new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), sides), paint, x, y, z);

/** The bank's rib at the bank's pitch, along x, facing +z. */
export function corrugated(parent, w, h, paint, thick = 0.05) {
  const count = Math.max(1, Math.round(w / 0.875)), points = [[-w / 2, -thick], [-w / 2, 0]];
  for (let i = 0; i < count; i++)
    for (const [offset, relief] of [[-0.15, 0], [-0.055, 0.065], [0.055, 0.065], [0.15, 0]])
      points.push([-w / 2 + (i + 0.5) * w / count + offset, relief]);
  points.push([w / 2, 0], [w / 2, -thick]);
  const geometry = new ExtrudeGeometry(outline(points), { depth: h, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(Math.PI);
  return add(parent, geometry, paint);
}

// --- Letters and marks ---------------------------------------------------------
const within = ([x, y], ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};
/** Contours to shapes: one inside another is a hole, and one inside that is not. */
function shapes(contours, place) {
  const rings = contours.map(flatList => {
    const ring = [];
    for (let i = 0; i < flatList.length; i += 2) ring.push(place(flatList[i], flatList[i + 1]));
    return ring;
  });
  const depth = rings.map((ring, i) => rings.filter((other, j) => j !== i && within(ring[0], other)).length);
  return rings.flatMap((ring, i) => {
    if (depth[i] % 2) return [];
    const shape = outline(ring);
    shape.holes = rings.filter((hole, j) => depth[j] === depth[i] + 1 && within(hole[0], ring)).map(outline);
    return [shape];
  });
}
/** A word in one of the site's faces, its em in metres, centred on its capitals. */
export function write(parent, face, word, em, paint, x, y, z, { align = 0.5, max = Infinity, lit = false } = {}) {
  const { cap, glyphs, words } = faces[face];
  if (!words[word]) throw Error(`outlines.py has no ${face} outline of ${word}`);
  const [width, letters] = words[word], k = Math.min(em / 1000, max / width);
  const all = letters.flatMap(([name, at]) => shapes(glyphs[name], (u, v) => [(u + at - width * align) * k, (v - cap / 2) * k]));
  return flat(add(parent, new ShapeGeometry(all, 1), paint, x, y, z, lit));
}
/** A mark in one paint, or a paint for each of its pieces. */
export function mark(parent, name, size, paint, x, y, z, lit = false) {
  const g = group(parent, x, y, z);
  for (const [piece, contours] of Object.entries(marks[name].pieces))
    flat(add(g, new ShapeGeometry(shapes(contours, (u, v) => [u * size / 1000, v * size / 1000]), 1), paint[piece] ?? paint, 0, 0, 0, lit));
  return g;
}
/** A mark cut into flat facets, each the paint of its nearest seed. A seed is a
 * share of the mark's width from the left and of its height from the top. */
export function faceted(parent, name, size, seeds, x, y, z) {
  const { width, height, pieces } = marks[name], g = group(parent, x, y, z);
  const source = new ShapeGeometry(shapes(Object.values(pieces).flat(), (u, v) => [u * size / 1000, v * size / 1000]), 1).toNonIndexed().attributes.position;
  const points = seeds.map(([u, v]) => [(u - 0.5) * width * size, (0.5 - v) * height * size]);
  for (const [i, [sx, sy]] of points.entries()) {
    const out = [];
    for (let t = 0; t < source.count; t += 3) {
      let poly = [0, 1, 2].map(k => [source.getX(t + k), source.getY(t + k)]);
      for (const [j, [ox, oy]] of points.entries()) {
        if (j === i || !poly.length) continue;
        const nx = ox - sx, ny = oy - sy, limit = (nx * (ox + sx) + ny * (oy + sy)) / 2;
        const side = ([px, py]) => px * nx + py * ny - limit, kept = [];
        for (const [k, a] of poly.entries()) {
          const b = poly[(k + 1) % poly.length], da = side(a), db = side(b);
          if (da <= 0) kept.push(a);
          if (da * db < 0) kept.push(a.map((v, q) => v + (b[q] - v) * da / (da - db)));
        }
        poly = kept;
      }
      for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) out.push(...p, 0);
    }
    if (!out.length) continue;
    const count = out.length / 3, geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(out, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(Array.from({ length: count }, () => [0, 0, 1]).flat(), 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(new Float32Array(count * 2), 2));
    geometry.setIndex(Array.from({ length: count }, (_, k) => k));
    flat(add(g, geometry, seeds[i][2], 0, 0, 0, true));
  }
  return g;
}
