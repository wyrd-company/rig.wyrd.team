// Wyrwood's crown: eight leaf masses, the strokes and leaves on them, and a lamp
// for each workspace the tree serves. Points are in the tree's own frame.
import { Float32BufferAttribute, IcosahedronGeometry } from "three";
import { C, V, add, flat } from "./cast.js";
import { across, chance, loft, ring, skin } from "./loft.js";
import { workspaces } from "./rack.js";

// Each mass's middle and size, how many ways its icosahedron's edges are cut, and
// the number its swells are drawn from. The cuts are the fewest that keep the
// outlines inside the finish table's limits, and the numbers were chosen for
// that: another draws other swells, and can need more cuts.
const CROWN = [
  [-11.5, 47.6, 7.6, 2.7, 10, 106], [-5, 50, 8.4, 2.5, 11, 0], [-10.2, 51.2, 7.2, 2.9, 11, 68], [-3.4, 46.2, 5.7, 2.1, 9, 103],
  [-8.4, 45.6, 5.3, 2.2, 8, 109], [-7.5, 52.8, 6.2, 3.2, 12, 126], [-8, 48.5, 8.6, 2.2, 8, 460], [-11.7, 50, 6.9, 2, 8, 390],
];
const FLAT = 0.72;          // how high a mass is for its width
const golden = Math.PI * (3 - Math.sqrt(5));

/** Ways out from a middle, spread evenly over a ball. */
function spread(count, turn) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * i + 1) / count, r = Math.sqrt(1 - y * y), angle = golden * i + turn;
    return V(r * Math.cos(angle), y, r * Math.sin(angle));
  });
}

// Twelve swells put seven or eight round any outline. Each is a part of a
// smaller ball, LEAN of the way out from the middle, and they run into each
// other softly where they meet.
const SWELLS = 12, LEAN = 0.39, SHARP = 30;
export const masses = CROWN.map(([x, y, z, size, ways, draw], i) => {
  const swells = spread(SWELLS, draw).map((way, k) => ({
    way: way.add(V(chance(draw * 90 + k), chance(draw * 91 + k), chance(draw * 92 + k)).subScalar(0.5).multiplyScalar(0.2)).normalize(),
    high: 1 - 0.03 * chance(draw * 93 + k),
  }));
  const at = V(x - 1, y - 10.6, z);
  const reach = way => {
    let sum = 0;
    for (const swell of swells) {
      const cos = swell.way.dot(way), square = (1 - LEAN) ** 2 - LEAN ** 2 * (1 - cos * cos);
      if (cos > 0 && square > 0) sum += Math.exp(SHARP * (swell.high * (LEAN * cos + Math.sqrt(square)) - 1));
    }
    return 1 + Math.log(sum) / SHARP;
  };
  const all = spread(600, 0.3).map(reach), top = Math.max(...all), low = Math.min(...all);
  /** From 0 in the deepest hollow to 1 on the highest swell. */
  const height = way => Math.max(0, Math.min(1, (reach(way) - low) / (top - low)));
  /** Where the leaves end, along a way out from the middle. */
  const edge = way => {
    const r = size * Math.min(1, reach(way) / top);
    return V(way.x * r, way.y * r * FLAT, way.z * r).add(at);
  };
  /** Which way the skin faces there, half as a plain ball would, so that the bands
   * of light bend over the swells without breaking up in the hollows. */
  const facing = way => {
    const [a, b] = across(way, V(0.3, 1, 0)).map(side => edge(way.clone().addScaledVector(side, 0.06).normalize()).sub(edge(way.clone().addScaledVector(side, -0.06).normalize())));
    return a.cross(b).normalize().add(V(way.x, way.y / FLAT, way.z).normalize()).normalize();
  };
  return { at, size, ways, paint: i % 3 ? C.leaf : C.leaf2, other: i % 3 ? C.leaf2 : C.leaf, edge, height, facing };
});

/** The corners and faces of a ball made from an icosahedron, its edges cut evenly along the ball. */
function ball(ways) {
  const at = new IcosahedronGeometry(1, 0).attributes.position, corners = [], faces = [], known = new Map();
  const arc = Math.acos(1 / Math.sqrt(5)), share = k => Math.sin(k / ways * arc);
  for (let f = 0; f < at.count; f += 3) {
    const [a, b, c] = [0, 1, 2].map(k => V().fromBufferAttribute(at, f + k));
    // Two faces share the corners along the edge between them.
    const grid = Array.from({ length: ways + 1 }, (_, i) => Array.from({ length: ways + 1 - i }, (_, j) => {
      const p = V().addScaledVector(a, share(ways - i - j)).addScaledVector(b, share(i)).addScaledVector(c, share(j)).normalize();
      const key = [p.x, p.y, p.z].map(v => Math.round(v * 1e5)).join();
      if (!known.has(key)) known.set(key, corners.push(p) - 1);
      return known.get(key);
    }));
    for (let i = 0; i < ways; i++) for (let j = 0; i + j < ways; j++) {
      faces.push(grid[i][j], grid[i + 1][j], grid[i][j + 1]);
      if (i + j < ways - 1) faces.push(grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]);
    }
  }
  return { corners, faces };
}

/** The corners moved until they stand close on the swells, where the skin bends
 * most, and evenly between. It takes a fifth fewer faces than an even ball. */
