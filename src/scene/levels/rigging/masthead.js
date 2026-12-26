// What is at the masthead: the light every lantern's line starts from, the
// pennants' pole beside it, and the four pennants. The light stands on the mast
// and nothing may be above it but sky, so its height is fixed.
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, SphereGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet, turn } from "../../figures.js";
import { C, V, add, box, cyl, flat, group, rod } from "../cabins/cast.js";
import { deck, elevations, mastRadius } from "./structure.js";

const SIDES = 28;
/** The light's origin and its foot's underside, which is the mast's top. */
export const lightHeight = 65, lightFoot = -0.36;
/** The underside of its gallery, which the lantern lines come out of, and its floor. */
export const galleryFoot = -0.24, galleryFloor = -0.19;
const footRadius = 0.39, gallery = 0.44, drum = 0.36;

/** The masthead light. Its iron is laid on as paint, as the lanterns' is: from the
 * ground its ink would be wider than the panes and put the light out. */
export function light({ frame, joint }) {
  // The light by itself, without the lines that hang from it, which Merge's stop
  // leaves out of focus.
  const lamp = group(frame);
  joint("light", lamp);
  // A corner of the foot is turned to where a bracket of the skills wire stands.
  const foot = flat(cyl(lamp, footRadius, footRadius, 0.12, SIDES, C.dark, 0, -0.30, 0));
  foot.rotation.y = 0.0461;
  joint("foot", foot);
  const rail = group(lamp);
  joint("gallery", rail);
  flat(turn(rail, [[[footRadius - 0.09, galleryFoot], [gallery, galleryFoot]], [[gallery, galleryFoot], [gallery, galleryFloor]], [[gallery, galleryFloor], [drum - 0.01, galleryFloor]]], C.dark, SIDES));
  // The rail stands on the gallery's edge and no further out.
  const [low, high, inner] = [-0.06, -0.03, gallery - 0.03];
  flat(turn(rail, [[[inner, low], [gallery, low]], [[gallery, low], [gallery, high]], [[gallery, high], [inner, high]], [[inner, high], [inner, low]]], C.dark, SIDES));
  for (let i = 0; i < 7; i++) {
    const a = (i + 0.5) * 2 * Math.PI / 7, r = gallery - 0.015;
    flat(box(rail, 0.026, 0.13, 0.026, C.dark, r * Math.cos(a), -0.125, r * Math.sin(a))).rotation.y = -a;
  }
  // The panes. The skills wire leaves through them, between two ribs, and is
  // seated in them, which the clearance check reads of a lathe and not of an open
  // cylinder.
  add(lamp, new LatheGeometry([-0.19, 0.32].map(y => new Vector2(drum, y)), SIDES), C.win, 0, 0, 0, true);
  for (let i = 0; i < 5; i++) {
    const a = 0.07 + i * 2 * Math.PI / 5;
    flat(box(lamp, 0.05, 0.51, 0.05, C.dark, drum * Math.cos(a), 0.06, drum * Math.sin(a))).rotation.y = -a;
  }
  // The sloped ring, and the dome on it. The ring's underside rises to the drum,
  // which leaves the skills wire its room.
  flat(turn(lamp, [[[drum - 0.01, 0.318], [0.46, 0.29]], [[0.46, 0.29], [drum, 0.37]]], C.dark, SIDES));
  const dome = Array.from({ length: 8 }, (_, i) => i / 7 * Math.PI / 2 * 0.94).map(t => [drum * Math.cos(t), 0.37 + 0.27 * Math.sin(t)]);
  flat(turn(lamp, [dome], C.brass, SIDES));
  flat(add(lamp, new SphereGeometry(0.05, 10, 6), C.brass, 0, 0.69, 0));
}
export function lightShadow({ frame }) {
  // Whole at Merge, whose stop has the light in focus by its joint.
  frame.userData.casts = "light";
  cyl(frame, gallery, footRadius, 0.17, 12, C.dark, 0, -0.275, 0);
  cyl(frame, drum, drum, 0.5, 12, C.dark, 0, 0.05, 0);
  cyl(frame, 0.12, 0.46, 0.35, 12, C.dark, 0, 0.465, 0);
}

