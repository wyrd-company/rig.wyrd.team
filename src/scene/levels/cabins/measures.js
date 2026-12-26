// Sizes of the workspace container, in metres and in its own axes: x runs
// along it with the connection strip at the negative end, y is up from its
// sill and z comes out of the side that lowers. design/briefs/cabin.md has the
// table these follow.

// Where it hangs under the crane's hook. The height clears the PostgreSQL tank
// on leg 03 by the metre docs/features/joints-and-fittings.yml asks for.
export const TURN = 2.6;
export const HANGS = 8.9;         // its sill, above the foot of the crane's tower
export const TOWER = [-13, 22, -5.6];
export const JIB = [13, 27.2, -9.5];   // the jib's tip, from the tower's foot
export const JIB_BACK = [-4.5, 27.2, 3.3];   // the end of its back arm
export const ALONG = 0.86;             // the hook's place along it
/** The container's origin, under the hook. */
export const hookAt = [TOWER[0] + JIB[0] * ALONG, TOWER[1] + HANGS, TOWER[2] + JIB[2] * ALONG];

export const HALF = 6.1;          // half its length
export const DEEP = 1.8;          // half its depth
export const FLOOR = 0.30;        // the floor's top face, level with the lowered side's
export const SILL = 0.32;         // the frame's sill plate, which the racks stand on
export const FACE = 1.40;         // the racks' faces
export const BAY = 1.72;
export const BAY_START = -4.44;
export const bay = i => BAY_START + BAY * (i + 0.5);
export const RACK_WIDE = 1.64;
export const HOLD = 2.95;         // how far out on the lowered side a thing appears

// The side that lowers, about its hinge.
export const SIDE = { x: 0.75, wide: 10.46, high: 3.06, hinge: 0.16, z: 1.84, liner: FLOOR - 0.16 };

export const STRIP = { x: -5.29, front: 1.955 };
export const ROOT_AT = [-0.34, 0.34].map(x => [STRIP.x + x, 2.84]);
export const SOCKET_X = STRIP.x + 0.64;
export const socketY = i => 1.165 - i * 0.205;
export const KEYPAD_Y = 1.9;

export const BAR = { y: 5.15, high: 1.0, z: 0.75, end: 5.35 };

// A stay is two links that fold as the side closes. One end turns on the
// container's head and the other on the side's outer edge.
export const STAY_X = [-4.50, 6.00];
export const STAY_HEAD = [3.22, 1.86];
export const stayEdge = turn => {
  // The lug stands 3 cm outside the skin at the top of the closed side.
  const y = SIDE.high, z = 0.05, c = Math.cos(turn), s = Math.sin(turn);
  return [SIDE.hinge + y * c - z * s, SIDE.z + y * s + z * c];
};
export const STAY_LINK = Math.hypot(...stayEdge(Math.PI / 2).map((v, i) => v - STAY_HEAD[i])) / 2;

// Six racks in the order of the telling, each with its units' places.
export const COLUMN = [-0.40, 0.40], ROW = [1.98, 1.11];
export const UNIT = { wide: 0.76, high: 0.83 };
export const AGENT = { wide: 0.76, high: 0.45, rows: [1.42, 0.92] };
export const racks = ["t3-code", "group-automation", "group-setup", "group-toolchain", "group-projects", "group-repos"];
