// A picture of the scene with no browser: which flat face each pixel shows.
import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { wholeBox } from "../../../src/rig/frame-fit.ts";
import { placeCamera } from "../../../src/scene/camera.js";
import { WIDTH } from "../../../src/rig/shots.ts";

/** The two frame sets of docs/technical-designs/frames.yml, `shots`. */
export const SETS = { desk: [WIDTH.desk, 1200], phone: [WIDTH.phone, 1688] };
export const NEAR = 0.5;

/** A camera as the frame renderer places it for a held view. */
export function lens(definitions, pose) {
  const [width, height] = SETS[pose.set];
  const camera = new PerspectiveCamera(32, width / height, NEAR, 2400);
  placeCamera(camera, definitions.views, pose, wholeBox({ width, height }));
  return view(camera, width, height);
}
export function view(camera, width, height) {
  camera.updateMatrixWorld(true);
  return {
    eye: camera.position, width, height,
    clip: new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    // Pixels to a metre, at one metre away.
    scale: camera.projectionMatrix.elements[5] * height / 2,
  };
}

/** Where points fall: x and y in pixels from the top left, and the distance in
 * front of the camera, three numbers to a point. */
export function project(points, matrix, { clip, width, height }) {
  const e = new Matrix4().multiplyMatrices(clip, matrix).elements;
  const out = new Float64Array(points.length * 3);
  for (let i = 0; i < points.length; i++) {
    const { x, y, z } = points[i], k = 3 * i;
    const w = e[3] * x + e[7] * y + e[11] * z + e[15];
    out[k] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) * width / 2;
    out[k + 1] = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * height / 2;
    out[k + 2] = w;
  }
  return out;
}

/** Hand each triangle on, as places in a list of projected points. One that
 * passes the camera is cut there first, and one behind it is left out. */
export function eachTriangle({ points, triangles }, matrix, lens, placed, use) {
  for (const triangle of triangles) {
    const [a, b, c] = triangle.corners;
    const front = (placed[3 * a + 2] > NEAR) + (placed[3 * b + 2] > NEAR) + (placed[3 * c + 2] > NEAR);
    if (front === 3) use(triangle, placed, a, b, c);
    if (front === 0 || front === 3) continue;
    const corners = [];
    for (let i = 0; i < 3; i++) {
      const from = triangle.corners[i], to = triangle.corners[(i + 1) % 3], p = placed[3 * from + 2], q = placed[3 * to + 2];
      if (p > NEAR) corners.push(points[from]);
      if ((p > NEAR) !== (q > NEAR)) corners.push(new Vector3().lerpVectors(points[from], points[to], (NEAR * 1.0001 - p) / (q - p)));
    }
    const cut = project(corners, matrix, lens);
    for (let i = 1; i + 1 < corners.length; i++) use(triangle, cut, 0, i, i + 1);
  }
}

/** An empty picture. `face` is -1 where nothing is drawn, and `near` holds one
 * over the distance. */
export const blank = ({ width, height }) =>
  ({ width, height, face: new Int32Array(width * height).fill(-1), near: new Float64Array(width * height) });

/** Fill a triangle wherever it is nearer than what is there. */
export function fill({ width, height, face, near }, placed, a, b, c, id) {
  const ax = placed[3 * a], ay = placed[3 * a + 1], bx = placed[3 * b], by = placed[3 * b + 1], cx = placed[3 * c], cy = placed[3 * c + 1];
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (!area) return;
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  if (x0 > x1 || y0 > y1) return;
  // One over the distance runs evenly across the screen.
  const ia = 1 / placed[3 * a + 2], ib = 1 / placed[3 * b + 2] - ia, ic = 1 / placed[3 * c + 2] - ia;
  const ub = (cy - ay) / area, vb = (ax - cx) / area, uc = (ay - by) / area, vc = (bx - ax) / area, ua = -ub - uc;
  const du = ub * ib + uc * ic;
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5 - ay, b0 = vb * py, c0 = vc * py, a0 = 1 - b0 - c0;
    // Solve the row for its two ends, so that a long thin triangle costs what it covers.
    let from = x0, to = x1;
    if (ub > 0) from = Math.max(from, Math.ceil(ax - 0.5 - b0 / ub - 1e-9)); else if (ub < 0) to = Math.min(to, Math.floor(ax - 0.5 - b0 / ub + 1e-9)); else if (b0 < 0) continue;
    if (uc > 0) from = Math.max(from, Math.ceil(ax - 0.5 - c0 / uc - 1e-9)); else if (uc < 0) to = Math.min(to, Math.floor(ax - 0.5 - c0 / uc + 1e-9)); else if (c0 < 0) continue;
    if (ua > 0) from = Math.max(from, Math.ceil(ax - 0.5 - a0 / ua - 1e-9)); else if (ua < 0) to = Math.min(to, Math.floor(ax - 0.5 - a0 / ua + 1e-9)); else if (a0 < 0) continue;
    let at = y * width + from, w = ia + du * (from + 0.5 - ax) + b0 * ib + c0 * ic;
    for (let x = from; x <= to; x++, at++, w += du) if (w > near[at]) { near[at] = w; face[at] = id; }
  }
}
