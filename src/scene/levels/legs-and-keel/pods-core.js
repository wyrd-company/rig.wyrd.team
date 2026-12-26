// The five services on leg 01. Its cameras see them from the hip side and from
// the hull's side of the leg, so their fronts face -x.
import { BoxGeometry, Group } from "three";
import { bolts } from "../../shapes.js";
import { C, add, box, cyl, disc, glow, group } from "../cabins/cast.js";
import { bent, hipped, spun } from "./castings.js";
import { housing, quiet, side } from "./housing.js";

/** A plain shadow, box by box: width, height, depth and the middle of each. */
export const plain = boxes => () => {
  const g = new Group();
  for (const [w, h, d, x, y, z] of boxes) box(g, w, h, d, C.dark, x, y, z);
  return [g];
};

/** Six small housings, and the one that manages them on a step above the rest. */
export function swarmManager(g) {
  housing(g, 1, C.slate, { front: "-x", vents: ["-z"], panes: ["x", "z"] });
  const lid = 2.075;
  for (const x of [-0.6, 0.45]) for (const z of [-0.8, 0, 0.8]) {
    const manager = x > 0 && z === 0, small = group(g, x, lid, z);
    if (manager) {
      small.position.y += 0.4;
      box(small, 0.75, 0.43, 0.7, C.dark, 0, -0.215, 0);
    }
    box(small, 0.55, 0.5, 0.55, manager ? C.mustard : C.bone, 0, 0.22, 0);
    box(small, 0.63, 0.1, 0.63, C.dark, 0, 0.5, 0);
    quiet(small);
    if (manager) for (const way of ["-x", "x", "-z"]) glow(side(small, way, 0.275), 0.34, 0.24, C.win, 0, 0.23, 0.015);
  }
}

/** A gate that stands open. The two panes of light come sixth and seventh of
 * its meshes, after its bracket: the ingress wire goes through them and names
 * them so. */
export function caddyGate(g) {
  for (const x of [-1, 1]) box(g, 0.5, 2.5, 0.5, C.oxide, x, 1.3, 0);
  // The wire's bracket is on the lintel's front edge.
  box(g, 2.9, 0.6, 0.7, C.oxide, 0, 2.8, 0);
  glow(g, 1.4, 1.9, C.win, 0, 1.2, 0.05);
  glow(g, 1.4, 1.9, C.win, 0, 1.2, -0.05, Math.PI);
  for (const x of [-1, 1]) {
    quiet(box(g, 0.62, 0.3, 0.72, C.dark, 1.06 * x, 0.23, 0));
    quiet(box(g, 0.62, 0.2, 0.62, C.dark, 1.06 * x, 2.42, 0));
    // A leaf, slid back along the outside of its post.
    quiet(box(g, 0.12, 1.75, 1.2, C.bone2, 1.33 * x, 1.32, 0.33));
    quiet(box(g, 0.2, 0.16, 1.32, C.dark, 1.33 * x, 1.32, 0.33));
  }
  hipped(g, [3.4, 1.2], [2.6, 0.45], 0.42, C.dark, 0, 3.08, 0);
  add(g, new BoxGeometry(0.34, 0.36, 0.34), C.win, 0, 3.66, 0, true);
  box(g, 0.46, 0.08, 0.46, C.dark, 0, 3.87, 0);
}

/** A padlock: its shackle stands along the lid's back edge. */
export function pocketId(g) {
  const s = 0.85, lid = 1.95 * s + 0.125;
  housing(g, s, C.mustard, { front: "-z", vents: ["z"], panes: ["x"] });
  // The keyway is on the padlock's face, below the shackle.
  const face = side(g, "-x", 1.15 * s), y = 1.05 * s, plate = group(face, 0, y, 0);
  plate.rotation.x = Math.PI / 2;
  spun(plate, [[0.52, -0.03], [0.52, 0.09], [0.4, 0.09], [0.4, 0.05], [0, 0.05]], C.dark, 24);
  disc(face, 0.13, 0.04, C.win, 0, y + 0.08, 0.06, 16, true);
  glow(face, 0.12, 0.3, C.win, 0, y - 0.09, 0.075);
  // The ingress wire goes out past one end of it.
  const top = lid + 0.95 - 0.12, r = 0.4;
  const arch = Array.from({ length: 11 }, (_, i) => {
    const angle = Math.PI * i / 10;
    return [-r * Math.cos(angle), top - r + r * Math.sin(angle), 0];
  });
  const shackle = group(g, 0.74, 0, 0.2);
  shackle.rotation.y = Math.PI / 2;
  bent(shackle, [[-r, lid - 0.05, 0], ...arch, [r, lid - 0.05, 0]], C.slate, 0.12, 8, 1);
  for (const z of [-r, r]) box(shackle, 0.34, 0.16, 0.34, C.dark, z, lid + 0.05, 0);
}

/** Four roots from one collar, over the lid's corners and down to the plinth. */
export function wyrwoodController(g) {
  const s = 0.9, lid = 1.95 * s + 0.125, top = 1.98;
  housing(g, s, C.leaf, { front: "-x", vents: ["-z"], panes: ["x", "z"] });
  // The credentials wire comes in low over the lid and ends on the collar's top,
  // so the collar slopes away from it.
  spun(g, [[0, lid - 0.03], [0.5, lid - 0.03], [0.15, top], [0, top]], C.leaf, 20);
  // Each runs out over the lid, turns down through its corner and grips the
  // plinth. Further out, one would cover Pocket ID in leg 01's own view.
  const lean = 0.17, turn = Array.from({ length: 7 }, (_, i) => {
    const angle = Math.PI / 2 + lean - i / 6 * (Math.PI / 2 + lean + 0.09);
    return [1.24 + 0.3 * Math.cos(angle), 1.65 + 0.3 * Math.sin(angle), 0];
  });
  for (let i = 0; i < 4; i++) {
    const root = group(g);
    root.rotation.y = (i + 0.5) * Math.PI / 2;
    bent(root, [[0.3, 1.8, 0], ...turn, [1.49, 0.6, 0], [1.34, 0.18, 0]], C.leaf2, 0.15);
  }
}

/** An engine: a flywheel on the side away from the leg, and an exhaust. */
export function actionsRunner(g) {
  const s = 0.85, lid = 1.95 * s + 0.125, half = 1.15 * s;
  housing(g, s, C.bone2, { front: "-z", vents: [], panes: ["x", "z", "-x"] });
  const wheel = group(g, -half - 0.24, 0.97, 0.12);
  wheel.rotation.z = Math.PI / 2;
  spun(wheel, [[0.62, -0.1], [0.82, -0.1], [0.82, 0.1], [0.62, 0.1], [0.62, -0.1]], C.dark, 28);
  for (let i = 0; i < 5; i++) {
    const spoke = group(wheel);
    spoke.rotation.y = i * 2 * Math.PI / 5;
    box(spoke, 0.56, 0.09, 0.12, C.dark, 0.38, 0, 0);
  }
  spun(wheel, [[0.17, -0.3], [0.17, 0.16], [0, 0.16]], C.brass, 12);
  const stack = group(g, 0.68, lid, 0.68);
  spun(stack, [[0.26, -0.04], [0.26, 0.1], [0.15, 0.1], [0.15, 1.42], [0.3, 1.5], [0.2, 1.7], [0, 1.7]], C.dark, 12);
  quiet(bolts(g, [[-0.4, lid, 0.3], [-0.4, lid, -0.3], [0.2, lid, -0.3]], 0.16, C.brass, [0, 1, 0]));
}
