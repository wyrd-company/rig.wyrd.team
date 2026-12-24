// The container's cameras. Each looks at a point in the container's own axes,
// from a turn to the connection strip's side and a lift above level, in
// degrees, with a frame as wide as given at that point.
import { hookAt, TURN } from "./measures.js";

const FAR = 50;   // metres away, so that the racks stand almost square to the frame
const rad = Math.PI / 180;

export function containerView([x, y, z], turn, lift, width, focal) {
  const c = Math.cos(TURN), s = Math.sin(TURN), [ox, oy, oz] = hookAt;
  const world = (u, v, w) => [ox + u * c + w * s, oy + v, oz - u * s + w * c];
  const out = Math.cos(lift * rad) * FAR;
  return {
    eye: world(x - Math.sin(turn * rad) * out, y + Math.sin(lift * rad) * FAR, z + Math.cos(turn * rad) * out),
    target: world(x, y, z), fov: 1, width, focal,
  };
}
const desk = (...view) => containerView(...view, [0.5, 0.5]);
const phone = (...view) => containerView(...view, [0.5, 0.42]);

const whole = { desk: desk([0, 1.95, 2], 7, 9, 14.4), phone: phone([0, 1.9, 2], 7, 10, 13.7) };
const first = phone([-2.9, 1.6, 2], 6, 7, 6.9), last = phone([2.9, 1.6, 2], 6, 7, 6.9);
const near = step => ({ desk: whole.desk, phone: step < 7 ? first : last });

/** Where the live camera stands while the agents and the push are seen. */
export const working = desk([-2.25, 1.55, 2], 6, 7, 7.9);
export const containerCameras = [
  whole, whole, whole, ...[4, 5, 6, 7, 8, 9].map(near),
  { desk: desk([-4.4, 1.64, 2], 7, 6, 5.0), phone: phone([-4.85, 1.75, 2], 7, 6, 2.8) },
  { desk: whole.desk, phone: first }, whole,
];
