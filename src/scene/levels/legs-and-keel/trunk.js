import { CatmullRomCurve3, Group, Mesh, TubeGeometry } from "three";
import { C, M, V, add, beam, box, cyl } from "../../../proof/primitives.js";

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

export function buildLoop(frame, joint) {
  joint("trunk", add(frame, new Mesh(new TubeGeometry(loop, 240, 0.48, 12, true), M(C.slate))));
  route.forEach(([x, y, z, seat], index) => {
    if (!seat) return;
    const saddle = add(frame, new Group(), x, y, z);
    joint("saddle-" + seat, saddle);
    const strap = cyl(saddle, 0.64, 0.64, 0.42, 12, seat.includes("-") ? C.dark : C.oxide);
    strap.quaternion.setFromUnitVectors(V(0, 1, 0), loop.getTangent(index / route.length));
    const yaw = Math.atan2(x, z);
    box(saddle, 0.32, 0.55, 0.36, C.dark, 0, -0.7, 0).rotation.y = yaw;
    box(saddle, 0.62, 0.18, 0.62, C.oxide, 0, -drop + 0.09, 0).rotation.y = yaw;
  });
}
