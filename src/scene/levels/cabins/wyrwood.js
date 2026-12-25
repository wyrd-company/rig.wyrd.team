// Wyrwood, from its roots to its crown, as design/briefs/finish-cabins.md has
// it. Points are in the tree's own frame, whose origin is the vault's middle,
// at (1, 10.6, 0). The brief gives heights above the ground.
import { CatmullRomCurve3, LineCurve3, QuadraticBezierCurve3 } from "three";
import { colors } from "../../../proof/tokens.js";
import { bolts } from "../../shapes.js";
import { C, V, add, cyl, flat } from "./cast.js";
import { crown, crownShadow, masses } from "./crown.js";
import { across, along, loft, ring, skin } from "./loft.js";

const GROUND = 10.6;
const local = ([x, y, z]) => V(x - 1, y - GROUND, z);
const foot = [1, 13.85, 0];
// The line the lantern lines, the credentials wire and the rack were laid out round.
const spine = new CatmullRomCurve3([
  [-4, 21.5, 0.4], [-4.3, 26, 0.2], [-3.8, 31, -0.3], [-4.4, 35.5, 0.6], [-6.2, 40, 2.4], [-7.6, 44.5, 4.2],
].map(local));

// --- The trunk ------------------------------------------------------------------

/** Where a line that only climbs is at a height. */
function climb(curve, y) {
  let low = 0, high = 1;
  for (let i = 0; i < 40; i++) {
    const t = (low + high) / 2;
    if (curve.getPoint(t).y < y) low = t; else high = t;
  }
  return { at: curve.getPoint(low), way: curve.getTangent(low) };
}
// It leans from the vault to the deck and is upright above it. The bend is
// inside the hull, from its underside to the deck's own thickness.
const lean = new LineCurve3(local(foot).lerp(spine.points[0], -0.1), spine.points[0]);
const BEND = [18.2, 22.1];
const bend = new QuadraticBezierCurve3(climb(lean, BEND[0] - GROUND).at, spine.points[0], climb(spine, BEND[1] - GROUND).at);
export function trunkAt(height) {
  return climb(height <= BEND[0] ? lean : height < BEND[1] ? bend : spine, height - GROUND);
}

const RADII = [
  [14, 1.10], [20, 1.05], [22, 1.02], [24, 0.97], [26, 0.91], [28, 0.85], [30, 0.80], [33, 0.71],
  [34.6, 0.67], [36, 0.65], [38, 0.61], [40, 0.55], [44.5, 0.40],
];
export function trunkRadius(height) {
  const i = Math.max(1, RADII.findIndex(([h]) => h >= height)), [[a, ra], [b, rb]] = [RADII[i - 1], RADII[i]];
  return ra + (rb - ra) * (height - a) / (b - a);
}

// One of the five ridges and the hollow beside it: degrees round the trunk, and
// how far under its radius the bark is. A ridge is steep on one side, where the
// ink runs, and comes down softly on the other.
const HOLLOW = 0.07, RIDGES = 5;
const RIDGE = [[-11, 1], [-8, 0.8], [-5, 0], [1, 0.15], [14, 1], [30, 1], [46, 1]];
const SIDES = RIDGES * RIDGE.length;
const TOP = 44.5, LIMBS = 40.2, FADES = 3;
const rad = Math.PI / 180;
/** The ridges make one turn from the vault to the first limb, and fade out over
 * the last of it. They start where the credentials wire and the two root collars
 * find bark under them. */
const wind = height => 360 * (height - 37.2) / (LIMBS - foot[1]) - 2.6;
const HEIGHTS = [
  13.5, 14.3, 15.1, 15.8, 16.5, 17.3, 18.1, 18.9, 19.6, 20.2, 20.7, 21.2, 21.8, 22.4, 23.2, 24.2, 25, 25.7, 26.4, 27,
  27.7, 28.5, 29.2, 29.8, 30.4, 31, 31.6, 32.3, 33, 33.8, 34.6, 35.2, 35.8, 36.5, 37.2, 38, 38.7, 39.3, 39.9, 40.5, 41.4, 42.8, TOP,
];

function bark(height) {
  const { at, way } = trunkAt(height), depth = HOLLOW * Math.max(0, Math.min(1, (LIMBS - height) / FADES)), radius = trunkRadius(height);
  // At the vault it is cut level, to stand on the ball.
  const t = Math.min(1, (height - HEIGHTS[0]) / 6), upright = 1 - t * t * (3 - 2 * t);
  const [a, b] = across(way.lerp(V(0, 1, 0), upright).normalize(), V(1, 0, 0));
  return Array.from({ length: SIDES }, (_, j) => {
    const [offset, down] = RIDGE[j % RIDGE.length], r = radius - depth * down;
    const angle = (360 / RIDGES * Math.floor(j / RIDGE.length) + offset + wind(height)) * rad;
    return at.clone().addScaledVector(a, r * Math.cos(angle)).addScaledVector(b, r * Math.sin(angle));
  });
}
/** A point on the bark at a height, on the side that faces `toward`, and which way it faces. */
function onBark(height, toward) {
  const { at, way } = trunkAt(height), [out, side] = across(way, toward);
  return { at: at.addScaledVector(out, trunkRadius(height) - HOLLOW), out, side, up: way };
}

