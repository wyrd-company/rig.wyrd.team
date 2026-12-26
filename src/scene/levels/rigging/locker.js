// The Kaizen locker at the mast's foot, where observations are left: a slot with
// a note in it, two doors, and the lamp trimmer's shears on its side. Its front
// is +z, the side the Frame stop sees.
import { PlaneGeometry } from "three";
import { turn } from "../../figures.js";
import { louvre } from "../../shapes.js";
import { C, add, box, flat, group, prism } from "../cabins/cast.js";

export function locker({ frame, joint }) {
  joint("plinth", box(frame, 1.2, 0.14, 1, C.dark, 0, 0.07, 0));
  box(frame, 1.12, 1.42, 0.9, C.tealD, 0, 0.83, 0);
  // The lid slopes to the front.
  const lid = prism(frame, [[-0.5, 1.52], [0.5, 1.52], [0.5, 1.56], [-0.3, 1.70], [-0.5, 1.70]], 1.2, C.dark, 0.6, 0, 0);
  lid.rotation.y = -Math.PI / 2;
  const front = 0.45;
  for (const side of [-1, 1]) {
    box(frame, 0.5, 0.86, 0.06, C.teal, side * 0.265, 0.62, front + 0.02);
    louvre(frame, 0.36, 0.26, 3, C.teal, side * 0.265, 0.84, front + 0.05);
    const knob = turn(group(frame, side * 0.07, 0.6, front + 0.05), [[[0.035, 0], [0.035, 0.05]], [[0.035, 0.05], [0, 0.06]]], C.brass, 8);
    knob.rotation.x = Math.PI / 2;
  }
  // The flap, its slot, and a note half in it.
  box(frame, 0.86, 0.26, 0.06, C.bone, 0, 1.28, front + 0.01);
  const face = front + 0.04;
  flat(add(frame, new PlaneGeometry(0.56, 0.05), C.dark, 0, 1.27, face + 0.005));
  const note = box(frame, 0.27, 0.015, 0.2, C.bone2, 0.03, 1.32, face + 0.05);
  note.rotation.set(-0.95, 0, 0.12);

  // The shears hang on an iron peg out from the side, flat to the front, so
  // that their two bows and crossed blades are seen from there.
  const shears = group(frame, 0.74, 1.06, 0.2);
  box(shears, 0.32, 0.05, 0.05, C.dark, -0.05, 0.13, -0.045);
  for (const side of [-1, 1]) {
    const bow = turn(shears, [[[0.085, -0.02], [0.085, 0.02]], [[0.085, 0.02], [0.045, 0.02]], [[0.045, 0.02], [0.045, -0.02]]], C.brass, 10);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(side * 0.09, 0.07, 0);
    prism(shears, [[side * 0.10, 0], [side * 0.055, 0], [-side * 0.055, -0.32], [-side * 0.03, -0.34]], 0.025, C.brass, 0, 0, side > 0 ? 0 : -0.025);
  }
}
