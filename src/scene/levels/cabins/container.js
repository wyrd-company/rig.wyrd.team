// The container itself: its shell, the side that lowers with its stays, the
// lifting bar, and the operator who stands on the side at step 11.
import { SphereGeometry } from "three";
import { BAR, BAY, bay, DEEP, FLOOR, HALF, SIDE, STAY_LINK, STAY_X } from "./measures.js";
import { add, box, C, corrugated, cyl, flat, glow, group, rod, sheet, V, write } from "./cast.js";
import { stay, workspace } from "./sequence.js";

const named = (mesh, name) => { mesh.name = name; return mesh; };
/** The meshes of a body that carry a name, for the solids' declarations. */
export const pieces = (instance, ...names) => {
  const found = [];
  instance.frame.traverse(node => { if (names.includes(node.name)) found.push(node); });
  return found;
};

// A rod's two ends, on the bar's cross-piece and on a corner casting's top.
export const rods = [-1, 1].flatMap(x => [-1, 1].map(z => ({
  top: V(x * BAR.end, BAR.y - 0.2, z * 0.90), foot: V(x * (HALF - 0.05), 3.50, z * 1.78),
})));
export const slingLugs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => V(x * 2.53, BAR.y + (z > 0 ? 0.62 : 0.37), z * BAR.z));
export const lineLug = V(BAR.end, BAR.y + 0.25, -0.75);

function lockbar(parent, x, high, z) {
  rod(parent, [x, 0.12, z], [x, high - 0.12, z], 0.032, C.bone, 16);
  for (const y of [0.2, high / 2 + 0.5, high - 0.2]) box(parent, 0.16, 0.12, 0.09, C.dark, x, y, z - 0.02);
  box(parent, 0.34, 0.07, 0.06, C.brass, x + 0.14 * Math.sign(-x || 1), 1.15, z + 0.05);
}

function shell(parent) {
  const g = named(group(parent), "shell");
  for (const y of [0.05, 3.35]) named(box(g, 2 * HALF + 0.2, 0.22, 3.66, C.dark, 0, y, 0), y < 1 ? "rail" : "roof");
  named(box(g, 10.46, FLOOR - 0.16, 3.34, C.dark, 0.77, (FLOOR + 0.16) / 2, -0.03), "floor");
  // Seams across the roof.
  for (let i = -3; i <= 3; i++) flat(box(g, 0.05, 0.006, 3.5, C.slate, i * 1.72, 3.463, 0));
  const back = corrugated(g, 2 * HALF, 3.3, C.teal);
  back.rotation.y = Math.PI;
  back.position.z = -DEEP;
  const end = corrugated(g, 2 * DEEP, 3.3, C.teal);
  end.rotation.y = -Math.PI / 2;
  end.position.x = -HALF;
  // The wall behind the connection strip stops short of its sockets, so that
  // the leads from the racks reach them from behind.
  corrugated(g, 1.24, 3.3, C.teal).position.set(-HALF + 0.62, 0, DEEP - 0.08);
  for (const [i, [x, y, z]] of [-1, 1].flatMap(x => [-1, 1].flatMap(z => [0.05, 3.35].map(y => [x, y, z]))).entries()) {
    named(box(g, 0.34, 0.30, 0.34, C.bone, x * HALF, y, z * 1.78), "casting-" + i);
    if (y < 1) box(g, 0.16, 3.2, 0.16, C.dark, x * (HALF - 0.02), 1.7, z * 1.75);
  }
  // The post at the end of the opening.
  box(g, 0.08, 3.08, 0.08, C.dark, -4.51, 1.70, 1.68);
  // Its own two doors, on the far end.
  for (const z of [-1, 1]) {
    const leaf = group(g, HALF + 0.03, 0.16, z * 0.89);
    leaf.rotation.y = Math.PI / 2;
    sheet(leaf, 1.70, 3.02, 0.08, C.teal, 0, 1.54, 0);
    for (const y of [0.62, 1.54, 2.46]) sheet(leaf, 1.46, 0.74, 0.03, C.tealD, 0, y, 0.05);
    for (const x of [-0.42, 0.36]) lockbar(leaf, x, 3.06, 0.14);
  }
  box(g, 11.9, 3.06, 0.04, C.tealD, 0, 1.7, -1.70);
}