// The hollow beside the ridge, the row of the trunk it starts at, and how many
// rows it runs. Each is painted along one line of the bark's own corners. Two are
// on the side the cabins stop sees, and two on the side the tree's own view does.
const STROKES = [[0, 5, 3, 3], [3, 5, 14, 5], [0, 5, 21, 5], [3, 5, 35, 4]];
const PALER = colors["sky-night-haze"];
function strokes(parent, rows) {
  const corners = [], faces = [];
  for (const [ridge, column, first, count] of STROKES) {
    const j = ridge * RIDGE.length + column, start = corners.length;
    for (let i = 0; i <= count; i++) {
      const row = rows[first + i], middle = row[j], sides = [row[(j + SIDES - 1) % SIDES], row[(j + 1) % SIDES]];
      const out = middle.clone().sub(trunkAt(HEIGHTS[first + i]).at).normalize().multiplyScalar(0.015);
      const wide = i % count ? 0.03 : 0;
      for (const p of [sides[0], middle, sides[1]])
        corners.push(middle.clone().lerp(p, p === middle ? 0 : wide / middle.distanceTo(p)).add(out));
    }
    // Pointed at both ends.
    for (let i = 0; i < count; i++) for (const a of [start + 3 * i, start + 3 * i + 1]) {
      if (i) faces.push(a, a + 1, a + 4);
      if (i < count - 1) faces.push(a, a + 4, a + 3);
    }
  }
  flat(add(parent, skin(corners, faces), PALER));
}

// Ovals on the side the cabins stop sees, each with a lip and a hollow in it. The
// highest is beside the two leads that come out there.
const KNOTS = [[17.5, V(0.1, 0, -1)], [29, V(0.25, 0, -1)], [37, V(0.82, 0, -0.57)]];
function knot(parent, height, toward) {
  const { at, out, side, up } = onBark(height, toward);
  const oval = (size, proud) => Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6;
    return at.clone().addScaledVector(out, proud).addScaledVector(side, 0.175 * size * Math.cos(angle)).addScaledVector(up, 0.25 * size * Math.sin(angle));
  });
  // It faces out, so its rings go round `out`, from the bark to the lip and in again.
  const rings = [oval(1, -0.06), oval(0.86, 0.04), oval(0.66, 0.08), oval(0.42, 0.02)].map(points => points.reverse());
  add(parent, loft(rings.reverse()), C.wood);
}

/** An iron ring that lies on a deck round the trunk, and closes its hole. */
function collar(parent, name, deck, radius, high, size) {
  const { at } = trunkAt(deck + high / 2);
  cyl(parent, radius, radius, high, 40, C.dark, at.x, at.y, at.z).name = name;
  const reach = (radius + trunkRadius(deck)) / 2;
  bolts(parent, [1, 3, 5, 7].map(i => [
    at.x + reach * Math.cos(i * Math.PI / 4), at.y + high / 2, at.z + reach * Math.sin(i * Math.PI / 4),
  ]), size, C.brass, [0, 1, 0], { laid: true });
}

// --- The roots ------------------------------------------------------------------

const BALL = 3.3;   // the vault's sphere
// Which way each goes from the trunk, in degrees from x toward z, and how high
// above the ball's middle its end is. They pass between the vault's four
// supports, and the one in front stops over its door.
const ROOTS = [[4, 1.45, 9], [90, 2.1, -4], [176, 1.2, -9], [268, 1.32, 8]];
const THICK = [0.42, 0.13], thick = t => THICK[1] + (THICK[0] - THICK[1]) * (1 - t) ** 1.25;
const paths = ROOTS.map(([way, low, sway]) => {
  const end = Math.acos((low + THICK[1]) / (BALL + THICK[1]));
  // It comes down out of the trunk onto the ball, and lies on it from there.
  return new CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => {
    const t = i / 7, angle = 0.14 + (end - 0.14) * t, turn = (way + sway * Math.sin(t * Math.PI * 1.4)) * rad;
    return V(Math.sin(angle) * Math.cos(turn), Math.cos(angle), Math.sin(angle) * Math.sin(turn))
      .multiplyScalar(BALL + 0.75 * thick(t) + 0.5 * Math.max(0, 1 - 2.5 * t) ** 2);
  }));
});
/** A place on the ball under each root, near its end. */
export const rootSeats = paths.map(path => path.getPointAt(0.85).setLength(BALL));
function root(parent, path, index) {
  const outward = t => path.getPointAt(t).normalize();
  const rings = along(path, 9, 10, thick, outward);
  // Blunt and round.
  const at = path.getPointAt(1), on = path.getTangentAt(1);
  for (const [forward, r] of [[0.55, 0.8], [0.9, 0.4]])
    rings.push(ring(at.clone().addScaledVector(on, forward * THICK[1]), on, outward(1), 10, r * THICK[1]));
  add(parent, loft(rings), C.wood).name = "root-" + (index + 1);
}

