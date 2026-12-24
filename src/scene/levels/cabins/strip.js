// The connection strip and what is on it: five sockets, the keypad, Wyrwood's
// two roots and the loose end. None of it moves with the side.
import { ExtrudeGeometry, Path, PlaneGeometry, Shape } from "three";
import { WIRE } from "../../../proof/primitives.js";
import { KEYPAD_Y, ROOT_AT, SOCKET_X, socketY, STRIP } from "./measures.js";
import { add, box, C, curve, cyl, disc, flat, glow, group, lead, sheet, stretch, turned, V, write } from "./cast.js";
import { ROOT_LEAD, workspace } from "./sequence.js";

const FRONT = STRIP.front;
export const SOCKETS = ["Caddy", "SSH", "T3 Code", "Xolotl", "Telemetry"];
const LAMPS = [WIRE.ingress, C.win, C.win, WIRE["model-exchanges"], WIRE.telemetry];
/** The middle of a socket's plug hole, just under its face. */
export const socketPin = i => V(SOCKET_X, socketY(i), FRONT + 0.015);
export const rootPin = i => V(...ROOT_AT[i], FRONT + 0.19);
/** In the upper edge of the keypad's case, over its screen. */
export const keypadPin = V(STRIP.x, KEYPAD_Y + 0.572, FRONT + 0.05);

/** One named socket. Its dial and its lamp are the same casting in two paints,
 * so a cable that ends in it is seated in one or the other. */
export function socket(ctx, i) {
  const y = socketY(i), g = ctx.frame;
  const collar = turned(g, [[0.060, 0], [0.084, 0], [0.084, 0.055], [0.076, 0.062], [0.060, 0.062], [0.060, 0]], C.dark, SOCKET_X, y, FRONT - 0.03);
  collar.rotation.x = Math.PI / 2;
  const [dark, lit] = [C.slate, LAMPS[i]].map((paint, k) => {
    const node = group(g);
    ctx.joint((k ? "lamp-" : "dial-") + i, node);
    disc(node, 0.056, 0.12, paint, SOCKET_X, y, FRONT - 0.035, 32, !!k);
    return node;
  });
  // What a cable plugs into. Nothing does before the sockets have power.
  const plug = group(g);
  ctx.joint("plug-" + i, plug, socketPin(i));
  write(g, "mono", SOCKETS[i], 0.18, C.dark, SOCKET_X - 0.17, y, FRONT + 0.016, { align: 1 });
  ctx.onPose(({ container }) => {
    const { sockets } = workspace(container);
    dark.visible = !sockets;
    lit.visible = plug.visible = sockets;
  });
}

export function buildStrip(ctx) {
  const plate = new Shape(), a = 0.738, b = 1.508, cut = 0.05;
  for (const [i, [x, y]] of [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut], [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]].entries())
    plate[i ? "lineTo" : "moveTo"](x, y);
  const middle = 1.70;
  const hole = (x, y, r) => plate.holes.push(new Path().absarc(x - STRIP.x, y - middle, r, 0, 2 * Math.PI, true));
  for (let i = 0; i < SOCKETS.length; i++) hole(SOCKET_X, socketY(i), 0.086);
  for (const [x, y] of ROOT_AT) hole(x, y, 0.172);
  const geometry = new ExtrudeGeometry(plate, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 16 });
  add(ctx.frame, geometry, C.bone, STRIP.x, middle, FRONT - 0.102);
  for (const [i, [x, y]] of ROOT_AT.entries()) {
    const cup = group(ctx.frame, x, y, FRONT);
    ctx.joint("root-socket-" + i, cup);
    const rim = turned(cup, [[0.130, -0.10], [0.170, -0.10], [0.170, 0.030], [0.155, 0.042], [0.130, 0.042], [0.130, -0.10]], C.dark, 0, 0, 0, 40);
    rim.rotation.x = Math.PI / 2;
    disc(cup, 0.132, 0.05, C.slate, 0, 0, -0.045, 40);
  }
  // Fixings at the head and a rule under the roots.
  for (const x of [-0.66, 0.66]) flat(disc(ctx.frame, 0.026, 0.01, C.dark, STRIP.x + x, middle + 1.43, FRONT + 0.004, 16));
  flat(box(ctx.frame, 1.2, 0.012, 0.006, C.bone2, STRIP.x, 2.59, FRONT + 0.004));
  for (const i of [2, 3, 4]) socket(ctx, i);
}

// --- The keypad ------------------------------------------------------------------
const PIXEL = 0.043, KEYS = "123456789*0#";
const DIGITS = {
  1: "010110010010111", 2: "110001010100111", 3: "110001010001110", 4: "101101111001001", 5: "111100110001110", 6: "011100110101010",
  7: "111001010010010", 8: "010101010101010", 9: "010101011001110", "*": "000000010000000", 0: "010101101101010", "#": "000000010000000",
};
const KEY = [
  "...............", ".....#####.....", "...#########...", "..####...####..", "..###.....###..", "..##.......##..", "..###.....###..", "..####...####..",
  "...#########...", ".....#####.....", "......###......", "......###......", "......###......", "......###......", "......###......", "......#######..",
  "......#######..", "......###......", "......######...", "......######...", "......###......", "......###......", "...............", "...............",
];
const SCREEN = FRONT + 0.125;
const pixelAt = (i, j) => [STRIP.x + (i - 7) * PIXEL, KEYPAD_Y + (11.5 - j) * PIXEL];
function pixel(parent, i, j, paint, lit, z, size = 0.86) {
  const [x, y] = pixelAt(i, j);
  return lit ? glow(parent, PIXEL * size, PIXEL * size, paint, x, y, z) : flat(add(parent, new PlaneGeometry(PIXEL * size, PIXEL * size), paint, x, y, z));
}

