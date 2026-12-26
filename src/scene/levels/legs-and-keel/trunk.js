import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Matrix4, Mesh } from "three";
import { C, M, V, add, beam, box } from "../../../proof/primitives.js";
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

/** The pipe, round `loop`. A corner of its section is turned to where the model
 * exchanges wire's bracket stands on it. */
function pipe(lengths, radius, sides) {
  const { normals, binormals } = loop.computeFrenetFrames(lengths, true), turn = 7.4956 * Math.PI / 180;
  const position = [], normal = [], index = [], out = V(0, 0, 0);
  for (let i = 0; i <= lengths; i++) {
    const at = loop.getPointAt(i / lengths), k = i % lengths;
    for (let j = 0; j <= sides; j++) {
      const angle = turn + j * 2 * Math.PI / sides;
      out.set(0, 0, 0).addScaledVector(normals[k], -Math.cos(angle)).addScaledVector(binormals[k], Math.sin(angle));
      normal.push(...out.toArray());
      position.push(...out.multiplyScalar(radius).add(at).toArray());
      if (!i || !j) continue;
      const b = i * (sides + 1) + j, a = b - sides - 1;
      index.push(a - 1, b - 1, a, b - 1, b, a);
    }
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
  const way = loop.getTangent(place / route.length), level = V(-way.z, 0, way.x).normalize();
  g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(level, way, level.clone().cross(way)));
  return g;
}

// Where the lengths of pipe are bolted together, between each two legs and away
// from where a wire is held.
const joints = [0, 7.55, 13, 19, 25];

export function buildLoop(frame, joint) {
  const trunk = add(frame, new Mesh(pipe(240, 0.48, 16), M(C.slate)));
  joint("trunk", trunk);
  for (const place of joints) {
    const at = loop.getPoint(place / route.length), flange = along(group(trunk, ...at.toArray()), place);
    for (const end of [-1, 1]) {
      const ring = group(flange);
      if (end < 0) ring.rotation.x = Math.PI;
      spun(ring, [[0.46, 0.02], [0.68, 0.02], [0.68, 0.15], [0.46, 0.15]], C.dark, 18);
      bolts(ring, round(6, 0.58, 0.15), 0.11, C.brass, [0, 1, 0], { laid: true });
    }
  }
  route.forEach(([x, y, z, seat], index) => {
    if (!seat) return;
    const saddle = add(frame, new Group(), x, y, z);
    joint("saddle-" + seat, saddle);
    const strap = along(group(saddle), index);
    spun(strap, [[0.46, -0.21], [0.64, -0.21], [0.64, 0.21], [0.46, 0.21]], seat.includes("-") ? C.dark : C.oxide, 18);
    // The strap's two halves are bolted together at each side of the pipe.
    for (const side of [-1, 1]) {
      box(strap, 0.2, 0.3, 0.26, C.dark, side * 0.7, 0, 0);
      bolts(strap, [[side * 0.72, 0, 0.13]], 0.13, C.brass, [0, 0, 1]);
    }
    const yaw = Math.atan2(x, z);
    box(saddle, 0.32, 0.55, 0.36, C.dark, 0, -0.7, 0).rotation.y = yaw;
    box(saddle, 0.62, 0.18, 0.62, C.oxide, 0, -drop + 0.09, 0).rotation.y = yaw;
  });
}
