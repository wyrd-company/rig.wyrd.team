// Wyrwood, from its roots to its crown, as design/briefs/finish-cabins.md has
// it. Points are in the tree's own frame, whose origin is the vault's middle,
// at (1, 10.6, 0). The brief gives heights above the ground.
import { CatmullRomCurve3, LineCurve3, QuadraticBezierCurve3 } from "three";
import { colors } from "../../../proof/tokens.js";
import { bolts } from "../../shapes.js";
import { C, V, add, cyl, flat } from "./cast.js";
import { crown, crownShadow, leaves, masses, tuft } from "./crown.js";
import { across, along, evenly, loft, ring, skin } from "./loft.js";

const GROUND = 10.6;
const local = ([x, y, z]) => V(x - 1, y - GROUND, z);
const foot = [1, 13.85, 0];
// The line the lantern lines, the credentials wire and the rack were laid out round.
const spine = new CatmullRomCurve3([
  [-4, 21.5, 0.4], [-4.3, 26, 0.2], [-3.8, 31, -0.3], [-4.4, 35.5, 0.6], [-6.2, 40, 2.4], [-7.6, 44.5, 4.2],
].map(local));

const BALL = 3.3;   // the vault's sphere
// Which way each goes from the trunk, in degrees from x toward z, and how high
// above the ball's middle its end is. They pass between the vault's four
// supports, and the one in front stops over its door.
const ROOTS = [[4, 1.45, 6], [90, 2.1, -4], [176, 1.2, -6], [268, 1.32, 5]];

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
// It leans from the vault to the deck and is upright above it. It bends inside the hull.
const lean = new LineCurve3(local(foot).lerp(spine.points[0], -0.1), spine.points[0]);
const BEND = [18.6, 22.2];
const bend = new QuadraticBezierCurve3(climb(lean, BEND[0] - GROUND).at, spine.points[0], climb(spine, BEND[1] - GROUND).at);
function trunkAt(height) {
  return climb(height <= BEND[0] ? lean : height < BEND[1] ? bend : spine, height - GROUND);
}

const RADII = [
  [14, 1.10], [20, 1.05], [22, 1.02], [24, 0.97], [26, 0.91], [28, 0.85], [30, 0.80], [33, 0.71],
  [34.6, 0.67], [36, 0.65], [38, 0.61], [40, 0.55], [44.5, 0.40],
];
function trunkRadius(height) {
  const i = Math.max(1, RADII.findIndex(([h]) => h >= height)), [[a, ra], [b, rb]] = [RADII[i - 1], RADII[i]];
  return ra + (rb - ra) * (height - a) / (b - a);
}

// One of the five ridges and the hollow beside it: degrees round the trunk, and
// how far under its radius the bark is. A ridge is steep on one side, where the
// ink runs, and comes down softly on the other.
const HOLLOW = 0.07, RIDGES = 5;
const RIDGE = [[-11, 1], [-8, 0.8], [-5, 0], [1, 0.15], [15, 1], [38, 1]];
const SIDES = RIDGES * RIDGE.length;
const TOP = 44.5, LIMBS = 40.2, FADES = 3;
const rad = Math.PI / 180;
/** The ridges make one turn from the vault to the first limb, and fade out over
 * the last of it. They start where the credentials wire and the two root collars
 * find bark under them. */
const wind = height => 360 * (height - 37.2) / (LIMBS - foot[1]) - 2.6;
// Closest where the trunk bends, and where a view comes near it.
const HEIGHTS = [
  13.5, 13.8, 14.2, 14.7, 15.3, 16.2, 17.5, 18.8, 19.7, 20.3, 20.9, 21.4, 21.8, 22.2, 23, 24.2, 25.3, 26.1, 26.9, 28,
  29.3, 30.2, 30.9, 31.7, 32.6, 33.6, 34.5, 35.2, 35.8, 36.5, 37.3, 38.2, 39, 39.6, 40.2, 41, 42.4, TOP,
];

