import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Matrix4, Mesh } from "three";
import { C, M, V, add, beam, box, cyl } from "../../../proof/primitives.js";
import { bolts } from "../../shapes.js";
import { group } from "../cabins/cast.js";
import { round, spun } from "./castings.js";

// Follow the hull from the prow round the worker side. Each hip gets
// a low seat and one on either shoulder of the bend. Keep each wire pin
// just inside the pipe wall on the side the cable leaves.
export const trunkHeight = 19.9;
const route = [
  [18.2, 0, 0],
  [16.91, 0, -2.29],
  [15.8, -0.65, -4.2, "2-in"],
  [13.9, -2.65, -6.1],
  [11.6, -2.9, -7.6, "2"],
  [9.1, -2.65, -8.1],
  [7.2, -0.6, -8.5, "2-out"],
  [4, 0, -8.39],
  [-1.6, -0.6, -9.2, "3-in"],
  [-3.5, -2.65, -9.3],
  [-5.9, -2.9, -9.5, "3"],
  [-8.2, -2.65, -9.3],
  [-10.1, -0.6, -8.4, "3-out"],
  [-13.2, -0.25, -6.9],
  [-15.6, -0.6, -4.8, "4-in"],
  [-16, -2.65, -2.6],
  [-16, -2.9, 0, "4"],
  [-16, -2.65, 2.6],
  [-15.6, -0.6, 4.8, "4-out"],
  [-13.2, -0.25, 6.9],
  [-10.1, -0.6, 8.4, "5-in"],
  [-8.2, -2.2, 9.3],
  [-5.9, -2.55, 9.5, "5"],
  [-3.5, -2.2, 9.3],
  [-1.6, -0.6, 9.2, "5-out"],
  [4, 0, 8.8],
  [7.2, -0.6, 8.5, "1-in"],
  [9.1, -2.65, 8.1],
  [11.6, -2.9, 7.6, "1"],
  [13.9, -2.65, 6.1],
  [15.8, -0.65, 4.2, "1-out"],
  [17.27, 0, 2.53],
];
const loop = new CatmullRomCurve3(route.map(([x, y, z]) => V(x, y, z)), true);
const drop = 1.05;

// The brackets run down from the underside of the stationary hull to
// horizontal ledges. The pipe and its clamps belong to the trunk.
export function buildLedges(frame) {
  for (const [x, y, z, seat] of route) {
    if (!seat) continue;
    const top = y + trunkHeight - 22 - drop;
    const yaw = Math.atan2(x, z);
    const ledge = add(frame, new Group(), x, top, z);
    ledge.name = "ledge-" + seat;
    ledge.rotation.y = yaw;
    box(ledge, 0.8, 0.24, 1.6, C.dark, 0, -0.12, -0.4);
    // The low seats reach farther inboard, past the hip castings.
    const reach = seat.includes("-") ? 3 : 8.2;
    beam(ledge, V(0, -0.1, -1.05), V(0, -top - 1.9, -reach), 0.44, 0.44, C.slate);
  }
}

/** The two ways across the pipe where it runs along `way`: level, and up. */
function across(way) {
  const level = V(-way.z, 0, way.x).normalize();
  return [level, level.clone().cross(way)];
}

// The most the pipe bends from one ring of it to the next.
const BEND = 7.2 * Math.PI / 180;
/** Places on the loop from `from` to `to`, counted in points of the route. They
 * are close together where it bends, by `bend` from one to the next, and at most
 * 1.5 m apart where it is straight. */
function stations(from, to, bend = BEND) {
  const fine = 100 * (to - from), at = k => (from + k / 100) / route.length, spent = [0];
  for (let k = 1; k <= fine; k++) {
    const long = loop.getPoint(at(k) % 1).distanceTo(loop.getPoint(at(k - 1) % 1));
    spent.push(spent[k - 1] + long / 1.5 + loop.getTangent(at(k) % 1).angleTo(loop.getTangent(at(k - 1) % 1)) / bend);
  }
  const count = Math.ceil(spent[fine]), places = [];
  for (let i = 0, k = 0; i <= count; i++) {
    while (k < fine && spent[k] < i * spent[fine] / count - 1e-9) k++;
    places.push(at(k) % 1);
  }
  return places;
}

/** A length of pipe through `places`, closed at both ends. Its section is carried
 * along without a twist, from a first corner at `turn` up from the level. */
