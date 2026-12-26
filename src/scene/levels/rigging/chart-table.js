// The chart table at Frame: one sheet with a plan on it and a point marked. Its
// top is tilted to the operator, who stands beyond its +x end. Tilted to a long
// side, the sheet would be seen edge-on from the stop on a desk.
import { CircleGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sheet } from "../../figures.js";
import { C, V, add, box, cyl, flat, group, prism, rod } from "../cabins/cast.js";

const tilt = 8 * Math.PI / 180, wide = 1.1, deep = 0.65, thick = 0.06, front = 0.75;
export function chartTable(frame) {
  const stand = group(frame, -0.35, 0, 0.91);
  // The face of the top, at its middle.
  const middle = front + wide / 2 * Math.sin(tilt), under = x => middle - thick / Math.cos(tilt) - x * Math.tan(tilt) + 0.015;
  // Two trestles, each of two bars that cross, and a rail between them.
  for (const x of [-0.38, 0.38]) for (const side of [1, -1]) {
    const [near, far] = [side * 0.21, side * 0.29], [low, high] = [-side * 0.17, -side * 0.25];
    const bar = prism(stand, [[near, 0], [far, 0], [low, under(x)], [high, under(x)]], 0.055, C.dark, x + (side > 0 ? 0.055 : 0), 0, 0);
    bar.rotation.y = -Math.PI / 2;
  }
  box(stand, 0.76, 0.05, 0.05, C.dark, 0, 0.4, 0);

  const top = group(stand, 0, middle, 0);
  top.rotation.z = -tilt;
  box(top, wide, thick, deep, C.bone2, 0, -thick / 2, 0);
  // Paint laid on the face, in quads of [x, z] corners.
  const laid = (quads, paint, up) => flat(add(top, mergeGeometries(quads.map(([a, b, c, d]) => sheet([[a, b], [d, c]].map(row => row.map(([x, z]) => V(x, up, z)))))), paint));
  const strip = ([x0, z0], [x1, z1], half = 0.011) => {
    const a = [Math.min(x0, x1) - half, Math.max(z0, z1) + half], b = [Math.max(x0, x1) + half, Math.min(z0, z1) - half];
    return [[b[0], a[1]], [a[0], a[1]], [a[0], b[1]], [b[0], b[1]]];
  };
  laid([strip([-0.42, -0.24], [0.46, 0.24], 0)], C.bone, 0.006);
  // The sheet's end has rolled itself up.
  const roll = cyl(top, 0.045, 0.045, 0.48, 10, C.bone, -0.43, 0.04, 0);
  roll.rotation.x = Math.PI / 2;
  const plan = [[-0.28, -0.15], [0.02, -0.15], [0.02, -0.02], [0.20, -0.02], [0.20, 0.16], [-0.28, 0.16]];
  laid(plan.map((point, i) => strip(point, plan[(i + 1) % plan.length])), C.teal, 0.010);
  flat(add(top, new CircleGeometry(0.035, 10).rotateX(-Math.PI / 2), C.oxide, -0.10, 0.012, 0.04));
  for (const [x, z] of [[0.38, -0.18], [-0.32, 0.2]]) box(top, 0.1, 0.06, 0.09, C.dark, x, 0.03, z);
  // The dividers stand on their points.
  const head = [0.33, 0.27, 0.1];
  for (const x of [0.25, 0.40]) rod(top, [x, 0, 0.12], head, 0.014, C.brass, 4);
  cyl(top, 0.03, 0.03, 0.05, 6, C.brass, ...head);
  return stand;
}
