// A landing: a floor on a ribbed tub, a rail round it that opens to the ladder,
// and a beam to a clamp on the mast. The five are one body, and what stands on
// each tells them apart. `design/briefs/finish-rigging.md`, "The landings", has
// the sizes. +x points out from the mast and +z follows the climb.
import { CircleGeometry, Curve, PlaneGeometry, TubeGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet, turn } from "../../figures.js";
import { bolts } from "../../shapes.js";
import { C, V, add, box, cyl, flat, group, prism } from "../cabins/cast.js";
import { mastRadius } from "./structure.js";

const radius = 1.75;
/** From the mast's middle to a landing's: a hand beyond the outside stringer. */
export const ladderEdge = 2.1;
export const reach = ladderEdge + 0.15 + radius;

// Leave one bay of the rail open on the mast side.
const bays = 10;
export const handrail = 1;
const railRadius = 1.64, sweep = 2 * Math.PI - 0.72;
export const rim = Array.from({ length: bays + 1 }, (_, i) => {
  const a = (i / bays - 0.5) * sweep;
  return { a, point: V(railRadius * Math.cos(a), handrail, railRadius * Math.sin(a)) };
});

/** The floor with its rolled rim, down to the hoop. The rim's lower band and the
 * tub's upper step are in one line to 3 mm, so they are one surface. */
function floor(frame) {
  // 64 sides have a corner at the edge where a bracket of the skills wire stands.
  const top = new CircleGeometry(radius, 64).rotateX(-Math.PI / 2);
  const deck = turn(frame, [[[1.40, -0.32], [radius, -0.10]], [[radius, -0.10], [radius, 0]]], C.bone2, 64);
  deck.geometry = mergeGeometries([top, deck.geometry]);
  return deck;
}
function tub(frame) {
  // The foot of the tub, and the iron hoop where the two steps meet. Seen from
  // the ground a landing is mostly these, so both steps are pale.
  const foot = new CircleGeometry(1.10, 52).rotateX(Math.PI / 2).translate(0, -0.50, 0);
  const lower = turn(frame, [[[1.10, -0.50], [1.40, -0.32]]], C.bone2, 52);
  lower.geometry = mergeGeometries([foot, lower.geometry]);
  // The hoop and the ribs have no ink. From the ground it would cover the pale step between them.
  flat(turn(frame, [[[1.33, -0.363], [1.43, -0.363]], [[1.43, -0.363], [1.43, -0.303]]], C.dark, 52));
  // Ten ribs stand 4 cm out of the upper step, from the hoop up into the rim.
  // The faces that lie against the tub and in the hoop are left out.
  const across = (r, y) => [V(r, y, -0.03), V(r, y, 0.03)], side = z => p => p[z];
  const [root, low, head, corner] = [across(1.38, -0.33), across(1.412, -0.36), across(1.70, -0.18), across(radius - 0.002, -0.10)];
  const rib = mergeGeometries([
    [low, head], [head, corner],
    [[low, head].map(side(0)), [root, corner].map(side(0))], [[head, low].map(side(1)), [corner, root].map(side(1))],
  ].map(sheet));
  for (let i = 0; i < 10; i++) flat(add(frame, rib, C.dark)).rotation.y = (i + 0.5) * Math.PI / 5;
}

/** The line of the rail, from the first post to the last. */
class Round extends Curve {
  getPoint(t, target = V(0, 0, 0)) {
    const a = (t - 0.5) * sweep;
    return target.set(railRadius * Math.cos(a), 0, railRadius * Math.sin(a));
  }
}
function rail({ frame, joint }) {
  const line = new Round(), tube = new TubeGeometry(line, 50, 0.05, 9);
  const ends = [0, 1].map(t => new CircleGeometry(0.05, 9, Math.PI / 2).rotateY(t ? 0 : Math.PI).rotateY(-(t - 0.5) * sweep).translate(...line.getPoint(t).toArray()));
  add(frame, mergeGeometries([tube, ...ends]), C.tealD, 0, handrail, 0);
  const half = 0.015, [inner, outer] = [railRadius - half, railRadius + half], [low, high] = [0.5 - half, 0.5 + half];
  const open = sweep / 2 * 180 / Math.PI;
  // Square, without its underside.
  turn(frame, [[[outer, low], [outer, high]], [[outer, high], [inner, high]], [[inner, high], [inner, low]]], C.dark, 50, -open, open);
  for (const [i, { a, point }] of rim.entries()) {
    const post = group(frame, point.x, 0, point.z);
    post.rotation.y = -a;
    joint("post-" + (i + 1), post);
    // No wider, or the last one is in the way off the landing at Own and Prove.
    box(post, 0.14, 0.03, 0.14, C.dark, 0, 0.015, 0);
    // Without its two ends, which are in the plate and the cap.
    const shaft = box(post, 0.09, 0.89, 0.09, C.dark, 0, 0.465, 0).geometry;
    shaft.setIndex([...shaft.index.array].filter((_, i) => i < 12 || i >= 24));
    box(post, 0.12, 0.06, 0.12, C.dark, 0, 0.93, 0);
  }
}