/** Where the pole stands beside the light, from the mast's middle. */
export const poleAt = V(-0.54, 64.8 - deck, 0.1);
const poleRadius = 0.05;
export function pole({ frame, joint }) {
  joint("pole", add(frame, new CylinderGeometry(poleRadius, poleRadius, 4.07, 10, 1, true), C.brass, 0, -1.915, 0));
  joint("cap", cyl(frame, 0.07, 0.07, 0.05, 10, C.brass, 0, 0.125, 0));
  // Two arms toward the mast's middle: the upper ends in the light's iron foot
  // and the lower in the mast.
  const away = Math.hypot(poleAt.x, poleAt.z), arm = (y, radius) => {
    const reach = (away - radius + 0.015) / away;
    return rod(frame, [0, y, 0], [-poleAt.x * reach, y, -poleAt.z * reach], poleRadius, C.dark, 8);
  };
  joint("arm", arm(-0.1, footRadius));
  joint("lower-arm", arm(-3.9, mastRadius("landing-merge", poleAt.y - 3.9 + deck - elevations.get("landing-merge"))));
  // The halyard runs on the side away from the light, over a pulley to a cleat.
  const side = -poleRadius - 0.03;
  const sheave = cyl(frame, 0.05, 0.05, 0.05, 8, C.dark, side, 0.04, 0);
  sheave.rotation.x = Math.PI / 2;
  const cord = box(frame, 0.022, 3.6, 0.022, C.bone2, side - 0.03, -1.78, 0);
  cord.geometry.setIndex([...cord.geometry.index.array].filter((_, i) => i < 12 || i >= 24));
  box(frame, 0.1, 0.05, 0.05, C.dark, side + 0.01, -3.58, 0);
  box(frame, 0.04, 0.24, 0.05, C.dark, side - 0.03, -3.58, 0);
}

/** Which of the four it is, how many bars it carries, in what paint. */
const cloths = [[C.bone, 1, C.dark], [C.mustard, 2, C.dark], [C.oxide, 3, C.bone], [C.teal, 4, C.bone]];
/** One pennant to the next, down the pole. */
export const pennantPitch = 0.98;
// A swallow's tail, 0.8 m deep where it is widest, in one gentle wave.
const hoist = -0.09, fly = -2.8, notch = -2.05, thick = 0.02;
const upper = x => -0.02 + 0.03 * Math.sin((x - hoist) * 2.3 + 0.465), wave = x => 0.09 * Math.sin((x - hoist) * 2.3 + 0.465) - 0.03;
const waveSlope = x => 0.09 * 2.3 * Math.cos((x - hoist) * 2.3 + 0.465);
const lower = x => upper(x) - 0.74, middle = x => upper(x) - 0.37;
const run = (from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => from + (to - from) * i / steps);
/** A strip of cloth between two edges, at `side` times `out` from its middle. */
const strip = (xs, low, high, side, out) => {
  const rows = [low, high].map(edge => xs.map((x, i) => V(x, edge(x, i), wave(x) + side * out)));
  return sheet(side > 0 ? rows : rows.map(row => row.reverse()));
};
/** The same strip on both sides, laid on the cloth as paint. */
const laid = (frame, xs, low, high, paint) =>
  flat(add(frame, mergeGeometries([1, -1].map(side => strip(xs, low, high, side, thick / 2 + 0.006))), paint));
