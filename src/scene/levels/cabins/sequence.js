// The twelve steps, as a function of the pose and of nothing else. What a body
// does with these numbers is in its own file. The clearance sweep reads the
// same functions, so its bounds are the drawn motion's.
import { HOLD, racks, SIDE, STAY_HEAD, STAY_LINK, stayEdge } from "./measures.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v, lo, hi) => {
  const t = clamp((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};
/** How far step k has gone, 0 to 1. */
const part = (step, k) => clamp(step - (k - 1));

// Shares of its step. An arrival is an outline, then paint from the bottom up
// in four bands, then the roll. The outline goes when the last band is in.
const APPEAR = 0.02, BANDS = [0.12, 0.21, 0.30, 0.39], WHOLE = 0.48, ROLL = [0.52, 1];
const ROOTS = [[0.02, 0.24], [0.12, 0.34]];
export const NUMBERS = [0.40, 0.82];
const KEY_ROW = 0.028, KEY_ROWS = 6;
const POWER = 0.06, POWER_GAP = 0.15;
const CLOSED = 0.82, WINDOWS = 11.5;

function arrival(share) {
  const out = HOLD * (1 - smooth(share, ...ROLL));
  return { shown: share > APPEAR, outline: share > APPEAR && share < WHOLE, bands: BANDS.map(at => share >= at), out, home: share >= 1 };
}

/** Everything the container's bodies need for a pose's `container`. */
export function workspace({ step = 12, push, keypad = [], agents, still = false } = {}) {
  if (!(step >= 1 && step <= 12)) throw Error("The container has no step " + step);
  const ten = part(step, 10);
  const numbers = ten >= NUMBERS[0] && ten < NUMBERS[1];
  if (keypad.length && !(step > 9 && step <= 10)) throw Error("A keypad button is lit outside step 10");
  if (keypad.length > 2 || keypad.some(n => !(Number.isInteger(n) && n >= 0 && n < 12))) throw Error("Two keypad buttons at most, counted 0 to 11");
  const lowered = smooth(part(step, 2), 0, 1) * (1 - smooth(part(step, 12), 0, CLOSED));
  const eleven = step - 10;
  const powered = racks.map((_, i) => eleven >= POWER + i * POWER_GAP);
  return {
    step, still, lowered, turn: lowered * Math.PI / 2, down: lowered === 1,
    frame: arrival(part(step, 3)),
    racks: racks.map((_, i) => arrival(part(step, 4 + i))),
    roots: ROOTS.map(range => {
      const to = smooth(ten, ...range);
      return { shown: ten > range[0], out: 1 - to, home: to === 1 };
    }),
    buttons: numbers ? keypad : [],
    dial: ten < NUMBERS[1],
    keyRows: Array.from({ length: KEY_ROWS }, (_, i) => ten >= NUMBERS[1] + i * KEY_ROW),
    sockets: eleven > 0,
    powered,
    agents: [0, 1, 2, 3].map(i => powered[0] && (agents ? !!agents[i] : step >= 11)),
    push: still ? 1 : push ?? null,
    windows: step >= WINDOWS, seam: step >= 11 + CLOSED,
    // Whoever works here stands on the side once the step is over and until
    // anything moves, which is not while a push is still on its way.
    someone: step === 11 && !(push < 1),
  };
}

/** The steps at which something appears, goes or starts to move. The sweep
 * splits its intervals here. */
export const cuts = [
  1, 2, 11 + CLOSED, WINDOWS,
  ...[3, 4, 5, 6, 7, 8, 9].flatMap(k => [APPEAR, ...BANDS, WHOLE, ...ROLL].map(share => k - 1 + share)),
  ...ROOTS.flat().map(share => 9 + share), 9 + NUMBERS[0], 9 + NUMBERS[1],
  ...Array.from({ length: KEY_ROWS }, (_, i) => 9 + NUMBERS[1] + i * KEY_ROW),
  ...racks.map((_, i) => 10 + POWER + i * POWER_GAP), 10, 11, 12,
].sort((a, b) => a - b);

// --- The stays ---------------------------------------------------------------
/** A stay's two links for a turn of the side, as [y, z] of the head, the elbow
 * and the edge. The elbow folds down and back. */
export function stay(turn) {
  const edge = stayEdge(turn), dy = edge[0] - STAY_HEAD[0], dz = edge[1] - STAY_HEAD[1];
  const length = Math.hypot(dy, dz), rise = Math.sqrt(Math.max(0, STAY_LINK ** 2 - length ** 2 / 4));
  const elbow = [(edge[0] + STAY_HEAD[0]) / 2 - rise * dz / length, (edge[1] + STAY_HEAD[1]) / 2 + rise * dy / length];
  return [STAY_HEAD, elbow, edge];
}

// --- Speeds, for the clearance sweep -------------------------------------------
// Metres for one step, at the fastest point. Smoothstep's slope is 1.5 at most.
const turning = Math.PI / 2 * 1.5;
const sideReach = Math.hypot(SIDE.high, 0.35);
const slide = HOLD * 1.5 / (ROLL[1] - ROLL[0]);
const turns = (from, to, speed) => step => step >= from && step < to ? speed : 0;
const both = (a, b) => step => a(step) + b(step);
export const ROOT_LEAD = [0, 0, 0.75];   // a root comes in along its socket's line, from this far off
export const speeds = {
  side: both(turns(1, 2, sideReach * turning), turns(11, 11 + CLOSED, sideReach * turning / CLOSED)),
  // Its fastest point is the end on the side. sequence.test.mjs samples both links.
  stay: both(turns(1, 2, sideReach * turning), turns(11, 11 + CLOSED, sideReach * turning / CLOSED)),
  frame: turns(2 + ROLL[0], 3, slide),
  rack: i => turns(3 + i + ROLL[0], 4 + i, slide),
  root: i => turns(9 + ROOTS[i][0], 9 + ROOTS[i][1], Math.hypot(...ROOT_LEAD) * 1.5 / (ROOTS[i][1] - ROOTS[i][0])),
};