function bark(height) {
  const { at, way } = trunkAt(height), depth = HOLLOW * Math.max(0, Math.min(1, (LIMBS - height) / FADES)), radius = trunkRadius(height);
  // At the vault it is level, and spreads over the ball toward its roots.
  const t = Math.min(1, (height - HEIGHTS[0]) / 6), upright = 1 - t * t * (3 - 2 * t), spread = Math.max(0, 1 - (height - HEIGHTS[0]) / 2) ** 2;
  const [a, b] = across(way.lerp(V(0, 1, 0), upright).normalize(), V(1, 0, 0));
  return Array.from({ length: SIDES }, (_, j) => {
    const step = j % RIDGE.length, [ridge, down] = RIDGE[step], r = radius - depth * down;
    // At the foot the corners stand evenly, for the edge that lies on the ball.
    const offset = ridge + (360 / SIDES * step - 11 - ridge) * Math.min(1, 2 * spread);
    const angle = (360 / RIDGES * Math.floor(j / RIDGE.length) + offset + wind(height)) * rad;
    const out = V().addScaledVector(a, Math.cos(angle)).addScaledVector(b, Math.sin(angle)), p = at.clone().addScaledVector(out, r);
    if (!spread) return p;
    const toward = Math.max(...ROOTS.map(([way]) => out.x * Math.cos(way * rad) + out.z * Math.sin(way * rad)));
    p.addScaledVector(out, spread * (0.32 + 0.24 * toward ** 4));
    if (height === HEIGHTS[0]) p.y = Math.sqrt((BALL - 0.04) ** 2 - p.x ** 2 - p.z ** 2);
    return p;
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
const STROKES = [[0, 5, 4, 3], [3, 5, 14, 3], [0, 5, 18, 3], [3, 5, 31, 3]];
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
  add(parent, loft(rings.reverse(), true, false), C.wood);
}

/** An iron ring that lies on a deck round the trunk, and closes its hole. */
function collar(parent, name, deck, radius, high, size, sides) {
  const { at } = trunkAt(deck + high / 2);
  cyl(parent, radius, radius, high, sides, C.dark, at.x, at.y, at.z).name = name;
  const reach = (radius + trunkRadius(deck)) / 2;
  bolts(parent, [1, 3, 5, 7].map(i => [
    at.x + reach * Math.cos(i * Math.PI / 4), at.y + high / 2, at.z + reach * Math.sin(i * Math.PI / 4),
  ]), size, C.brass, [0, 1, 0], { laid: true });
}

// --- The roots ------------------------------------------------------------------

const THICK = [0.42, 0.13], thick = t => THICK[1] + (THICK[0] - THICK[1]) * (1 - t) ** 1.25;
const paths = ROOTS.map(([way, low, sway]) => {
  const end = Math.acos((low + THICK[1]) / (BALL + THICK[1]));
  // It starts on the ball under the trunk, and lies on it all the way.
  return new CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => {
    const t = i / 7, angle = 0.08 + (end - 0.08) * t, turn = (way + sway * Math.sin(t * Math.PI * 1.4)) * rad;
    return V(Math.sin(angle) * Math.cos(turn), Math.cos(angle), Math.sin(angle) * Math.sin(turn))
      .multiplyScalar(BALL + 0.75 * thick(t));
  }));
});
/** A place on the ball under each root, near its end. */
export const rootSeats = paths.map(path => path.getPointAt(0.85).setLength(BALL));
function root(parent, path, index) {
  const outward = t => path.getPointAt(t).normalize();
  const rings = along(path, evenly(8), 10, thick, outward);
  // Blunt and round.
  const at = path.getPointAt(1), on = path.getTangentAt(1);
  for (const [forward, r] of [[0.55, 0.8], [0.9, 0.4]])
    rings.push(ring(at.clone().addScaledVector(on, forward * THICK[1]), on, outward(1), 10, r * THICK[1]));
  add(parent, loft(rings), C.wood).name = "root-" + (index + 1);
}

// --- The limbs ------------------------------------------------------------------

