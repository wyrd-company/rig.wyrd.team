// The plumb line: a brass bob on a thin line, from a clamp and a small reel on
// the rail at Review. +x points out from the landing, and the rail is at -0.22.
import { CircleGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { turn } from "../../figures.js";
import { C, box, cyl } from "../cabins/cast.js";

/** `drop` is from the rail to the middle of the bob, which is a metre tall. */
export const plumbLine = drop => ({ frame, joint }) => {
  joint("clamp", box(frame, 0.17, 0.17, 0.15, C.dark, -0.225, 0, 0));
  // The arm carries the reel, which the line leaves on its outer side.
  box(frame, 0.17, 0.05, 0.03, C.dark, -0.07, 0, -0.065);
  const reel = cyl(frame, 0.075, 0.075, 0.1, 10, C.brass, -0.065, 0, 0);
  reel.rotation.x = Math.PI / 2;
  const line = box(frame, 0.04, drop - 0.45, 0.04, C.brass, 0, -(drop - 0.45) / 2, 0);
  line.geometry.setIndex([...line.geometry.index.array].filter((_, i) => i < 12 || i >= 24));

  const at = points => points.map(([r, y]) => [r, y - drop]), SIDES = 20;
  turn(frame, [at([[0.05, 0.40], [0.05, 0.50]]), at([[0.05, 0.50], [0, 0.50]])], C.brass, 8);
  const bob = turn(frame, [
    at([[0.22, 0.32], [0.22, 0.40]]), at([[0.15, 0.24], [0.22, 0.32]]),
    at([[0.38, 0.10], [0.15, 0.24]]), at([[0.08, -0.34], [0.38, 0.10]]),
  ], C.brass, SIDES);
  bob.geometry = mergeGeometries([bob.geometry, new CircleGeometry(0.22, SIDES).rotateX(-Math.PI / 2).translate(0, 0.40 - drop, 0)]);
  turn(frame, [at([[0.015, -0.50], [0.08, -0.34]])], C.dark, SIDES);
};
