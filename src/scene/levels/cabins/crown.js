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
  [-11.5, 47.6, 7.6, 2.7, 11, 44], [-5, 50, 8.4, 2.5, 12, 119], [-10.2, 51.2, 7.2, 2.9, 12, 72], [-3.4, 46.2, 5.7, 2.1, 10, 52],
  [-8.4, 45.6, 5.3, 2.2, 9, 47], [-7.5, 52.8, 6.2, 3.2, 13, 65], [-8, 48.5, 8.6, 2.2, 9, 220], [-11.7, 50, 6.9, 2, 9, 109],
];
const FLAT = 0.72;          // how high a mass is for its width
/** Which way a plain ball as flat as a mass faces, on a way out from its middle. */
const round = way => V(way.x, way.y / FLAT, way.z).normalize();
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
const SWELLS = 12, LEAN = 0.45, SHARP = 60;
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
  /** Which way the skin faces there, over a stretch as wide as a hollow and more than
   * half as a plain ball would, so that the bands of light bend over the swells and do not
   * break up between them. */
  const facing = way => {
    const [a, b] = across(way, V(0.3, 1, 0)).map(side => edge(way.clone().addScaledVector(side, 0.16).normalize()).sub(edge(way.clone().addScaledVector(side, -0.16).normalize())));
    return a.cross(b).normalize().addScaledVector(round(way), 1.5).normalize();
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
/** The masses that a point is so far inside that it is out of sight even in their hollows. */
const buriedIn = (p, own) => masses.flatMap(({ at, edge }, i) =>
  i !== own && p.distanceTo(at) < edge(out(p, i)).distanceTo(at) - 0.15 ? [i] : []);

/** A skin that takes the light as the mass does at `ways`, corner by corner. */
function lit(corners, faces, ways, own, facing = masses[own].facing) {
  const geometry = skin(corners, faces);
  geometry.setAttribute("normal", new Float32BufferAttribute(ways.flatMap(way => facing(way).toArray()), 3));
  return geometry;
}

// The crown is seen in paint from the tree's own view, on a phone, and from the
// cabins stop. They look at it from opposite sides, so one outline serves both.
const EYES = [[-9.8, 52, 24], [2.5, 35.2, -64.7]].map(([x, y, z]) => V(x - 1, y - 10.6, z));
const SIGHT = V(0, 0.2, 0.98);
/** How squarely a place on a mass is turned to an eye: 1 full on, 0 on the outline. */
const turned = (way, own, eye) => masses[own].facing(way).dot(eye.clone().sub(masses[own].edge(way)).normalize());
/** Whether nothing of the crown stands between a point and an eye. */
const inSight = (p, own, eye) => {
  const step = eye.clone().sub(p).setLength(0.7), at = p.clone();
  return Array.from({ length: 10 }).every(() => !covered(at.add(step), own, 0.1));
};
/** Whether a place is in the open, and on neither outline, where a stroke would fold. */
const exposed = (way, own, least = 0.5) => !covered(masses[own].edge(way), own, 0.1) && EYES.every(eye => Math.abs(turned(way, own, eye)) > least);

// A stroke is an arc, WIDE to each side of its middle and HIGH, and they lie in
// threes and twos like scales. All of it is for a mass of size 1.
const WIDE = 0.2, HIGH = 0.085, THICK = 0.08;
const THREE = [[-1.15, 0.25], [1.1, 0.6], [0.15, -0.9]], TWO = [[-0.8, 0.4], [0.85, -0.45]];
const arc = (way, u, v) => {
  const [up, side] = across(way, V(0, 1, 0));
  return way.clone().addScaledVector(side, u).addScaledVector(up, v).normalize();
};
/** The middles of a mass's strokes: a three and a two on each side where a view
 * sees them whole, and twos wherever else the mass is in the open until there are eight. */
function scales(own) {
  const middles = [], groups = [], places = spread(160, own);
  function group(shape, ways, test, near) {
    let best = { all: [], rank: 0 };
    for (const [i, way] of ways.entries()) {
      if (groups.some(it => it.dot(way) > near)) continue;
      const all = shape.map(([u, v]) => arc(way, u * WIDE, v * WIDE)).filter(middle => [-1, -0.5, 0, 0.5, 1].every(t => test(arc(middle, t * WIDE, HIGH * (1 - t * t)))));
      const rank = all.length + 0.9 * chance(own * 7 + i);
      if (all.length && rank > best.rank) best = { all, rank, way };
    }
    if (best.way) groups.push(best.way);
    middles.push(...best.all);
    return best.all.length;
  }
  for (const eye of EYES) for (const shape of [THREE, TWO])
    group(shape, places.filter(way => turned(way, own, eye) > 0.5), way => turned(way, own, eye) > 0.5 && exposed(way, own) && inSight(masses[own].edge(way), own, eye), 0.72);
  while (middles.length < 8 && group(TWO, places, way => exposed(way, own, 0.3), 0.9));
  return middles;
}
/** Short curved strokes in the other green, thick in the middle and pointed at both ends. */
function strokes(frame, own) {
  const { size, other, edge, at } = masses[own], corners = [], faces = [], steps = size > 3 ? 8 : size > 2.6 ? 7 : 6;
  for (const middle of scales(own)) {
    const start = corners.length, big = 0.8 + 0.18 * chance(own * 50 + start);
    const point = (u, v) => {
      const p = edge(arc(middle, big * u, big * v));
      // Clear of the faces that run straight across a hollow.
      return p.add(p.clone().sub(at).normalize().multiplyScalar(0.07));
    };
    for (let i = 0; i <= steps; i++) {
      const t = 2 * i / steps - 1, bow = 1 - t * t;
      corners.push(point(WIDE * t, HIGH * bow - THICK / size * bow), point(WIDE * t, HIGH * bow + THICK / size * bow));
    }
    for (let i = 0; i < steps; i++) {
      const a = start + 2 * i;
      if (i) faces.push(a, a + 1, a + 3);
      if (i < steps - 1) faces.push(a, a + 3, a + 2);
    }
  }
  // As a plain ball does, so that a stroke's own bend is in its shade.
  flat(add(frame, lit(corners, faces, corners.map(p => out(p, own)), own, round), other)).name = "strokes-" + (own + 1);
}

/** Two or three leaves from one place, of different lengths. They fan out about
 * `heading`, flat to someone who looks along `sight`, or leaning that way. */
export function tuft(base, heading, sight, draw, size = 1, lean = 0) {
  const middle = heading.clone().addScaledVector(sight, -heading.dot(sight)).normalize(), aside = sight.clone().cross(middle);
  const fan = chance(draw) < 0.35 ? [[-0.32, 0.62], [0.28, 0.92]] : [[-0.55, 0.6], [-0.04, 0.95], [0.46, 0.74]], turn = chance(draw + 0.3) < 0.5 ? -1 : 1;
  return fan.flatMap(([open, long], k) => {
    const angle = turn * (open + 0.3 * (chance(draw + k * 0.17) - 0.5)), length = size * long * (0.85 + 0.3 * chance(draw + k * 0.23));
    const along = middle.clone().multiplyScalar(Math.cos(angle)).addScaledVector(aside, Math.sin(angle)).addScaledVector(sight, lean).normalize(), flank = sight.clone().cross(along).normalize();
    // Each lies a little in front of the last.
    const foot = base.clone().addScaledVector(along, -0.08).addScaledVector(sight, 0.04 * k), tip = foot.clone().addScaledVector(along, length);
    const [left, right] = [-1, 1].map(s => foot.clone().addScaledVector(along, 0.42 * length).addScaledVector(flank, 0.26 * s * length).addScaledVector(sight, -0.03));
    // Two faces to each side, that share the outline and nothing else, so that is the one line on it.
    return [foot, right, tip, foot, tip, left, foot, left, right, right, left, tip];
  });
}
/** Tufts as one mesh in a mass's paint. */
export function leaves(frame, own, corners) {
  const ways = corners.map((_, i) => out(corners[i - i % 12], own));
  const mesh = add(frame, lit(corners, corners.map((_, i) => i), ways, own), masses[own].paint);
  mesh.name = "tufts-" + (own + 1);
  mesh.userData.flats = true;
}
/** Where the tufts stand: on the outline, in the hollows between swells before
 * anywhere else, and never evenly. First where both views see them whole, and then,
 * until there are enough, where one does. */
const TUFTS = [];
for (const [most, seen] of [[14, "every"], [23, "some"]]) for (const each of [1, 2, 3, 4]) for (const [own, { edge, height }] of masses.entries()) {
  const mine = TUFTS.filter(it => it.own === own).length, apart = 1.2 + 1.3 * chance(TUFTS.length + 0.7);
  if (TUFTS.length >= most || mine >= each) continue;
  const place = spread(400, 5.3 * own).filter(way => {
    if (Math.abs(way.dot(SIGHT)) > 0.16 || way.y < -0.75 || TUFTS.some(it => it.base.distanceTo(edge(way)) < apart)) return false;
    const p = edge(way).addScaledVector(way, 0.45);
    return !covered(p, own, 0.05) && EYES[seen](eye => inSight(p, own, eye));
  }).map((way, i) => ({ way, rank: height(way) + 0.35 * chance(own * 60 + i) })).reduce((a, b) => a && a.rank <= b.rank ? a : b, null);
  if (place) TUFTS.push({ own, way: place.way, base: edge(place.way) });
}

/** A lit pod of five sides with a cap, on a stem from the underside of a mass. */
const STEM = 0.45, POD = 0.55;
function lamp(frame, at) {
  // Five sides are meant, so the finish table is told not to judge them as a curve.
  const piece = (rings, paint, lit) => {
    const mesh = add(frame, loft(rings, false, false), paint, 0, 0, 0, lit);
    mesh.userData.flats = true;
    return mesh;
  };
  const down = V(0, -1, 0), level = (y, r, sides = 5) => ring(at.clone().add(V(0, y, 0)), down, V(1, 0, 0), sides, r);
  flat(piece([level(0.2, 0.025, 3), level(-STEM, 0.025, 3)], C.dark));
  flat(piece([level(-STEM + 0.05, 0.03), level(-STEM - 0.08, 0.15)], C.dark));
  piece([level(-STEM - 0.08, 0.12), level(-STEM - 0.34, 0.16), level(-STEM - POD, 0.01)], C.win, true).name = "lamp";
}

// One lamp to each mass and then a second, the lowest masses first, each where
// it hangs in the open.
const order = masses.map((_, i) => i).sort((a, b) => masses[a].at.y - masses[b].at.y);
const lamps = [];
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
    const outward = gathered({ corners, faces }, height), points = outward.map(edge), deep = points.map(p => buriedIn(p, i));
    // A face with all of it well inside one other mass cannot be seen from anywhere.
    const outside = faces.filter((_, k) => {
      const [a, b, c] = [0, 1, 2].map(n => deep[faces[k - k % 3 + n]]);
      return !a.some(other => b.includes(other) && c.includes(other));
    });
    add(frame, lit(points, outside, outward, i), paint).name = "leaves-" + (i + 1);
    strokes(frame, i);
    leaves(frame, i, TUFTS.flatMap(({ own, way, base }, k) => own === i ? tuft(base, way, SIGHT, 200 + k) : []));
  }
  for (const at of lamps) lamp(frame, at);
}

/** The same outline in few faces, for the shadow. */
export function crownShadow(frame) {
  const { corners, faces } = ball(3);
  for (const { at, size, paint } of masses)
    add(frame, skin(corners.map(p => V(p.x, p.y * FLAT, p.z).multiplyScalar(size * 0.975).add(at)), faces), paint);
}