function gathered({ corners, faces }, height) {
  const beside = corners.map(() => []), weight = corners.map(way => 1 + 3 * height(way));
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
/** The way out from a mass's middle to a point. */
const out = (p, own) => p.clone().sub(masses[own].at).divide(V(1, FLAT, 1)).normalize();
/** A few of many places on a mass, evenly through those that are wanted and in the open. */
const open = (own, count, places, turn, wanted) => {
  const all = spread(places, turn).filter(way => wanted(way) && !covered(masses[own].edge(way), own));
  return all.filter((_, i) => Math.floor((i + 1) * count / all.length) > Math.floor(i * count / all.length));
};

/** A skin that takes the light as the mass does at `ways`, corner by corner. */
function lit(corners, faces, ways, own) {
  const geometry = skin(corners, faces);
  geometry.setAttribute("normal", new Float32BufferAttribute(ways.flatMap(way => masses[own].facing(way).toArray()), 3));
  return geometry;
}

/** Short curved strokes in the other green, thick in the middle and pointed at
 * both ends. Half are where the tree's own view sees them, from above, and half
 * where the cabins stop does, from the other side and below. */
function strokes(frame, own) {
  const { size, other, edge, at } = masses[own], corners = [], faces = [], wide = 0.14, high = 0.06, steps = 6;
  const places = [[1, -0.75, 0.3], [1, 0.05, 0.62], [1, 0.8, 0.22], [-1, -0.8, -0.05], [-1, 0, 0.3], [-1, 0.75, -0.2]].map(([front, turn, rise], k) => {
    const angle = turn + 0.35 * (chance(own * 70 + k) - 0.5), y = rise + 0.25 * (chance(own * 71 + k) - 0.5);
    return V(Math.sin(angle), y, front * Math.cos(angle)).normalize();
  }).filter(way => !covered(edge(way), own, 0.25));
  for (const way of places) {
    const [up, side] = across(way, V(0, 1, 0)), start = corners.length;
    const point = (u, v) => {
      const p = edge(way.clone().addScaledVector(side, u).addScaledVector(up, v).normalize());
      return p.add(p.clone().sub(at).normalize().multiplyScalar(0.035));
    };
    for (let i = 0; i <= steps; i++) {
      const t = 2 * i / steps - 1, thick = 0.06 / size * (1 - t * t), v = high * (1 - t * t);
      corners.push(point(wide * t, v - thick), point(wide * t, v + thick));
    }
    for (let i = 0; i < steps; i++) {
      const a = start + 2 * i;
      if (i) faces.push(a, a + 1, a + 3);
      if (i < steps - 1) faces.push(a, a + 3, a + 2);
    }
  }
  flat(add(frame, lit(corners, faces, corners.map(p => out(p, own)), own), other));
}

// The tree's own view and the cabins stop look at it from opposite sides, so one
// edge serves both.
const SIDE = V(0, 0.2, 0.98);
/** Single leaves at that edge. Each stands out along the outline, turned to those two views, and breaks it. */
function leaves(frame, own, count) {
  const { paint, edge } = masses[own], corners = [], ways = [];
  for (const [i, way] of open(own, count, 48, 5.3 * own, way => way.y > -0.6 && Math.abs(way.dot(SIDE)) < 0.4).entries()) {
    const [, round] = across(way, SIDE), turn = chance(own * 40 + i) < 0.5 ? -1 : 1, long = 0.5 + 0.12 * chance(own * 40 + i + 0.5);
    const along = way.clone().multiplyScalar(0.6).addScaledVector(round, turn * 0.8).normalize(), [face, flank] = across(along, SIDE);
    const base = edge(way).addScaledVector(way, -0.05), tip = base.clone().addScaledVector(along, long);
    const [left, right] = [-1, 1].map(s => base.clone().addScaledVector(along, 0.42 * long).addScaledVector(flank, s * 0.14).addScaledVector(face, 0.04));
    corners.push(base, right, tip, base, tip, left, base, tip, right, base, left, tip);
    for (let k = 0; k < 12; k++) ways.push(way);
  }
  add(frame, lit(corners, corners.map((_, i) => i), ways, own), paint).userData.flats = true;
}

/** A lit pod of five sides with a cap, on a stem from the underside of a mass. */
const STEM = 0.45, POD = 0.55;
function lamp(frame, at) {
  const down = V(0, -1, 0), level = (y, r, sides = 5) => ring(at.clone().add(V(0, y, 0)), down, V(1, 0, 0), sides, r);
  flat(add(frame, loft([level(0.2, 0.025, 3), level(-STEM, 0.025, 3)], false), C.dark));
  flat(add(frame, loft([level(-STEM + 0.05, 0.03), level(-STEM - 0.08, 0.15)], false), C.dark));
  add(frame, loft([level(-STEM - 0.08, 0.12), level(-STEM - 0.34, 0.16), level(-STEM - POD, 0.01)], false), C.win, 0, 0, 0, true);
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
    const outward = gathered({ corners, faces }, height), points = outward.map(edge), seen = points.map(p => !covered(p, i, -0.25));
    // What is inside another mass cannot be seen from anywhere.
    const outside = faces.filter((_, k) => { const f = k - k % 3; return seen[faces[f]] || seen[faces[f + 1]] || seen[faces[f + 2]]; });
    add(frame, lit(points, outside, outward, i), paint).name = "leaves-" + (i + 1);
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
