// The mast, its two yards and the ladder round it. They stand behind every
// landing in line, close, so nothing here is more than it takes to stand up.
// `design/briefs/finish-rigging.md`, "What piece 11 builds", has the sizes.
import { CircleGeometry, LatheGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { heights } from "../../../proof/finish.js";
import { beam } from "../../../proof/primitives.js";
import { sheet, turn } from "../../figures.js";
import { bolts } from "../../shapes.js";
import { C, V, add, box, cyl, group } from "../cabins/cast.js";
import { ladderEdge } from "./landing.js";
import { deck, elevations, mastFoot, mastHead, mastTop, upperYardHeight, yardHeight } from "./structure.js";

const SIDES = 26;
const rise = 0.25, start = 34.75, inner = 1.22;
// Delay the turn midway between Frame and Own to leave the bench tools
// in sight. Ease the last flight past the upper yard.
export const angle = y => 0.5 + (y - heights[0]) * 0.51
  - Math.max(0, 2.5 - Math.abs(y - 39.5)) * 0.1
  - Math.max(0, y - elevations.get("landing-review")) * 0.14;
export function spiral(y, r) {
  return V(r * Math.cos(angle(y)), y - deck, r * Math.sin(angle(y)));
}
const radiusAt = y => mastFoot + (mastHead - mastFoot) * y / mastTop;

/** A yard along z: round, thinner toward its ends, in an eight-sided clamp. */
function yard(frame, y, half, middle, end) {
  const spar = turn(frame, [[[end, -half], [middle, 0], [end, half]]], C.dark, 16);
  const tips = [1, -1].map(side => new CircleGeometry(end, 16).rotateX(-side * Math.PI / 2).translate(0, side * half, 0));
  spar.geometry = mergeGeometries([spar.geometry, ...tips]).rotateX(Math.PI / 2);
  spar.position.y = y;
  // Its flats stand 2 cm off the mast.
  const across = (radiusAt(y) + 0.02) / Math.cos(Math.PI / 8);
  const clamp = cyl(frame, across, across, 2 * middle + 0.12, 8, C.dark, 0, y, 0);
  clamp.geometry = clamp.geometry.toNonIndexed();
  clamp.geometry.computeVertexNormals();
  clamp.userData.flats = true;
  return spar;
}

/** One side piece of the ladder, from the deck to Merge in one strip. */
function stringer(ladder, r, steps) {
  const half = 0.045, drop = 0.13, top = heights.at(-1);
  const row = (dr, dy) => Array.from({ length: steps + 1 }, (_, i) => {
    const point = spiral(start + (top - start) * i / steps, r + dr * half);
    point.y += dy * half - drop;
    return point;
  });
  const corners = [row(1, -1), row(1, 1), row(-1, 1), row(-1, -1)];
  const sides = corners.map((foot, i) => sheet([foot, corners[(i + 1) % 4]]));
  const ends = [0, steps].map(i => {
    const [a, b, c, d] = corners.map(points => points[i]);
    return sheet(i ? [[a, d], [b, c]] : [[d, a], [c, b]]);
  });
  return add(ladder, mergeGeometries([...sides, ...ends]), C.dark);
}

export function mast({ frame, joint }) {
  // Both ends are inside what stands there: the foot, and the masthead light's.
  // The solids check closes the ends of a lathe, and not of an open cylinder.
  joint("pole", add(frame, new LatheGeometry([[mastFoot, 0], [mastHead, mastTop]].map(p => new Vector2(...p)), SIDES), C.dark));
  for (let y = 4; y < mastTop; y += 4) {
    const [low, high] = [y - 0.1, y + 0.1], out = r => radiusAt(r) + 0.02;
    turn(frame, [[[radiusAt(low) - 0.035, low], [out(low), low]], [[out(low), low], [out(high), high]], [[out(high), high], [radiusAt(high) - 0.035, high]]], C.dark, SIDES);
  }
  // The locker stands 6 cm from the foot.
  const wide = 2.12;
  joint("step", box(frame, wide, 0.3, wide, C.dark, 0, 0.15, 0));
  box(frame, 1.6, 0.34, 1.6, C.dark, 0, 0.43, 0);
  bolts(frame, [-1, 1].flatMap(x => [-1, 1].flatMap(z => [[x * 0.93, 0.3, z * 0.93], x === z ? [x * 0.93, 0.3, 0] : [0, 0.3, z * 0.93]])), 0.14, C.brass, [0, 1, 0], { laid: true });
  joint("long-yard", yard(frame, yardHeight - deck, 7.5, 0.15, 0.1));
  joint("upper-yard", yard(frame, upperYardHeight - deck, 4.5, 0.13, 0.08));

  const ladder = group(frame), treads = group(ladder);
  joint("ladder", ladder);
  joint("treads", treads);
  // Whole-metre landings always meet a tread's top. Stop at Merge.
  for (let y = start; y <= heights.at(-1); y += rise)
    beam(treads, spiral(y, inner), spiral(y, ladderEdge), 0.24, 0.12, C.bone2).position.y -= 0.06;
  stringer(ladder, inner, 92);
  stringer(ladder, ladderEdge, 112);
}

/** The same outline in few triangles. The treads overlap from above, so the
 * ladder's shadow is that of one ribbon. */
export function mastShadow({ frame }) {
  cyl(frame, mastHead, mastFoot, mastTop, 8, C.dark, 0, mastTop / 2, 0);
  box(frame, 2.12, 0.6, 2.12, C.dark, 0, 0.3, 0);
  box(frame, 0.26, 0.26, 15, C.dark, 0, yardHeight - deck, 0);
  box(frame, 0.22, 0.22, 9, C.dark, 0, upperYardHeight - deck, 0);
  const steps = 53, row = r => Array.from({ length: steps }, (_, i) => spiral(start + i * 2 * rise, r));
  const [near, far] = [row(inner), row(ladderEdge)];
  add(frame, mergeGeometries([sheet([near, far]), sheet([far, near])]), C.dark);
}