/** The beam from the mast to the middle of the tub, and the clamp at its foot. */
function bracket({ frame, part, joint }) {
  const foot = -1.55, rise = 0.2945, width = 0.2;
  // The clamp is round the mast where the beam comes to it. At a landing's stop
  // the mast is only pale, so the beam ends in the clamp and not in the mast.
  const mast = mastRadius(part.slug, foot), out = mast + 0.08, clamp = group(frame, -reach, foot + rise * out, 0);
  // 0.42 m deep at the clamp and 0.20 where it goes into the tub.
  const start = out - 0.04, middle = foot + rise * start, end = foot + rise * reach;
  joint("bracket", prism(frame, [[start - reach, middle - 0.21], [0, end - 0.085], [0, end + 0.085], [start - reach, middle + 0.21]], width, C.dark, 0, 0, -width / 2));
  joint("clamp", clamp);
  turn(clamp, [[[mast, -0.25], [out, -0.25]], [[out, -0.25], [out, 0.25]], [[out, 0.25], [mast, 0.25]], [[mast, 0.25], [mast, -0.25]]], C.dark, 40);
  // Its bolts are on the side that the stops see.
  const x = Math.cos(1.2), z = Math.sin(1.2);
  bolts(clamp, [0.12, -0.12].map(y => [out * x, y, out * z]), 0.13, C.brass, [x, 0, z]);
}

/** Paint laid on the board's face, in front of what is under it. */
const laid = (board, w, h, paint, x, y, coat) => flat(add(board, new PlaneGeometry(w, h), paint, x, y, 0.03 + 0.004 * coat));

/** The board at Own: cards in three columns, and no word on it. */
function board(frame) {
  const stand = group(frame, 0, 0, -0.92), middle = 0.845;
  stand.rotation.y = 1.25;
  box(stand, 1.1, 0.93, 0.06, C.dark, 0, middle, 0);
  for (const x of [-0.42, 0.42]) {
    const leg = prism(stand, [[-0.235, 0], [-0.165, 0], [-0.025, 1.37], [-0.095, 1.37]], 0.07, C.dark, x + 0.035, 0, 0);
    leg.rotation.y = -Math.PI / 2;
  }
  const columns = [[C.mustard, C.bone2, C.teal], [C.oxide, C.mustard], [C.teal]], pitch = 0.342;
  for (const [i, cards] of columns.entries()) {
    const x = (i - 1) * pitch;
    laid(stand, 0.317, 0.83, C.bone, x, middle, 1);
    laid(stand, 0.25, 0.05, C.bone2, x, 1.20, 2);
    for (const [j, paint] of cards.entries()) {
      const y = 1.06 - 0.22 * j;
      laid(stand, 0.24, 0.16, paint, x, y, 2);
      laid(stand, 0.16, 0.02, C.dark, x, y + 0.025, 3);
      laid(stand, 0.10, 0.02, C.dark, x - 0.03, y - 0.03, 3);
    }
  }
  box(stand, 0.42, 0.13, 0.10, C.brass, 0, 1.355, 0.01);
  return stand;
}
function table(frame) {
  const stand = group(frame, -0.35, 0, 0.91);
  box(stand, 0.15, 0.66, 0.15, C.dark, 0, 0.33, 0);
  box(stand, 1.1, 0.15, 0.65, C.bone, 0, 0.67, 0);
  return stand;
}

export const landing = {
  anchor: V(0.85, 0, -0.75),
  fittings: { mount: V(0.58, 0, 0.12) },
  shadow({ frame }) { cyl(frame, radius, 1.10, 0.5, 24, C.bone2, 0, -0.25, 0); },
  build(ctx) {
    const { frame, part, joint } = ctx;
    joint("floor", floor(frame));
    tub(frame);
    // Eight seams between the boards, which run out from the mast.
    for (let i = 0; i < 8; i++) {
      const z = (i - 3.5) * 2 * radius / 9;
      flat(add(frame, new PlaneGeometry(2 * Math.sqrt(radius ** 2 - z ** 2) - 0.03, 0.03).rotateX(-Math.PI / 2), C.dark, 0, 0.006, z));
    }
    rail(ctx);
    bracket(ctx);
    if (part.slug === "landing-own") joint("board", board(frame));
    if (part.slug === "landing-frame") joint("table", table(frame));
  },
};
