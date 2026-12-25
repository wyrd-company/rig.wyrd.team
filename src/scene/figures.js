// The people on the Rig: turned pieces, as in a board game, each told by its
// outline and by one thing it wears. `design/briefs/finish-rigging.md`, "The
// figures", has the sizes. The figure on the container's lowered side is of the
// same family. A figure stands on its origin and faces +x, with +z on its
// right. Angles are in degrees round from the front, toward +z.
import { BufferGeometry, Float32BufferAttribute, LatheGeometry, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { C, V, add, box, cyl, flat, group, rod } from "./levels/cabins/cast.js";

const radians = Math.PI / 180;
const SIDES = 28;
// What is hung on a body stands this far out of it.
const PROUD = 0.015;
const HEAD = { radius: 0.225, y: 1.47 }, NECK = 0.12;

/** A turned piece, or a part of one between two angles. Each run of [radius,
 * height] points is one smooth surface, and two runs meet in a hard edge. */
export function turn(parent, runs, paint, sides, from = -180, to = 180, lit = false) {
  const surfaces = runs.map(run =>
    new LatheGeometry(run.map(point => new Vector2(...point)), sides, Math.PI / 2 - to * radians, (to - from) * radians));
  return add(parent, mergeGeometries(surfaces), paint, 0, 0, 0, lit);
}

/** A smooth sheet over a grid of points, `rows` of the same length, that faces
 * the side from which a row runs from right to left and the rows go up. */
export function sheet(rows) {
  const across = rows[0].length, geometry = new BufferGeometry(), index = [];
  geometry.setAttribute("position", new Float32BufferAttribute(rows.flat().flatMap(p => p.toArray()), 3));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < across; j++) {
    const a = i * across + j, b = a + across;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
/** A sheet with an edge all round that turns in to the same grid at `inner`. */
function hem(rows, inner) {
  const sides = [
    [rows[0], inner[0]], [inner.at(-1), rows.at(-1)],
    [inner.map(row => row[0]), rows.map(row => row[0])], [rows.map(row => row.at(-1)), inner.map(row => row.at(-1))],
  ];
  return mergeGeometries([rows, ...sides.map(([top, foot]) => [foot, top])].map(sheet));
}

/** A body's radius at a height, from its outline. */
function radiusAt(outline, y) {
  const i = Math.max(1, outline.findIndex(([, height]) => height >= y));
  const [[r0, y0], [r1, y1]] = [outline[i - 1], outline[i]];
  return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
}
const onBody = (outline, degrees, y, out) => {
  const r = radiusAt(outline, y) + out;
  return V(r * Math.cos(degrees * radians), y, r * Math.sin(degrees * radians));
};
/** A place on a body: +x is straight out of its surface, and +y is up along it. */
function seat(parent, outline, degrees, y) {
  const g = group(parent, ...onBody(outline, degrees, y, 0).toArray());
  const lean = (radiusAt(outline, y - 0.1) - radiusAt(outline, y + 0.1)) / 0.2;
  g.rotation.set(0, -degrees * radians, Math.atan(lean), "YXZ");
  return g;
}
/** A strip laid round a body, `width` across, whose middle goes through the
 * [degrees, height] points. It keeps its width where the body narrows. */
function laid(parent, outline, path, width, steps, paint) {
  const rows = path.map(([degrees, y], i) => {
    const [d0, y0] = path[Math.max(0, i - 1)], [d1, y1] = path[Math.min(path.length - 1, i + 1)], r = radiusAt(outline, y);
    // Across the strip, square to its run over the surface.
    const run = [(d1 - d0) * radians * r, y1 - y0], long = Math.hypot(...run);
    return Array.from({ length: steps + 1 }, (_, j) => {
      const off = (j / steps - 0.5) * width;
      return [degrees + off * run[1] / long / r / radians, y - off * run[0] / long];
    });
  });
  const at = out => rows.map(row => row.map(([degrees, y]) => onBody(outline, degrees, y, out)));
  return add(parent, hem(at(PROUD), at(-0.01)), paint);
}

/** A body's own surface. It starts inside the disc, whose edge has the line. */
const skin = ([[hemRadius], ...rest], less = 0) => [[hemRadius - 0.01 - less, 0.03], ...rest.map(([r, y]) => [r - less, y])];
/** What every figure has: an iron disc as wide as its hem, a neck and a head. */
function base(g, [[hemRadius]], head) {
  turn(g, [[[hemRadius, 0], [hemRadius, 0.05]]], C.dark, SIDES);
  turn(g, [[[NECK, 1.15], [NECK, 1.30]]], head, 16);
  // Eleven rows from pole to pole, without the two that are inside the neck.
  add(g, new SphereGeometry(HEAD.radius, 24, 9, 0, 2 * Math.PI, 0, 9 / 11 * Math.PI), head, 0, HEAD.y, 0);
}
/** A band round a body, square in section. One that reaches the neck closes the
 * body under it. */
const band = (g, radius, inner, middle, height, paint) => {
  const foot = middle - height / 2, top = middle + height / 2;
  return turn(g, [[[inner, foot], [radius, foot]], [[radius, foot], [radius, top]], [[radius, top], [inner, top]]], paint, SIDES);
};

function operator(g) {
  const coat = [[0.40, 0.05], [0.348, 0.28], [0.31, 0.6], [0.265, 0.9], [0.20, 1.17]];
  // The coat hangs open 0.30 m at the hem and 0.13 at the top, which is one
  // angle all the way up, over an iron body 3 cm behind it.
  const gap = 20;
  base(g, coat, C.bone);
  turn(g, [[...skin(coat), [0.16, 1.195], [0.11, 1.205]]], C.oxide, 32, gap, 360 - gap);
  const lining = skin(coat, 0.03);
  turn(g, [lining], C.dark, 4, -gap - 4, gap + 4);
  const edge = (outline, degrees) => outline.map(([r, y]) => V(r * Math.cos(degrees * radians), y, r * Math.sin(degrees * radians)));
  for (const side of [1, -1]) {
    // The coat's own edge has the line, so its thickness has none.
    const rows = [edge(lining, side * gap), edge(skin(coat), side * gap)];
    flat(add(g, sheet(side < 0 ? rows : rows.reverse()), C.oxide));
    // The collar's leaf, from the middle of the back to the front, where it is
    // cut back to the coat. It is highest beside the head, and it turns where
    // the coat does, so that the two meet in a clean line.
    const top = Array.from({ length: 14 }, (_, i) => 180 - 10 * i)
      .map(degrees => [degrees, degrees < 80 ? 1.50 - 0.01 * (80 - degrees) : 1.44 - 0.06 * Math.cos((180 - degrees) / 100 * Math.PI)]);
    const row = (up, out) => top.map(([degrees, y]) => {
      const height = up ? y : 1.08, r = 0.20 + 0.11 * (height - 1.08) / 0.42 - out;
      return V(r * Math.cos(degrees * radians), height, side * r * Math.sin(degrees * radians));
    });
    // It comes to one edge at the top, which has one line.
    const [foot, back, tip] = [row(0, 0), row(0, 0.03), row(1, 0)];
    const pieces = [[foot, tip], [tip, back], [[foot.at(-1), back.at(-1)], [tip.at(-1), tip.at(-1)]]];
    add(g, mergeGeometries(pieces.map(rows => sheet(side < 0 ? rows : rows.map(row => [...row].reverse())))), C.oxideD);
    const flap = seat(g, coat, side * 62, 0.62);
    box(flap, 0.04, 0.05, 0.14, C.oxideD, PROUD - 0.02, 0, 0);
  }
  for (const y of [0.65, 0.82, 0.99]) {
    turn(seat(g, coat, -gap - 14, y), [[[0.03, 0.005], [0, PROUD]]], C.brass, 10).rotation.z = -Math.PI / 2;
  }
}

function agent(g) {
  const body = [[0.30, 0.05], [0.29, 0.35], [0.28, 0.6], [0.262, 0.85], [0.23, 1.17]];
  base(g, body, C.dark);
  turn(g, [skin(body)], C.teal, SIDES);
  band(g, 0.30, NECK - 0.01, 1.12, 0.10, C.dark);
  band(g, 0.30, 0.25, 0.62, 0.09, C.dark);
  box(seat(g, body, 0, 0.86), 0.05, 0.22, 0.20, C.tealD, PROUD - 0.01, 0, 0);
  // Lit two thirds of the way round, so that it is seen from the side too.
  const eye = HEAD.radius + 0.02, inner = 0.2, foot = 1.39, top = 1.53;
  turn(g, [[[inner, foot], [eye, foot]], [[eye, foot], [eye, top]], [[eye, top], [inner, top]]], C.win, 16, -120, 120, true);
}

function reviewer(g) {
  const body = [[0.33, 0.05], [0.303, 0.3], [0.28, 0.6], [0.247, 0.9], [0.20, 1.17]];
  base(g, body, C.bone);
  turn(g, [skin(body)], C.slate, SIDES);
  band(g, 0.24, NECK - 0.01, 1.12, 0.09, C.bone2);
  laid(g, body, [0.35, 0.6, 0.85, 1.10].map(y => [0, y]), 0.36, 6, C.bone);
  for (const y of [0.88, 0.75, 0.62]) line(g, body, 0, y, 0.22);
  // The lens stands before the right eye, on a stem from the collar.
  const lens = add(g, new TorusGeometry(0.20, 0.0125, 8, 28), C.brass, 0.25, 1.50, 0.08);
  lens.rotation.y = Math.PI / 2;
  rod(g, [0.21, 1.15, 0.08], [0.25, 1.30, 0.08], 0.015, C.brass, 6);
}
/** A ruled line on what is hung on a body. */
function line(g, body, degrees, y, width) {
  const half = width / 2 / radiusAt(body, y) / radians, r = radiusAt(body, y) + PROUD + 0.004;
  flat(turn(g, [[[r + 0.001, y - 0.01], [r, y + 0.01]]], C.dark, 5, degrees - half, degrees + half));
}

function holder(g) {
  const body = [[0.36, 0.05], [0.328, 0.3], [0.30, 0.6], [0.265, 0.9], [0.22, 1.17]];
  base(g, body, C.bone);
  turn(g, [skin(body)], C.dark, SIDES);
  band(g, 0.26, NECK - 0.01, 1.12, 0.09, C.mustard);
  const sash = Array.from({ length: 9 }, (_, i) => [42 - 9 * i, 1.08 - 0.12 * i]);
  laid(g, body, sash, 0.12, 2, C.mustard);
  // The key hangs from the sash: a bow, a stem and its bit. It is in bone, since
  // brass is lost on mustard.
  const key = group(seat(g, body, 0, 0.55), 0.04, 0, 0);
  const bow = turn(key, [[[0.07, -0.05], [0.07, 0]], [[0.07, 0], [0.032, 0]]], C.bone, 12);
  bow.position.y = 0.08;
  bow.rotation.z = -Math.PI / 2;
  box(key, 0.05, 0.165, 0.04, C.bone, -0.025, -0.0675, 0);
  box(key, 0.05, 0.06, 0.06, C.bone, -0.025, -0.11, 0.05);
  turn(g, [[[0.20, 1.56], [0.36, 1.56]], [[0.36, 1.56], [0.345, 1.63]], [[0.345, 1.63], [0.22, 1.63]]], C.dark, SIDES);
  turn(g, [[[0.237, 1.63], [0.235, 1.67]], [[0.235, 1.67], [0.20, 1.67]]], C.mustard, 24);
  turn(g, [[[0.22, 1.67], [0.205, 1.75]], [[0.205, 1.75], [0, 1.75]]], C.dark, 24);
}

const kinds = { operator, agent, reviewer, holder };

/** One of the four kinds of figure: `operator`, `agent`, `reviewer` or
 * `holder`, who has the authority to merge. */
export function figure(parent, kind) {
  const g = group(parent);
  kinds[kind](g);
  return g;
}

/** The outline of a figure in few triangles, for its shadow on the ground. */
export function figureShadow(parent, kind) {
  const g = group(parent), [hemRadius, shoulder] = { operator: [0.40, 0.20], agent: [0.30, 0.30], reviewer: [0.33, 0.24], holder: [0.36, 0.26] }[kind];
  cyl(g, shoulder, hemRadius, 1.17, 10, C.dark, 0, 0.585, 0);
  add(g, new SphereGeometry(HEAD.radius, 10, 6), C.dark, 0, HEAD.y, 0);
  if (kind === "operator") cyl(g, 0.31, 0.20, 0.42, 10, C.dark, 0, 1.29, 0);
  if (kind === "holder") cyl(g, 0.36, 0.36, 0.07, 10, C.dark, 0, 1.595, 0);
  if (kind === "reviewer") add(g, new TorusGeometry(0.20, 0.0125, 3, 12), C.dark, 0.25, 1.50, 0.08).rotation.y = Math.PI / 2;
  return g;
}
