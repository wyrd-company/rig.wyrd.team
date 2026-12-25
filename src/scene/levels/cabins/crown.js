// Wyrwood's crown: eight leaf masses, the strokes and leaves on them, and a lamp
// for each workspace the tree serves. Points are in the tree's own frame.
import { IcosahedronGeometry } from "three";
import { C, V, add, flat } from "./cast.js";
import { across, chance, loft, ring, skin } from "./loft.js";
import { workspaces } from "./rack.js";

// Each mass's middle and size, and how many ways its icosahedron's edges are
// cut: enough for half a pixel in the tree's own view on a phone.
const CROWN = [
  [-11.5, 47.6, 7.6, 2.7, 9], [-5, 50, 8.4, 2.5, 11], [-10.2, 51.2, 7.2, 2.9, 10], [-3.4, 46.2, 5.7, 2.1, 8],
  [-8.4, 45.6, 5.3, 2.2, 7], [-7.5, 52.8, 6.2, 3.2, 10], [-8, 48.5, 8.6, 2.2, 8], [-11.7, 50, 6.9, 2, 9],
];
const FLAT = 0.72;          // how high a mass is for its width
const SWELL = 0.05;         // how deep the hollows between its swells are, for its size
const golden = Math.PI * (3 - Math.sqrt(5));

/** Ways out from a middle, spread evenly over a ball. */
function spread(count, turn) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * i + 1) / count, r = Math.sqrt(1 - y * y), angle = golden * i + turn;
    return V(r * Math.cos(angle), y, r * Math.sin(angle));
  });
}

// Twenty swells put seven or eight round any outline.
const SWELLS = 20, ROUND = 8;
export const masses = CROWN.map(([x, y, z, size, ways], i) => {
  const swells = spread(SWELLS, i).map((way, k) => ({
    way: way.add(V(chance(i * 90 + k), chance(i * 91 + k), chance(i * 92 + k)).subScalar(0.5).multiplyScalar(0.2)).normalize(),
    high: 0.8 + 0.2 * chance(i * 93 + k),
  }));
  const at = V(x - 1, y - 10.6, z);
  const swell = way => swells.reduce((sum, s) => sum + s.high * Math.exp(ROUND * (s.way.dot(way) - 1)), 0);
  const all = spread(600, 0.3).map(swell), top = Math.max(...all), low = Math.min(...all);
  /** From 0 in the deepest hollow to 1 on the highest swell. */
  const height = way => Math.max(0, Math.min(1, (swell(way) - low) / (top - low)));
  /** Where the leaves end, along a way out from the middle. */
  const edge = way => {
    const r = size * (1 - SWELL * (1 - height(way)));
    return V(way.x * r, way.y * r * FLAT, way.z * r).add(at);
  };
  return { at, size, ways, paint: i % 3 ? C.leaf : C.leaf2, other: i % 3 ? C.leaf2 : C.leaf, edge, height };
});

/** The corners and faces of a ball made from an icosahedron, its edges cut evenly along the ball. */
function ball(ways) {
  const at = new IcosahedronGeometry(1, 0).attributes.position, corners = [], faces = [], known = new Map();
  const arc = Math.acos(1 / Math.sqrt(5)), share = k => Math.sin(k / ways * arc);
  for (let f = 0; f < at.count; f += 3) {
    const [a, b, c] = [0, 1, 2].map(k => V().fromBufferAttribute(at, f + k));
    const corner = (i, j) => {
      const p = V().addScaledVector(a, share(ways - i - j)).addScaledVector(b, share(i)).addScaledVector(c, share(j)).normalize();
      const key = [p.x, p.y, p.z].map(v => Math.round(v * 1e5)).join();
      if (!known.has(key)) known.set(key, corners.push(p) - 1);
      return known.get(key);
    };
    for (let i = 0; i < ways; i++) for (let j = 0; i + j < ways; j++) {
      faces.push(corner(i, j), corner(i + 1, j), corner(i, j + 1));
      if (i + j < ways - 1) faces.push(corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1));
    }
  }
  return { corners, faces };
}

/** The corners moved until they stand close on the swells, where the skin bends
 * most, and evenly between. It takes a fifth fewer faces than an even ball. */
function gathered({ corners, faces }, height) {
  const beside = corners.map(() => []), weight = corners.map(way => 1 + 2 * height(way));
  // Each edge is the other way round in the face on its other side.
  for (let i = 0; i < faces.length; i += 3) for (let k = 0; k < 3; k++) beside[faces[i + k]].push(faces[i + (k + 1) % 3]);
  let ways = corners;
  for (let pass = 0; pass < 8; pass++) ways = ways.map((way, i) => {
    const middle = V();
    let sum = 0;
    for (const j of beside[i]) { middle.addScaledVector(ways[j], weight[j]); sum += weight[j]; }
    return middle.divideScalar(sum).lerp(way, 0.4).normalize();
  });
  return ways;
}

/** Whether a point is in the leaves of a mass other than `own`, or as near to them as `margin`. */
const covered = (p, own, margin = 0.1) => masses.some((m, i) => i !== own &&
  Math.hypot(p.x - m.at.x, (p.y - m.at.y) / FLAT, p.z - m.at.z) < m.size + margin);
/** The first of many places on a mass that are in the open. */
const open = (own, count, places, turn, wanted) => spread(places, turn)
  .filter(way => wanted(way) && !covered(masses[own].edge(way), own)).slice(0, count);