// The lantern falls rise past the crown when the levels separate. The limbs are
// spread on the far side of their path. Each ends in the leaf mass of its own place in the crown's list.
const tips = [
  [-11.5, 47, 7.6], [-5, 49.5, 8.2], [-10.2, 50.5, 7.2], [-3.6, 45.5, 5.5], [-8.2, 45.2, 5.2], [-7.5, 52, 6.2],
].map(local);
const limbs = tips.map((tip, i) => {
  const t = 0.78 + (i % 3) * 0.09, start = spine.getPointAt(t), run = tip.clone().sub(start), chord = run.clone().normalize();
  // It leaves the way the trunk goes, and bends once toward its leaves.
  const [aside] = across(chord, spine.getTangentAt(t));
  const path = new QuadraticBezierCurve3(start, start.clone().addScaledVector(run, 0.42).addScaledVector(aside, 0.38), tip);
  // It forks inside its leaves. One twig keeps to the limb's end.
  const { at, edge } = masses[i], way = p => p.clone().sub(at).divide(V(1, 0.72, 1)).normalize();
  const inside = t => { const p = path.getPointAt(t); return p.distanceTo(at) < edge(way(p)).distanceTo(at); };
  let fork = 1;
  while (inside(fork)) fork -= 0.01;
  return { path, tip, fork: fork + 0.35 / path.getLength(), from: Math.min(0.42, 0.8 * trunkRadius(start.y + GROUND)) };
});
const LENGTHS = [0, 0.085, 0.165, 0.255, 0.4, 0.57, 0.77, 1];
function limb(parent, { path, tip, fork, from }, index) {
  // A flare at the trunk, and an even taper from there. The rings are close where it bends out.
  const thick = t => 0.16 + 0.13 * (1 - t) + (from - 0.29) * Math.max(0, 1 - 4 * t) ** 2;
  add(parent, loft(along(path, LENGTHS.map(t => fork * t), 16, t => thick(t / fork)), false, false), C.wood).name = "limb-" + (index + 1);
  const at = path.getPointAt(fork), on = path.getTangentAt(fork), [, side] = across(on, V(0, 1, 0));
  const { at: middle } = masses[index], turn = index % 2 ? 1 : -1;
  const ends = [tip, middle.clone().addScaledVector(side, 0.9 * turn).addScaledVector(on, 0.3)];
  for (const [i, end] of ends.entries()) {
    const knee = at.clone().lerp(end, 0.4).addScaledVector(side, (i ? 0.16 : -0.16) * turn);
    const twig = new QuadraticBezierCurve3(at.clone().addScaledVector(on, -0.05), knee, end);
    // Together they fill the limb's end.
    add(parent, loft(along(twig, evenly(i + 1), 10, t => 0.16 - 0.09 * t), false, false), C.wood);
  }
}

// At the cabins stop the trunk's top is in front of the lowest leaf mass. Two
// tufts hang from the mass over the place where they meet. Each is so far to
// the side of the trunk and over its top, and points that way.
const JOIN = 4, FROM_CABINS = V(0.14, -0.13, -0.98).normalize();
const OVERHANG = [[0.3, 0.5, V(0.35, -1, 0)], [-0.26, 0.42, V(-0.5, -1, 0)]];
function overhang(parent) {
  const { at } = trunkAt(TOP), mass = masses[JOIN];
  leaves(parent, JOIN, OVERHANG.flatMap(([x, y, heading], i) => {
    // The mass's own surface, straight in from the cabins stop.
    let near = 3, far = 0;
    const place = off => at.clone().add(V(x, y, 0)).addScaledVector(FROM_CABINS, off);
    const outside = p => p.distanceTo(mass.at) > mass.edge(p.clone().sub(mass.at).divide(V(1, 0.72, 1)).normalize()).distanceTo(mass.at);
    for (let n = 0; n < 24; n++) {
      const middle = (near + far) / 2;
      if (outside(place(middle))) near = middle; else far = middle;
    }
    // In front of the trunk as well.
    return tuft(place(Math.max(near, 0.45) + 0.04), heading, FROM_CABINS, 300 + i, 1.25);
  }));
}

export function tree({ frame, joint }) {
  // The trunk alone is held clear of the rack and the cabins. Its end turns into
  // the leaf mass over it.
  const rows = HEIGHTS.map(bark), { at } = trunkAt(TOP), into = masses[4].at.clone().sub(at);
  const end = [[0.2, 0.75], [0.45, 0.35]].map(([on, size]) => rows.at(-1).map(p => at.clone().lerp(p, size).addScaledVector(into, on)));
  const trunk = add(frame, loft([...rows, ...end]), C.wood);
  joint("trunk", trunk);
  strokes(trunk, rows);
  for (const [height, toward] of KNOTS) knot(trunk, height, toward);
  collar(frame, "collar-overlay", 22.12, 1.14, 0.2, 0.09, 32);
  collar(frame, "collar-bench", 34.6, 1, 0.3, 0.13, 40);
  paths.forEach((path, i) => root(frame, path, i));
  limbs.forEach((it, i) => limb(frame, it, i));
  crown(frame);
  overhang(frame);
}

/** The same outline, in as few faces as its shadow on the ground needs. */
export function treeShadow({ frame }) {
  const heights = HEIGHTS.filter((_, i) => i % 4 === 0 || i === HEIGHTS.length - 1);
  add(frame, loft(heights.map(h => { const { at, way } = trunkAt(h); return ring(at, way, V(1, 0, 0), 8, trunkRadius(h)); })), C.wood);
  for (const { path } of limbs) add(frame, loft(along(path, evenly(3), 6, t => 0.3 - 0.14 * t)), C.wood);
  crownShadow(frame);
}