function pipe(places, radius, sides, turn) {
  const position = [], normal = [], index = [], out = V(0, 0, 0);
  const [level, up] = across(loop.getTangent(places[0]));
  const first = level.multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn));
  /** One ring of corners, whose normals are the ways out or all `flat`. */
  function ring(at, way, flat) {
    const second = way.clone().cross(first);
    for (let j = 0; j <= sides; j++) {
      const angle = (j % sides) * 2 * Math.PI / sides;
      out.copy(first).multiplyScalar(Math.cos(angle)).addScaledVector(second, Math.sin(angle));
      normal.push(...(flat ?? out).toArray());
      position.push(...out.multiplyScalar(radius).add(at).toArray());
    }
  }
  function cap(at, way, end) {
    const middle = position.length / 3;
    position.push(...at.toArray());
    normal.push(...way.clone().multiplyScalar(end).toArray());
    ring(at, way, way.clone().multiplyScalar(end));
    for (let j = 1; j <= sides; j++) index.push(middle, ...(end > 0 ? [middle + j, middle + j + 1] : [middle + j + 1, middle + j]));
  }
  for (const [i, place] of places.entries()) {
    const at = loop.getPoint(place), way = loop.getTangent(place);
    first.addScaledVector(way, -first.dot(way)).normalize();
    if (!i) cap(at, way, -1);
    const start = position.length / 3;
    ring(at, way);
    for (let j = 1; i && j <= sides; j++) {
      const b = start + j, a = b - sides - 1;
      index.push(a - 1, a, b - 1, b - 1, a, b);
    }
    if (i === places.length - 1) cap(at, way, 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Turn `g` so that its y runs along the pipe, and its x level, at a place on
 * the route counted in points. */
function along(g, place) {
  const way = loop.getTangent(place / route.length), [level, up] = across(way);
  g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(level, way, up));
  return g;
}

// Where the lengths of pipe are bolted together, between each two legs and away
// from where a wire is held.
const joints = [0, 7.55, 13, 19, 25];
// What is bolted round the pipe by the prow is seen from nearer than the rest.
const sidesAt = x => x > 7 ? 30 : 18;

// Turns a corner of the pipe round the prow to where the bracket of the model
// exchanges wire stands on it.
const PROW = 12.95 * Math.PI / 180;

export function buildLoop(frame, joint) {
  // The length round the prow is seen from nearest, so it has more sides. It goes
  // into the rest under a strap at each end, between two seats of the route.
  const trunk = add(frame, new Mesh(pipe(stations(2, 30), 0.48, 16, 0), M(C.slate)));
  joint("trunk", trunk);
  trunk.add(new Mesh(pipe(stations(30, 34), 0.48, 24, PROW), M(C.slate)));
  for (const place of joints) {
    const at = loop.getPoint(place / route.length), flange = along(group(trunk, ...at.toArray()), place);
    for (const end of [-1, 1]) {
      const ring = group(flange);
      if (end < 0) ring.rotation.x = Math.PI;
      spun(ring, [[0.46, 0.02], [0.68, 0.02], [0.68, 0.15], [0.46, 0.15]], C.dark, sidesAt(at.x));
      bolts(ring, round(6, 0.58, 0.15), 0.11, C.brass, [0, 1, 0], { laid: true });
    }
  }
  route.forEach(([x, y, z, seat], index) => {
    if (!seat) return;
    const saddle = add(frame, new Group(), x, y, z);
    joint("saddle-" + seat, saddle);
    const strap = along(group(saddle), index);
    spun(strap, [[0.46, -0.21], [0.64, -0.21], [0.64, 0.21], [0.46, 0.21]], seat.includes("-") ? C.dark : C.oxide, sidesAt(x));
    // The strap's two halves are bolted together at each side of the pipe.
    for (const side of [-1, 1]) {
      box(strap, 0.2, 0.3, 0.26, C.dark, side * 0.7, 0, 0);
      bolts(strap, [[side * 0.72, 0, 0.13]], 0.13, C.brass, [0, 0, 1], { laid: true });
    }
    const yaw = Math.atan2(x, z);
    box(saddle, 0.32, 0.55, 0.36, C.dark, 0, -0.7, 0).rotation.y = yaw;
    box(saddle, 0.62, 0.18, 0.62, C.oxide, 0, -drop + 0.09, 0).rotation.y = yaw;
  });
}

/** The same outline in few faces, for its shadow. */
export function loopShadow(frame) {
  frame.add(new Mesh(pipe(stations(0, 32, 20 * Math.PI / 180), 0.49, 8, 0), M(C.slate)));
  /** What is bolted round the pipe, at a place on the route. */
  const collar = (place, radius, long) => {
    const at = loop.getPoint(place / route.length);
    cyl(along(group(frame, ...at.toArray()), place), radius, radius, long, 8, C.dark, 0, 0, 0);
  };
  for (const place of joints) collar(place, 0.68, 0.3);
  route.forEach(([x, y, z, seat], index) => {
    if (!seat) return;
    collar(index, 0.64, 0.42);
    const foot = group(frame, x, y, z);
    foot.rotation.y = Math.atan2(x, z);
    box(foot, 0.32, 0.55, 0.36, C.dark, 0, -0.7, 0);
    box(foot, 0.62, 0.18, 0.62, C.oxide, 0, -drop + 0.09, 0);
  });
}
