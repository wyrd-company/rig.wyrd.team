// What stands on the ground: a foot, the same on all five legs, and the host
// agent on it. design/briefs/finish-legs-and-keel.md, "The foot and the host
// agent", has the figures.
import { Group } from "three";
import { beam } from "../../../proof/primitives.js";
import { defaultBodies } from "../../defaults.js";
import { bolts, hatch } from "../../shapes.js";
import { C, V, box, cyl, flat, group } from "../cabins/cast.js";
import { bent, spun } from "./castings.js";

const RING = 1.5; // its top, which the agent stands on
/** The top of the gaiter that the ankle turns in. */
export const GAITER = RING + 0.81;
const slim = "leg-05-workstation";
/** How far the agent's middle is from the ankle. On legs 01 and 05 the shin
 * leans over the side it stands on, more or less as the Rig walks. */
export const agentReach = leg => leg === "leg-01-infra" || leg === slim ? 2.8 : 2;
/** Where the brackets of the agent's shelf stand on the base, from the agent's
 * origin. They keep to the flat of it, which is smaller on the slim leg. */
export const brackets = leg => [-0.75, 0.75].map(x => [x, -0.5, agentReach(leg) - (agentReach(leg) === 2 ? 2.2 : leg === slim ? 2.15 : 2.7)]);

/** The foot of `role`, whose toes spread round `role.th`. It stays level. */
export function buildFoot(frame, role) {
  const s = role.thin ? 0.78 : 1, out = -role.th * Math.PI / 180;
  spun(frame, [[0, 0], [3.9 * s, 0], [3.9 * s, 0.35], [3 * s, 1], [0, 1]], C.bone2, 44).name = "base";
  spun(frame, [[2.2 * s, 1], [2.2 * s, RING], [0, RING]], role.col, 36).name = "ring";
  // The ankle turns in it. The agent's cabinet stands 5 cm off its first step.
  const gaiter = [0.8, 0.68, 0.56].flatMap((r, i) => [[r * s, RING + 0.27 * i], [r * s, RING + 0.27 * (i + 1)]]);
  spun(frame, [[0, RING], ...gaiter, [0, GAITER]], C.dark, 24).name = "gaiter";

  const toes = group(frame);
  toes.rotation.y = out;
  // One between each two toes, and ten round the heel.
  const seats = [-25.8, 25.8, ...Array.from({ length: 10 }, (_, i) => 74.4 + 23.5 * i)];
  for (const seat of seats) {
    const angle = seat * Math.PI / 180, c = Math.cos(angle), z = Math.sin(angle), r = 3.45 * s;
    bolts(toes, [[r * c, 0.675, r * z]], 0.26, C.brass, [0.65 * c, 0.9 * s, 0.65 * z], { laid: true });
  }
  for (const turn of [-0.9, 0, 0.9]) {
    const toe = group(toes);
    toe.rotation.y = -turn;
    toe.translateX(3.6 * s);
    box(toe, 2.2, 0.7, 1.3, C.dark, 0, 0.35, 0);
    cyl(toe, 0.2, 0.2, 1.6, 16, C.brass, -0.05 * s, 0.62, 0).rotation.x = Math.PI / 2;
    for (const x of [0.28, 0.78]) box(toe, 0.16, 0.1, 1, C.slate, x, 0.73, 0);
  }
}

export function footShadow(frame, role) {
  const s = role?.thin ? 0.78 : 1;
  spun(frame, [[3.9 * s, 0], [3.9 * s, 0.35], [2.2 * s, RING], [0, RING]], C.dark, 24);
  const toes = group(frame);
  toes.rotation.y = -(role?.th ?? 0) * Math.PI / 180;
  for (const turn of [-0.9, 0, 0.9]) {
    const toe = group(toes);
    toe.rotation.y = -turn;
    box(toe, 2.2, 0.7, 1.3, C.dark, 3.6 * s, 0.35, 0);
  }
}

/** The Wyrwood host agent: a cabinet with the two sockets it gives a cabin,
 * gripped by two roots. Its front faces away from the ankle, along -z. */
export const hostAgent = {
  ...defaultBodies.pod,
  // The credentials wire ends on the collar.
  anchor: V(0, 2.075, 0),
  fittings: { ...defaultBodies.pod.fittings, in: V(0, 2.075, 0) },
  build({ frame }) {
    box(frame, 2.3, 1.7, 2.3, C.bone, 0, 0.85, 0).name = "cabinet";
    box(frame, 2.5, 0.2, 2.5, C.dark, 0, 1.8, 0);
    cyl(frame, 0.5, 0.5, 0.175, 20, C.leaf, 0, 1.9875, 0);
    for (const side of [-1, 1]) {
      // It leaves the collar, goes over the lid's edge and grips the side.
      const root = [[0.35, 1.98, 0.1], [0.95, 2.05, 0.14], [1.37, 1.9, 0.12], [1.34, 1.25, 0], [1.15, 0.6, -0.06]];
      bent(frame, root.map(([x, y, z]) => [side * x, y, side * z]), C.leaf2);
    }
    // A door on one half of the front and the sockets on the other, one above
    // the other. Side by side they are a pair of eyes.
    const front = group(frame, 0, 0, -1.15);
    front.rotation.y = Math.PI;
    hatch(front, 0.8, 1.2, C.bone, -0.55, 0.85, 0);
    // The lower is the Vault socket, and the lit one is the SSH agent's.
    for (const [y, paint, lit] of [[0.46, C.leaf2, false], [1.22, C.win, true]]) {
      const socket = group(front, 0.55, y, 0);
      socket.rotation.x = Math.PI / 2;
      // Nothing dark goes round the lamp, so that it can be seen from the ground.
      spun(socket, [[0.36, 0], [0.36, 0.14], [0, 0.14]], C.bone, 16);
      flat(spun(socket, [[0.3, 0.15], [0, 0.15]], paint, 16, 0, 0, 0, lit));
    }
    // The foot's ring carries the inner side and this shelf the outer. It runs
    // in as far as the smaller ring of the slim leg.
    const shelf = group(frame), leg = frame.userData.leg, inner = agentReach(leg) - 1.25;
    shelf.name = "shelf";
    box(shelf, 2.3, 0.12, inner + 1.15, C.dark, 0, -0.06, (inner - 1.15) / 2);
    for (const [x, y, z] of brackets(leg)) beam(shelf, V(x, y - 0.08, z), V(x, -0.1, -1), 0.16, 0.16, C.dark);
  },
  shadow() {
    const g = new Group();
    box(g, 2.5, 1.9, 2.5, C.dark, 0, 0.95, 0);
    return [g];
  },
};
