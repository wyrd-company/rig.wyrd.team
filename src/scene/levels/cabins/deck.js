// The overlay deck, as design/briefs/finish-cabins.md has it. Its frame is at the
// deck's underside. The keel owns the hull through 22 m, and this is the walking
// surface above it.
import { ExtrudeGeometry, Group, Mesh, Shape, TorusGeometry, Vector2 } from "three";
import { C, M, V } from "../../../proof/primitives.js";
import { outline } from "../../../proof/fittings.js";
import { about, bar, block, mesh } from "./bars.js";
import { add, box, flat, group, rod } from "./cast.js";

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

function plate(frame, joint) {
  const skin = new ExtrudeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, z))), { depth: TOP, bevelEnabled: false });
  const deck = add(frame, skin.rotateX(Math.PI / 2), C.bone, 0, TOP, 0);
  joint("deck", deck);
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

/** An iron strip round the edge, down its outer face and over its top. It stops at
 * the two sides of the crane's plinth, which carries on from the deck there. */
const PLINTH = [-14.12, -11.88];
function strip(frame) {
  const inset = 0.07, wide = 0.16, cut = edges.findIndex(([[ax, az], [, bz]]) => ax === -14.5 && az < 0 && bz < az), [a, b] = edges[cut];
  const onCut = x => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  const round = Array.from({ length: outline.length }, (_, i) => outline[(cut + 1 + i) % outline.length]);
  const path = [onCut(PLINTH[1]), ...round, onCut(PLINTH[0])];
  // Each corner is drawn in by the same distance from both of its sides.
  const inward = ([ax, az], [bx, bz]) => V(-(bz - az), 0, bx - ax).normalize();
  const line = path.map(([x, z], i) => {
    const normals = [i && inward(path[i - 1], path[i]), path[i + 1] && inward(path[i], path[i + 1])].filter(Boolean);
    const way = normals.reduce((sum, n) => sum.add(n), V()).normalize();
    return V(x, TOP + 0.03 - 0.075, z).addScaledVector(way, inset / way.dot(normals[0].clone().normalize()));
  });
  // Its underside is against the hull.
  mesh(frame, bar(line, wide, 0.15, { start: true, end: true }).filter((_, i) => i % 4 || i >= 4 * (line.length - 1)), C.dark);
}

// The ingress wire's bracket stands on the rail here, so a clamp gives it a flat top.
const CLAMP = { x: 0.47, z: -7.26 };
function rail(frame, joint) {
  const g = new Group(), iron = [];
  frame.add(g);
  joint("rail", g);
  for (const [[ax, az], [bx, bz]] of edges) {
    const a = V(ax, 0, az), b = V(bx, 0, bz), posts = Math.max(2, Math.round(a.distanceTo(b) / 2.2));
    for (let j = 0; j < posts; j++) {
      const { x, z } = a.clone().lerp(b, j / posts);
      iron.push(...block(about(x, 0.12), [0.2, 1.04], about(z, 0.12), "-y+y"));
      iron.push(...block(about(x, 0.22), [0.02, 0.21], about(z, 0.22)), ...block(about(x, 0.18), [1.02, 1.18], about(z, 0.18)));
    }
    iron.push(...bar([a.clone().setY(0.6), b.clone().setY(0.6)], 0.08));
    rod(g, a.clone().setY(1.1).toArray(), b.clone().setY(1.1).toArray(), 0.05, C.dark, 8);
  }
  iron.push(...block(about(CLAMP.x, 0.16), [1.03, 1.15], about(CLAMP.z, 0.16)));
  mesh(g, iron, C.dark);
}

export function overlay({ frame, joint }) {
  plate(frame, joint);
  strip(frame);
  rail(frame, joint);
}
/** The rail and the plate in few faces, for the deck's shadow. */
export function overlayShadow({ frame }) {
  const skin = new ExtrudeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, z))), { depth: TOP, bevelEnabled: false });
  add(frame, skin.rotateX(Math.PI / 2), C.bone, 0, TOP, 0);
  for (const [[ax, az], [bx, bz]] of edges) {
    const a = V(ax, 0, az), b = V(bx, 0, bz), posts = Math.max(2, Math.round(a.distanceTo(b) / 2.2));
    for (let j = 0; j < posts; j++) { const p = a.clone().lerp(b, j / posts); box(frame, 0.12, 1.1, 0.12, C.dark, p.x, 0.6, p.z); }
    mesh(frame, [0.6, 1.1].flatMap(y => bar([a.clone().setY(y), b.clone().setY(y)], 0.1)), C.dark);
  }
}