/** Short curved strokes in the other green, thick in the middle and pointed at both ends. */
function strokes(frame, own) {
  const { size, other, edge, at } = masses[own], corners = [], faces = [];
  const count = 4 + Math.floor(3 * chance(own + 300)), wide = 0.13, high = 0.055, steps = 6;
  const all = open(own, 40, 40, 2 + own, way => way.y > -0.55 && way.y < 0.8);
  const places = Array.from({ length: Math.min(count, all.length) }, (_, i) => all[Math.floor((i + 0.5) * all.length / count)]);
  for (const way of places) {
    const [up, side] = across(way, V(0, 1, 0)), start = corners.length;
    const point = (u, v) => {
      const p = edge(way.clone().addScaledVector(side, u).addScaledVector(up, v).normalize());
      return p.add(p.clone().sub(at).normalize().multiplyScalar(0.035));
    };
    for (let i = 0; i <= steps; i++) {
      const t = 2 * i / steps - 1, thick = 0.05 / size * (1 - t * t), v = high * (1 - t * t);
      corners.push(point(wide * t, v - thick), point(wide * t, v + thick));
    }
    for (let i = 0; i < steps; i++) {
      const a = start + 2 * i;
      if (i) faces.push(a, a + 1, a + 3);
      if (i < steps - 1) faces.push(a, a + 3, a + 2);
    }
  }
  flat(add(frame, skin(corners, faces), other));
}

/** Single leaves that stand out from the mass and break its outline. Each is folded along its middle. */
function leaves(frame, own, count) {
  const { paint, edge } = masses[own], corners = [];
  for (const [i, way] of open(own, count, 26, 5.3 * own, way => way.y > -0.6 && way.y < 0.75).entries()) {
    const n = own * 40 + i, [up, side] = across(way, V(0, 1, 0)), turn = 2 * Math.PI * chance(n);
    const across1 = up.clone().multiplyScalar(Math.cos(turn)).addScaledVector(side, Math.sin(turn));
    const out = way.clone().addScaledVector(across1, 0.5).normalize(), [flank, fold] = across(out, up.clone().add(side));
    const long = 0.42 + 0.14 * chance(n + 0.5), base = edge(way).addScaledVector(way, -0.05);
    const tip = base.clone().addScaledVector(out, long);
    const [left, right] = [-1, 1].map(s => base.clone().addScaledVector(out, 0.45 * long).addScaledVector(flank, s * 0.13).addScaledVector(fold, 0.06));
    corners.push(base, right, tip, base, tip, left, base, tip, right, base, left, tip);
  }
  const mesh = add(frame, skin(corners, corners.map((_, i) => i)), paint);
  mesh.userData.flats = true;
}

/** A lit pod of five sides with a cap, on a stem from the underside of a mass. */
const STEM = 0.45, POD = 0.55;
function lamp(frame, at) {
  const down = V(0, -1, 0), level = (y, r, sides = 5) => ring(at.clone().add(V(0, y, 0)), down, V(1, 0, 0), sides, r);
  flat(add(frame, loft([level(0.2, 0.025, 3), level(-STEM, 0.025, 3)], false), C.dark));
  flat(add(frame, loft([level(-STEM + 0.03, 0.05), level(-STEM - 0.08, 0.15)]), C.dark));
  add(frame, loft([level(-STEM - 0.08, 0.12), level(-STEM - 0.34, 0.16), level(-STEM - POD, 0.03)]), C.win, 0, 0, 0, true);
}

// One lamp to each mass and then a second, the lowest masses first, each where
// it hangs in the open.
const order = masses.map((_, i) => i).sort((a, b) => masses[a].at.y - masses[b].at.y);
export const lamps = [];
for (let k = 0; k < workspaces; k++) {
  const own = order[k % order.length], start = 1.1 * own + 2.5 * Math.floor(k / order.length);
  const hangs = top => [0, 0.35, 0.7, 1.05].every(d => !covered(top.clone().setY(top.y - d), own)) &&
    lamps.every(at => at.distanceTo(top) > 0.9);
  const places = [-0.9, -0.6, -0.35, -0.15, 0].flatMap(low => Array.from({ length: 24 }, (_, n) => {
    const angle = start + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * Math.PI / 12;
    return masses[own].edge(V(Math.cos(angle), low, Math.sin(angle)).normalize());
  }));
  const top = places.find(hangs);
  if (!top) throw Error("No room for a lamp under leaf mass " + (own + 1));
  lamps.push(top);
}

export function crown(frame) {
  for (const [i, { ways, edge, height, paint }] of masses.entries()) {
    const { corners, faces } = ball(ways);
    const points = gathered({ corners, faces }, height).map(edge), seen = points.map(p => !covered(p, i, -0.25));
    // What is inside another mass cannot be seen from anywhere.
    const outside = faces.filter((_, k) => { const f = k - k % 3; return seen[faces[f]] || seen[faces[f + 1]] || seen[faces[f + 2]]; });
    add(frame, skin(points, outside), paint).name = "leaves-" + (i + 1);
    strokes(frame, i);
    leaves(frame, i, i % 2 ? 7 : 8);
  }
  for (const at of lamps) lamp(frame, at);
}

/** The same outline in few faces, for the shadow. */
export function crownShadow(frame) {
  const { corners, faces } = ball(3);
  for (const { at, size, paint } of masses)
    add(frame, skin(corners.map(p => V(p.x, p.y * FLAT, p.z).multiplyScalar(size * 0.975).add(at)), faces), paint);
}
