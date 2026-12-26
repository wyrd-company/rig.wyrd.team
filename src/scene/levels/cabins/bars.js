// Square bars and blocks in few faces, for frames, lattices and rope. Each is a
// list of flat faces, four corners to a face, so that many can be one mesh. What
// is inside something else is left out.
import { V, add } from "./cast.js";
import { skin } from "./loft.js";

/** Flat faces from corners taken four at a time. */
export const quads = list => {
  const corners = list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]);
  return skin(corners, corners.map((_, i) => i));
};
export const mesh = (parent, faces, paint) => add(parent, quads(faces), paint);

/** A bar through its points, `wide` across and `high`, mitred where it bends.
 * `up` is the way its height goes at the start. An end is open unless it is named. */
export function bar(points, wide, high = wide, { up = V(0, 1, 0), start = false, end = false } = {}) {
  const runs = points.slice(1).map((p, i) => p.clone().sub(points[i]).normalize());
  const side = up.clone().cross(runs[0]).normalize(), top = runs[0].clone().cross(side);
  const rings = [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) =>
    points[0].clone().addScaledVector(side, x * wide / 2).addScaledVector(top, y * high / 2))];
  for (const [i, run] of runs.entries()) {
    const at = points[i + 1], across = run.clone().add(runs[i + 1] ?? run);
    rings.push(rings[i].map(p => p.clone().addScaledVector(run, at.clone().sub(p).dot(across) / run.dot(across))));
  }
  const faces = runs.flatMap((_, i) => [0, 1, 2, 3].map(j => {
    const k = (j + 1) % 4;
    return [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
  }));
  if (start) faces.push([...rings[0]].reverse());
  if (end) faces.push(rings.at(-1));
  return faces;
}

const SIDES = {
  "-x": [0, 4, 6, 2], "+x": [1, 3, 7, 5], "-y": [0, 1, 5, 4], "+y": [2, 6, 7, 3], "-z": [0, 2, 3, 1], "+z": [4, 5, 7, 6],
};
/** A block between two values on each axis, without the sides named in `hidden`. */
export function block(x, y, z, hidden = "") {
  const corners = Array.from({ length: 8 }, (_, i) => V(x[i & 1], y[i >> 1 & 1], z[i >> 2]));
  return Object.entries(SIDES).filter(([side]) => !hidden.includes(side)).map(([, corner]) => corner.map(i => corners[i]));
}
/** The two values `size` apart about a middle. */
export const about = (middle, size) => [middle - size / 2, middle + size / 2];
