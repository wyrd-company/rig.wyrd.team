// The overlay deck, as design/briefs/finish-cabins.md has it. Its frame is at the
// deck's underside. The keel owns the hull through 22 m, and this is the walking
// surface above it.
import { TorusGeometry } from "three";
import { outline } from "../../../proof/fittings.js";
import { about, bar, block, mesh } from "./bars.js";
import { C, V, add, box, flat, group, prism, rod } from "./cast.js";

const TOP = 0.12;
// Its seams, so that a row of panels lies under each row of cabins and each of
// the two covers is in the middle of one.
const ACROSS = [-11.7, -8, -4.3, -0.6, 3.1, 6.8, 10.5, 14.2], ALONG = [-6.6, -2.2, 2.2, 6.6];
const COVERS = [[9, 3], [12, 3]];

const edges = outline.map((from, i) => [from, outline[(i + 1) % outline.length]]);
/** Where the line at `value` on one axis, 0 for x and 1 for z, crosses the deck's edge. */
function crossing(axis, value) {
  const other = 1 - axis, at = edges.filter(([a, b]) => (a[axis] - value) * (b[axis] - value) < 0)
    .map(([a, b]) => a[other] + (b[other] - a[other]) * (value - a[axis]) / (b[axis] - a[axis]));
  return at.sort((a, b) => a - b);
}

function slab(frame) {
  const deck = prism(frame, outline, TOP, C.bone, 0, TOP, 0);
  deck.rotation.x = Math.PI / 2;
  return deck;
}
function plate(frame, joint) {
  joint("deck", slab(frame));
  const seams = [];
  for (const x of ACROSS) seams.push(...block(about(x, 0.06), [TOP, TOP + 0.01], crossing(0, x), "-x+x-y-z+z"));
  for (const z of ALONG) seams.push(...block(crossing(1, z), [TOP, TOP + 0.01], about(z, 0.06), "-x+x-y-z+z"));
  flat(mesh(frame, seams, C.slate));
  for (const [x, z] of COVERS) {
    const cover = group(frame, x, TOP, z);
    flat(mesh(cover, block(about(0, 1.16), [0, 0.01], about(0, 1.16), "-x+x-y-z+z"), C.dark));
    mesh(cover, block(about(0, 1), [-0.03, 0.04], about(0, 1), "-y"), C.bone2);
    add(cover, new TorusGeometry(0.17, 0.035, 4, 12), C.dark, 0, 0.06, 0).rotation.x = Math.PI / 2;
  }
}

// The crane's plinth carries on from the deck along this one of its edges, between
// these two values of x.
const CUT = 4, PLINTH = [-14.12, -11.88];
/** An iron strip round the edge, down its outer face and over its top. It stops at
 * the two sides of the plinth. The ingress wire leaves the deck over it, 8 cm clear. */
function strip(frame) {
  const wide = 0.09, high = 0.15, inset = wide / 2 - 0.01, [a, b] = edges[CUT];
  const onCut = x => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  const path = [onCut(PLINTH[1]), ...outline.slice(CUT + 1), ...outline.slice(0, CUT + 1), onCut(PLINTH[0])];
  // Each corner is drawn in by the same distance from both of its sides.
  const inward = ([ax, az], [bx, bz]) => V(-(bz - az), 0, bx - ax).normalize();
  const line = path.map(([x, z], i) => {
    const normals = [i && inward(path[i - 1], path[i]), path[i + 1] && inward(path[i], path[i + 1])].filter(Boolean);
    const way = normals.reduce((sum, n) => sum.add(n), V()).normalize();
    return V(x, TOP + 0.03 - high / 2, z).addScaledVector(way, inset / way.dot(normals[0].clone().normalize()));
  });
  // Its underside is against the hull.
  mesh(frame, bar(line, wide, high, { start: true, end: true }).filter((_, i) => i % 4 || i >= 4 * (line.length - 1)), C.dark);
}

// The rack's end stands over two of the edges, with a cabin's corner and its balcony
// on the one side and the crane's tower on the other. The rail stops short of them,
// at these values of x.
const GAPS = new Map([[2, [-10.9, -13.82]], [CUT, [-12.333, -10.9]]]);
/** The rail's runs, from corner to corner or to the gap, and where its posts stand. */
const runs = edges.flatMap((ends, i) => {
  const [a, b] = ends.map(([x, z]) => V(x, 0, z));
  if (!GAPS.has(i)) return [[a, b]];
  const [from, to] = GAPS.get(i).map(x => a.clone().lerp(b, (x - a.x) / (b.x - a.x)));
  return [[a, from], [to, b]];
});
const posts = runs.flatMap(([a, b]) => {
  const count = Math.ceil(a.distanceTo(b) / 2.4), last = edges.some(([[x, z]]) => x === b.x && z === b.z) ? 0 : 1;
  return Array.from({ length: count + last }, (_, i) => a.clone().lerp(b, i / count));
});
const raised = (run, y) => run.map(p => p.clone().setY(y));
// The ingress wire's bracket stands on the rail here, so a clamp gives it a flat top.
const CLAMP = { x: 0.47, z: -7.26 };
function rail(frame, joint) {
  const g = group(frame), iron = [];
  joint("rail", g);
  for (const { x, z } of posts) iron.push(
    ...block(about(x, 0.12), [0.2, 1.04], about(z, 0.12), "-y+y"),
    ...block(about(x, 0.22), [0.02, 0.21], about(z, 0.22)), ...block(about(x, 0.18), [1.02, 1.18], about(z, 0.18)));
  for (const run of runs) {
    iron.push(...bar(raised(run, 0.6), 0.08));
    rod(g, ...raised(run, 1.1).map(p => p.toArray()), 0.05, C.dark, 8);
  }
  iron.push(...block(about(CLAMP.x, 0.16), [1.03, 1.15], about(CLAMP.z, 0.16)));
  mesh(g, iron, C.dark);
}

export function overlay({ frame, joint }) {
  plate(frame, joint);
  strip(frame);
  rail(frame, joint);
}
/** The deck and its rail in few faces, for its shadow. */
export function overlayShadow({ frame }) {
  slab(frame);
  for (const { x, z } of posts) box(frame, 0.12, 1.1, 0.12, C.dark, x, 0.6, z);
  mesh(frame, runs.flatMap(run => [0.6, 1.1].flatMap(y => bar(raised(run, y), 0.1))), C.dark);
}