export function buildKeypad(ctx) {
  sheet(ctx.frame, 0.776, 1.176, 0.09, C.dark, STRIP.x, KEYPAD_Y, FRONT + 0.05, 0.06);
  sheet(ctx.frame, 0.69, 1.08, 0.012, C.night, STRIP.x, KEYPAD_Y, FRONT + 0.105, 0.03);
  const dial = group(ctx.frame);
  ctx.joint("dial", dial);
  const buttons = [...KEYS].map((digit, n) => {
    const column = n % 3, row = Math.floor(n / 3), on = group(ctx.frame), [x, y] = pixelAt(column * 5 + 2, row * 6 + 2.5);
    ctx.joint("button-" + n, on);
    for (const [parent, paint, z] of [[dial, C.dark, 0], [on, C.slate, 0.003]])
      flat(add(parent, new PlaneGeometry(PIXEL * 4.6, PIXEL * 5.6), paint, x, y, SCREEN + z));
    for (const [q, dot] of [...DIGITS[digit]].entries()) if (dot === "1") {
      const i = column * 5 + 1 + q % 3, j = row * 6 + Math.floor(q / 3);
      pixel(dial, i, j, C.slate, false, SCREEN + 0.0015);
      pixel(on, i, j, C.win, true, SCREEN + 0.006);
    }
    return on;
  });
  ctx.onPose(({ container }) => {
    const state = workspace(container);
    dial.visible = state.dial;
    for (const [n, on] of buttons.entries()) on.visible = state.buttons.includes(n);
  });
}
/** A third of the pixel key: its bow, its shaft or its teeth. */
export function buildKey(third) {
  return ctx => {
    const rows = [0, 1].map(half => {
      const node = group(ctx.frame), from = 8 * third + 4 * half;
      ctx.joint("rows-" + half, node);
      for (let j = from; j < from + 4; j++) for (const [i, dot] of [...KEY[j]].entries())
        if (dot === "#") pixel(node, i, j, WIRE.credentials, true, SCREEN + 0.004);
      return node;
    });
    ctx.onPose(({ container }) => {
      const { keyRows } = workspace(container);
      for (const [half, node] of rows.entries()) node.visible = keyRows[2 * third + half];
    });
  };
}
export const keyAnchor = third => V(...pixelAt([3, 7, 7][third], [4, 11, 18][third]), SCREEN + 0.004);
export const keypadAnchor = V(...pixelAt(2, 19.5), SCREEN);

// --- Wyrwood's roots and the loose end ----------------------------------------------
/** `from` gives each lead's points from the tree to the front of its socket,
 * `collars` where each comes out of the trunk, and `join` how far behind the
 * container's middle the tree's stretch of it ends. The two stretches are one
 * lead. The far one is painted only where the tree is too. */
export function buildRoots(from, collars, join) {
  return ctx => {
    const roots = ROOT_AT.map(([x, y], i) => {
      const root = group(ctx.frame), port = group(root), far = group(ctx.frame);
      far.userData.paintedWith = "wyrwood";
      ctx.joint("root-" + i, root);
      ctx.joint("port-" + i, port, rootPin(i));
      ctx.joint("far-" + i, far);
      const path = curve([...from[i], [x, y + 0.60, FRONT + 0.58], [x, y + 0.22, FRONT + 0.52], [x, y + 0.03, FRONT + 0.34], [x, y, FRONT + 0.19]]);
      // They overlap by a hand's length, each with its own end inside the other.
      const place = z => { let at = 0; while (path.getPoint(at).z < z) at += 0.001; return at; };
      stretch(far, path, 0, place(join + 0.18), 0.06, WIRE.credentials, "credentials", 48, 1);
      stretch(root, path, place(join - 0.12), 1, 0.06, WIRE.credentials, "credentials", 120, 0);
      const collar = group(far);
      collar.position.set(...collars[i].at);
      collar.quaternion.setFromUnitVectors(V(0, 1, 0), V(...collars[i].along).normalize());
      cyl(collar, 0.15, 0.19, 0.24, 24, C.brass);
      cyl(collar, 0.12, 0.12, 0.30, 24, C.dark);
      const plug = disc(root, 0.125, 0.24, C.brass, x, y, FRONT + 0.10, 40);
      plug.name = "plug-" + i;
      disc(root, 0.15, 0.05, C.dark, x, y, FRONT + 0.13, 40);
      return { root, port, far };
    });
    ctx.onPose(({ container }) => {
      const state = workspace(container).roots;
      for (const [i, { root, port, far }] of roots.entries()) {
        root.visible = far.visible = state[i].shown;
        port.visible = state.every(r => r.home);
        root.position.set(...ROOT_LEAD).multiplyScalar(state[i].out);
      }
    });
  };
}

const hang = [[0, 0, 0.02], [0, -0.03, 0.17], [-0.02, -0.16, 0.24], [-0.05, -0.46, 0.25], [-0.05, -0.86, 0.24]];
/** In the head of the bare plug. */
export const looseAt = V(SOCKET_X - 0.05, socketY(4) - 0.87, FRONT + 0.24);
export function buildLooseEnd({ frame }) {
  lead(frame, hang.map(([x, y, z]) => [SOCKET_X + x, socketY(4) + y, FRONT + z]), 0.042, WIRE.telemetry, "telemetry", 8);
  const { x, z } = looseAt, y = socketY(4);
  cyl(frame, 0.07, 0.08, 0.20, 24, C.dark, x, y - 0.95, z);
  cyl(frame, 0.052, 0.052, 0.12, 24, C.brass, x, y - 1.11, z);
}