// --- The limbs ------------------------------------------------------------------

// The lantern falls rise past the crown when the levels separate. The limbs are
// spread on the far side of their path. Each ends in the leaf mass of its number.
const tips = [
  [-11.5, 47, 7.6], [-5, 49.5, 8.2], [-10.2, 50.5, 7.2], [-3.6, 45.5, 5.5], [-8.2, 45.2, 5.2], [-7.5, 52, 6.2],
].map(local);
export const limbs = tips.map((tip, i) => {
  const t = 0.78 + (i % 3) * 0.09, start = spine.getPointAt(t), run = tip.clone().sub(start), chord = run.clone().normalize();
  // It leaves the way the trunk goes, and bends once toward its leaves.
  const [aside] = across(chord, spine.getTangentAt(t));
  const path = new QuadraticBezierCurve3(start, start.clone().addScaledVector(run, 0.42).addScaledVector(aside, 0.5), tip);
  // Where it goes into its leaves it forks. One twig keeps to the limb's end.
  const { at, size } = masses[i], inside = t => {
    const p = path.getPointAt(t).sub(at);
    return Math.hypot(p.x, p.y / 0.72, p.z) < size;
  };
  let fork = 1;
  while (inside(fork)) fork -= 0.01;
  return { path, tip, fork: fork - 0.2 / path.getLength() };
});
const LENGTHS = [0, 0.06, 0.12, 0.19, 0.27, 0.42, 0.6, 0.8, 1];
function limb(parent, { path, tip, fork }, index) {
  // A flare at the trunk, and an even taper from there. The rings are close where it bends out.
  const thick = t => 0.16 + 0.13 * (1 - t) + 0.13 * Math.max(0, 1 - 4 * t) ** 2;
  add(parent, loft(LENGTHS.map(t => ring(path.getPointAt(fork * t), path.getTangentAt(fork * t), V(1, 0, 0), 20, thick(t))), false), C.wood);
  const at = path.getPointAt(fork), on = path.getTangentAt(fork), [, side] = across(on, V(0, 1, 0));
  const { at: middle } = masses[index], turn = index % 2 ? 1 : -1;
  const ends = [tip, middle.clone().addScaledVector(side, 0.9 * turn).addScaledVector(on, 0.3)];
  for (const [i, end] of ends.entries()) {
    const knee = at.clone().lerp(end, 0.4).addScaledVector(side, (i ? 0.16 : -0.16) * turn);
    const twig = new QuadraticBezierCurve3(at.clone().addScaledVector(on, -0.12), knee, end);
    add(parent, loft(along(twig, 2, 10, t => 0.135 - 0.075 * t), false), C.wood);
  }
}

export function tree({ frame, joint }) {
  // The trunk alone is held clear of the rack and the cabins. It ends round,
  // inside the lowest leaf mass.
  const rows = HEIGHTS.map(bark), { at, way } = trunkAt(TOP), last = rows.at(-1);
  const round = [[0.2, 0.85], [0.38, 0.4]].map(([on, size]) => last.map(p => at.clone().lerp(p, size).addScaledVector(way, on)));
  const trunk = add(frame, loft([...rows, ...round]), C.wood);
  joint("trunk", trunk);
  strokes(trunk, rows);
  for (const [height, toward] of KNOTS) knot(trunk, height, toward);
  collar(frame, "collar-overlay", 22.12, 1.14, 0.2, 0.09);
  collar(frame, "collar-bench", 34.6, 1, 0.3, 0.13);
  paths.forEach((path, i) => root(frame, path, i));
  limbs.forEach((it, i) => limb(frame, it, i));
  crown(frame);
}

/** The same outline, in as few faces as its shadow on the ground needs. */
export function treeShadow({ frame }) {
  const heights = HEIGHTS.filter((_, i) => i % 4 === 0 || i === HEIGHTS.length - 1);
  add(frame, loft(heights.map(h => { const { at, way } = trunkAt(h); return ring(at, way, V(1, 0, 0), 8, trunkRadius(h)); })), C.wood);
  for (const { path } of limbs) add(frame, loft(along(path, 3, 6, t => 0.3 - 0.14 * t)), C.wood);
  crownShadow(frame);
}