function bar(parent) {
  const g = named(group(parent), "bar"), { y, high, z, end } = BAR;
  box(g, 10.4, high, 0.30, C.oxide, 0, y, z);
  box(g, 10.4, 0.5, 0.30, C.oxide, 0, y, -z);
  for (const x of [-2.53, 0, 2.53]) box(g, 0.26, 0.3, 1.24, C.oxide, x, y, 0);
  for (const side of [-1, 1]) {
    box(g, 0.5, 0.5, 2.10, C.dark, side * end, y, 0);
    for (const up of [-0.34, 0.34]) flat(box(g, 0.07, 0.07, 0.012, C.dark, side * 4.95, y + up, z + 0.155));
  }
  // A lip along the face's two edges.
  for (const up of [-0.455, 0.455]) flat(box(g, 10.2, 0.025, 0.012, C.oxideD, 0, y + up, z + 0.155));
  for (const p of slingLugs) box(g, 0.16, 0.24, 0.16, C.dark, p.x, p.y, p.z);
  write(g, "syne", "menagerie", 0.86, C.bone, 0, y + 0.06, z + 0.163);
  for (const [i, { top, foot }] of rods.entries()) {
    const run = foot.clone().sub(top).normalize().multiplyScalar(0.05);
    named(rod(parent, top.clone().sub(run).toArray(), foot.clone().add(run).toArray(), 0.035, C.dark, 16), "rod-" + i);
  }
}

function side(ctx) {
  const door = group(ctx.frame, SIDE.x, SIDE.hinge, SIDE.z), { wide, high, liner } = SIDE;
  ctx.joint("side", door);
  corrugated(door, wide, high, C.teal);
  box(door, wide - 0.04, high - 0.04, liner - 0.05, C.bone2, 0, high / 2, -(liner + 0.05) / 2);
  // Boards on the inner face, which is the deck a thing rolls in over.
  flat(box(door, wide - 0.1, 0.016, 0.004, C.wood, 0, high / 2, -liner));
  for (let i = -2; i <= 2; i++) flat(box(door, 0.016, high - 0.1, 0.004, C.wood, i * BAY, high / 2, -liner));
  for (const x of [-5.05, 5.05]) lockbar(door, x, high, 0.13);
  for (let i = 0; i < 6; i++) {
    box(door, 1.02, 0.56, 0.05, C.dark, bay(i) - SIDE.x, 2.42, 0.06);
    flat(box(door, 0.88, 0.42, 0.01, C.night, bay(i) - SIDE.x, 2.42, 0.088));
  }
  write(door, "syne", "Workspace", 0.98, C.bone, 0, 1.12, 0.072);
  for (const x of STAY_X) box(door, 0.032, 0.10, 0.06, C.dark, x - SIDE.x, high - 0.05, 0.04);
  const windows = group(door);
  ctx.joint("windows", windows);
  for (let i = 0; i < 6; i++) glow(windows, 0.88, 0.42, C.win, bay(i) - SIDE.x, 2.42, 0.097);
  const seam = group(ctx.frame);
  ctx.joint("seam", seam);
  const z = SIDE.z + 0.03, middle = SIDE.hinge + high / 2;
  for (const up of [-1, 1]) glow(seam, wide + 0.05, 0.045, C.win, SIDE.x, middle + up * high / 2, z + 0.06);
  for (const along of [-1, 1]) glow(seam, 0.045, high, C.win, SIDE.x + along * wide / 2, middle, z + 0.06);
  // Two links on each stay, along +y from the joint each turns on.
  const links = STAY_X.map((x, i) => ["head", "edge"].map(end => {
    const link = group(ctx.frame, x);
    rod(link, [0, 0, 0], [0, STAY_LINK, 0], 0.016, C.dark, 8);
    ctx.joint(`stay-${end}-${i}`, link);
    return link;
  }));
  return ({ turn, windows: lit, seam: shut }) => {
    door.rotation.x = turn;
    windows.visible = lit;
    seam.visible = shut;
    const [head, elbow, edge] = stay(turn);
    for (const pair of links) for (const [link, from] of [[pair[0], head], [pair[1], edge]]) {
      link.position.y = from[0];
      link.position.z = from[1];
      link.rotation.x = Math.atan2(elbow[1] - from[1], elbow[0] - from[0]);
    }
  };
}

function operator(ctx) {
  const someone = group(ctx.frame, 5.62, FLOOR, 4.3);
  ctx.joint("operator", someone);
  cyl(someone, 0.17, 0.30, 1.16, 24, C.dark, 0, 0.58, 0);
  cyl(someone, 0.21, 0.19, 0.07, 24, C.oxide, 0, 1.17, 0);
  add(someone, new SphereGeometry(0.2, 24, 16), C.teal, 0, 1.40, 0);
  return state => { someone.visible = state.someone; };
}

export function buildContainer(ctx) {
  shell(ctx.frame);
  bar(ctx.frame);
  const moves = [side(ctx), operator(ctx)];
  ctx.onPose(({ container }) => { const state = workspace(container); for (const move of moves) move(state); });
}
