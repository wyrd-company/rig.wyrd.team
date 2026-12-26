// What a pod stands on and is housed in: the bracket on the girder, and a
// housing with a plinth, a body and a lid. design/briefs/finish-legs-and-keel.md,
// "The pods". What stands on the housing is the service, and is in the pods' own
// files.
import { hatch, louvre } from "../../shapes.js";
import { C, box, flat, glow, group, prism } from "../cabins/cast.js";

/** The top of a bracket's plate, above the pod's origin. */
export const PLATE = 0.105;

/** One side of a housing `half` metres from its middle, as a surface that faces
 * +z. `way` is the axis it faces along. */
export function side(parent, way, half) {
  const g = group(parent), sign = way[0] === "-" ? -1 : 1, axis = way.at(-1);
  g.position[axis] = sign * half;
  g.rotation.y = axis === "x" ? sign * Math.PI / 2 : sign < 0 ? Math.PI : 0;
  return g;
}

/** Without ink. On a phone a line is as wide as a hand's breadth of a pod, so
 * what is small on one keeps its paint and its shading and has no line. */
export function quiet(root) {
  root.traverse(node => { if (node.isMesh) flat(node); });
  return root;
}

// A door is a shade apart from the wall it is in, since it has no line.
const doors = {
  [C.bone]: C.bone2, [C.bone2]: C.bone, [C.slate]: C.dark, [C.mustard]: C.brass, [C.leaf]: C.leaf2, [C.teal]: C.tealD, [C.oxide]: C.oxideD,
};
/** A door on the front of a housing painted `paint`, and a vent. */
export const door = (face, w, h, paint, x, y) => quiet(hatch(face, w, h, doors[paint], x, y, 0));
export const vent = (face, w, h, x, y) => quiet(louvre(face, w, h, 3, C.dark, x, y, 0));

/** A lit window in a dark frame. */
export function pane(face, w, h, x, y) {
  quiet(box(face, w + 0.12, h + 0.12, 0.08, C.dark, x, y, 0.01));
  glow(face, w, h, C.win, x, y, 0.06);
}

/** A housing at the pod's own scale. The middle of its lid stays at 1.95 of it,
 * which is where the cables and the socket proxy find it. `front` has the door,
 * the vent and a window, `vents` a vent under the window, and `panes` a window. */
export function housing(parent, s, paint, { front, vents = [], panes = [] }) {
  const half = 1.15 * s, foot = 0.25, top = 1.9 * s;
  box(parent, 2 * half - 0.3, 0.3, 2 * half - 0.3, C.dark, 0, PLATE + 0.12, 0);
  box(parent, 2 * half, top - foot, 2 * half, paint, 0, (top + foot) / 2, 0);
  box(parent, 2.5 * s, 0.25, 2.5 * s, C.dark, 0, 1.95 * s, 0);
  for (const way of [front, ...vents, ...panes]) {
    const face = side(parent, way, half);
    // The window is in the middle, where it has always been lit.
    pane(face, 0.9 * s, 0.45 * s, 0, 1.1 * s);
    if (way === front) door(face, 0.48 * s, 1.2 * s, paint, 0.84 * s, 0.95 * s);
    if (!panes.includes(way)) vent(face, 0.8 * s, 0.34 * s, 0, 0.54 * s);
  }
}

/** What carries a pod at the side of a girder: a plate, on two gussets that run
 * in to the girder's web. `rise` is how far the pod stands above the others. */
export function sideBracket(frame, side, rise) {
  box(frame, 2.7, 0.25, 2.9, C.dark, 0, -0.02, 0).name = "plate";
  // The web is a metre in from the pod's middle. A raised pod stands on the rail.
  const web = rise ? 0.62 : 1.02, low = rise ? 0.75 : 1.3;
  const gussets = group(frame);
  if (side < 0) gussets.rotation.y = Math.PI;
  prism(gussets, [[1.2, -0.12], [-web, -0.12], [-web, -low], [-web + 0.2, -low]], 0.22, C.dark, 0, 0, -0.11);
}

/** What carries a pod on the middle of a girder that slopes at `slope` with its
 * top `drop` below the pod's origin: a plate on two wedges, level on top. The
 * plate is short, so that its uphill edge stays in the flange. */
export function saddleBracket(frame, slope, drop, depth) {
  const thick = 0.17, under = PLATE - thick;
  box(frame, 3, thick, depth, C.dark, 0, PLATE - thick / 2, 0).name = "plate";
  const reach = depth / 2 - 0.08, girder = z => (z * Math.sin(slope) - drop) / Math.cos(slope);
  // The wedge ends where the girder comes up to the plate.
  const up = Math.min(reach, (drop + (under - 0.05) * Math.cos(slope)) / Math.sin(slope));
  for (const x of [-0.65, 0.65]) {
    const wedge = group(frame, x + 0.09, 0, 0);
    wedge.rotation.y = -Math.PI / 2;
    prism(wedge, [[-reach, girder(-reach) - 0.02], [up, girder(up) - 0.02], [up, under + 0.02], [-reach, under + 0.02]], 0.18, C.dark, 0, 0, 0);
  }
}