export function pennant({ frame, siblings, part, joint }) {
  const [paint, count, mark] = cloths[siblings.indexOf(part) % cloths.length];
  // The body runs to the notch in even columns, and the two tails on from there.
  const body = run(hoist, notch, 10), tail = run(notch, fly, 3), whole = [...body, ...tail.slice(1)];
  const inner = edge => (x, i) => middle(notch) + (edge(fly) - middle(notch)) * i / 3;
  // One piece, so that no line is drawn where the tails begin.
  const face = side => {
    const at = (edge, xs) => xs.map((x, i) => V(x, edge(x, i), wave(x) + side * thick / 2));
    const low = at(lower, whole), high = at(upper, whole), cut = [at(inner(lower), tail), at(inner(upper), tail)];
    const quad = (a, b, c, d) => [a, b, c, a, c, d], last = body.length - 1, corners = [];
    for (let i = 0; i < last; i++) corners.push(...quad(low[i], high[i], high[i + 1], low[i + 1]));
    // The last column takes in the notch between its two far corners.
    corners.splice(-6, 6, low[last - 1], high[last - 1], cut[0][0], high[last - 1], high[last], cut[0][0], low[last - 1], cut[0][0], low[last]);
    for (let i = 0; i < 3; i++) corners.push(...quad(cut[1][i], high[last + i], high[last + i + 1], cut[1][i + 1]), ...quad(low[last + i], cut[0][i], cut[0][i + 1], low[last + i + 1]));
    if (side < 0) for (let i = 0; i < corners.length; i += 3) [corners[i + 1], corners[i + 2]] = [corners[i + 2], corners[i + 1]];
    const cloth = new BufferGeometry().setFromPoints(corners);
    cloth.setAttribute("normal", new Float32BufferAttribute(corners.flatMap(({ x }) => V(-waveSlope(x), 0, 1).normalize().multiplyScalar(side).toArray()), 3));
    return cloth;
  };
  const edge = (xs, y, up) => {
    const rows = [1, -1].map(side => xs.map((x, i) => V(x, y(x, i), wave(x) + side * thick / 2)));
    return sheet(up ? rows : rows.reverse());
  };
  const luff = sheet([1, -1].map(side => [lower, upper].map(y => V(hoist, y(hoist), wave(hoist) + side * thick / 2))));
  const rims = [luff, edge(whole, upper, true), edge(whole, lower, false), edge(tail, inner(upper), false), edge(tail, inner(lower), true)];
  add(frame, mergeGeometries([face(1), face(-1), ...rims.map(rim => rim.toNonIndexed())]), paint);

  // The bars, which are the order an agent reads the four in, and the hem.
  for (let i = 0; i < count; i++) {
    const x = hoist - 0.3 - 0.26 * i;
    laid(frame, [x, x - 0.13], x => lower(x) + 0.14, x => upper(x) - 0.14, mark);
  }
  laid(frame, [hoist - 0.09, hoist - 0.11], x => lower(x) + 0.04, x => upper(x) - 0.04, C.dark);
  const hem = [hoist - 0.11, ...whole.slice(1, -1), fly + 0.2];
  for (const [line, off] of [[upper, -0.055], [lower, 0.035]]) laid(frame, hem, x => line(x) + off, x => line(x) + off + 0.02, mark);

  // Two rings on the pole.
  for (const [name, y] of [["upper-ring", upper(hoist) - 0.09], ["lower-ring", lower(hoist) + 0.09]]) {
    const ring = turn(frame, [[[0.052, -0.03], [0.1, 0]], [[0.1, 0], [0.052, 0.03]]], C.dark, 10);
    ring.position.y = y;
    joint(name, ring);
  }
}
export function pennantShadow({ frame }) {
  const at = (x, y) => V(x, y, wave(x)), rows = [[at(fly, lower(fly)), at(hoist, lower(hoist))], [at(notch, middle(notch)), at(hoist, middle(hoist))], [at(fly, upper(fly)), at(hoist, upper(hoist))]];
  add(frame, mergeGeometries([sheet(rows), sheet(rows.map(r => [...r].reverse()))]), C.dark);
}
