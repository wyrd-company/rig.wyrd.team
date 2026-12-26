// The agents that run other people's work: Arcane's and its socket proxy on
// legs 02 and 04, and the two pods on leg 05.
import { handwheel } from "../../shapes.js";
import { C, box, group } from "../cabins/cast.js";
import { spun, taper } from "./castings.js";
import { PLATE, housing, pane, side } from "./housing.js";

/** Three trays, one on another, each its own project. They are on a core that
 * stands on `seat`, let in by 2 cm. */
function trays(g, half, seat, foot, top, paint) {
  const pitch = (top - foot) / 3, high = pitch - 0.09, low = seat - 0.02, head = top + 0.05;
  box(g, 2 * half - 0.2, head - low, 2 * half - 0.2, C.dark, 0, (head + low) / 2, 0).name = "core";
  for (let i = 0; i < 3; i++) box(g, 2 * half, high, 2 * half, paint, 0, foot + pitch * i + high / 2, 0);
}

/** Which side of a girder the agent is on decides its size: it is smaller on a
 * rail than on the middle of a leg. */
export const arcaneScale = side => side ? 0.72 : 0.75;

/** Three trays that one handwheel works. The lid stays level, and bare where
 * the socket proxy stands. */
export function arcaneAgent(g, onRail) {
  const s = arcaneScale(onRail), half = 1.15 * s;
  trays(g, half, PLATE, PLATE + 0.1, 1.95 * s - 0.05, onRail ? C.tealD : C.bone2);
  box(g, 2.5 * s, 0.25, 2.5 * s, C.dark, 0, 1.95 * s, 0);
  for (const way of ["-x", "z", "-z"]) pane(side(g, way, half), 0.9 * s, 0.45 * s, 0, 1.1 * s);
  // The front has the wheel, so its window stands to one side of it.
  const front = side(g, "x", half);
  pane(front, 0.9 * s, 0.45 * s, -0.37, 1.1 * s);
  handwheel(front, 0.3, 3, C.brass, 0.42, 1.02 * s, 0);
}

/** One socket behind a thick rim, and a flap beside it that opens one way. It
 * stands on the Arcane agent's lid. */
export function socketProxy(g) {
  box(g, 0.58, 0.43, 0.5, C.dark, 0, 0, 0);
  const face = side(g, "x", 0.29), socket = group(face, -0.07, 0.01, 0);
  socket.rotation.x = Math.PI / 2;
  spun(socket, [[0.17, -0.03], [0.17, 0.09], [0.1, 0.09], [0.1, 0]], C.bone2, 16);
  box(face, 0.1, 0.32, 0.09, C.brass, 0.17, 0.01, 0.015);
}

/** The deck's crane, at work in small. */
export function menageriePod(g) {
  const s = 0.8, lid = 1.95 * s + 0.125;
  housing(g, s, C.oxide, { front: "-z", vents: ["x"], panes: ["-x", "z"] });
  const crane = group(g, -0.5, lid, -0.3), y = 1.25;
  crane.rotation.y = -0.6;
  box(crane, 0.46, 0.14, 0.46, C.dark, 0, 0.04, 0);
  box(crane, 0.2, y, 0.2, C.dark, 0, y / 2, 0);
  const jib = group(crane, 0, y, 0);
  jib.rotation.y = Math.PI / 2;
  taper(jib, { z: -0.6, w: 0.16, h: 0.3 }, { z: 1.6, w: 0.16, h: 0.16, y: 0.07 }, C.oxide);
  box(crane, 0.36, 0.42, 0.4, C.dark, -0.55, y - 0.12, 0);
  box(crane, 0.05, 0.42, 0.05, C.dark, 1.42, y - 0.18, 0);
  box(crane, 0.5, 0.44, 0.5, C.bone, 1.42, y - 0.6, 0);
}

/** One project: an Arcane agent and a socket proxy in an open frame, under one
 * strap. */
export function dockerAgentProject(g) {
  const s = 0.8, half = 0.98, lid = 1.95 * s;
  box(g, 2 * half + 0.1, 0.2, 2 * half + 0.1, C.dark, 0, PLATE + 0.08, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.14, lid, 0.14, C.slate, x * (half - 0.07), lid / 2, z * (half - 0.07));
  box(g, 2 * half + 0.16, 0.25, 2 * half + 0.16, C.dark, 0, lid, 0);
  const floor = PLATE + 0.18, agent = group(g, -0.12, 0, 0.32);
  trays(agent, 0.5, floor, floor + 0.04, 1.2, C.tealD);
  box(agent, 1.08, 0.12, 1.08, C.dark, 0, 1.24, 0);
  for (const way of ["-x", "x", "-z", "z"]) pane(side(agent, way, 0.5), 0.5, 0.36, 0, 0.88);
  const proxy = group(g, 0.1, floor + 0.3, -0.55);
  box(proxy, 0.7, 0.64, 0.5, C.dark, 0, 0, 0);
  for (const face of [side(proxy, "x", 0.35), side(proxy, "-z", 0.25)]) {
    const socket = group(face, 0, 0.04, 0);
    socket.rotation.x = Math.PI / 2;
    spun(socket, [[0.2, -0.03], [0.2, 0.06], [0.11, 0.06]], C.bone2, 12);
  }
  // The strap goes round both.
  const y = floor + 0.14;
  for (const x of [-0.68, 0.52]) box(g, 0.05, 0.12, 1.72, C.brass, x, y, 0);
  for (const z of [-0.84, 0.86]) box(g, 1.25, 0.12, 0.05, C.brass, -0.08, y, z);
}
