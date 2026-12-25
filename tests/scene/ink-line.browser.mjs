// Bodies drawn by the real renderer, with their ink and without it.
import * as T from "three";
import { appendEdges, makeStrokeGeometry } from "../../src/proof/edges.js";
import { makeRenderer, rgb } from "../../src/proof/render.js";

/** Draw some bodies as one batch each. `focused` false draws them as context. */
function draw(bodies, { eye, target, fov, width, height, focused = true }) {
  const texture = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1);
  texture.needsUpdate = true;
  const objects = [], strokes = [];
  for (const [id, { geometry, at = [0, 0, 0], ink = true, paint = [0.9, 0.85, 0.7] }] of bodies.entries()) {
    const mesh = new T.Mesh(geometry.clone(), null), count = geometry.attributes.position.count;
    const fill = (name, tuple) => mesh.geometry.setAttribute(name, new T.Float32BufferAttribute(Array.from({ length: count }, () => tuple).flat(), tuple.length));
    fill("uv", [-1, -1]);
    fill("paint", paint);
    fill("part", [1, 0, 0, 0]);
    fill("owner", [id]);
    mesh.geometry.computeBoundingSphere();
    mesh.position.set(...at);
    objects.push(mesh);
    if (!ink) continue;
    const lines = { start: [], end: [], left: [], right: [], part: [], runs: [], runCount: 0 };
    appendEdges(geometry, new T.Matrix4(), lines, [1, 0, 2 * id]);
    const stroke = new T.Mesh(makeStrokeGeometry(lines, mesh.geometry.boundingSphere), null);
    stroke.position.set(...at);
    strokes.push(stroke);
  }
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, stencil: true });
  const index = { names: Array(256).fill("").map((_, i) => "body-" + i), contains: (key, id) => key === id };
  const look = makeRenderer(canvas, { objects, strokes, texture, index }, renderer, true, { hairlineContext: true });
  const gl = renderer.getContext(), rest = new T.Scene();
  look.cam.fov = fov;
  look.cam.position.set(...eye);
  look.cam.lookAt(...target);
  look.cam.updateMatrixWorld();
  look.resize(width, height, false);
  look.weights[0] = Number(focused);
  look.focusParts([], []);
  const picture = inked => {
    for (const stroke of strokes) stroke.visible = inked;
    look.draw(0, 0, rest, false);
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  };
  const inked = picture(true), bare = picture(false), ink = 255 * rgb("primary").r;
  const cam = look.cam.clone();
  look.dispose();
  /** How far a pixel has gone from its paint to the ink. */
  const covered = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    const at = 4 * (Math.floor(y) * width + Math.floor(x));
    return (bare[at] - inked[at]) / Math.max(1, bare[at] - ink);
  };
  const place = p => {
    const { x, y } = p.clone().project(cam);
    return new T.Vector2((x + 1) * width / 2, (y + 1) * height / 2);
  };
  return { covered, place, eye: cam.position };
}

/** Walk each edge a visitor can see on one convex body, a pixel at a time, and
 * list the ink found across the line at each. */
export function walk(shape, view, others = []) {
  const geometry = solids[shape.kind](...shape.size);
  const picture = draw([{ geometry }, ...others.map(({ kind, size, ...rest }) => ({ geometry: solids[kind](...size), ink: false, ...rest }))], view);
  const lines = { start: [], end: [], left: [], right: [], part: [], runs: [], runCount: 0 };
  appendEdges(geometry, new T.Matrix4(), lines, [1, 0, 0]);
  const at = (name, i) => new T.Vector3().fromArray(lines[name], 3 * i), found = [], long = Array(lines.runCount).fill(0);
  lines.runs.forEach((run, i) => { if (run >= 0) long[run] += picture.place(at("start", i)).distanceTo(picture.place(at("end", i))); });
  for (let i = 0; i < lines.runs.length; i++) {
    const a = at("start", i), b = at("end", i), toEye = picture.eye.clone().sub(a);
    const left = at("left", i).dot(toEye) > 0, right = at("right", i).dot(toEye) > 0;
    // A silhouette, or a hard edge between two faces in sight.
    if (left === right && !(left && long[lines.runs[i]] >= 12)) continue;
    // The line stands outside a silhouette and over the middle of a crease.
    const middle = left === right ? 0 : left ? -0.75 : 0.75;
    for (const at of samples(picture, a, b, middle)) found.push({ ...at, crease: left === right });
  }
  return found;
}

/** The ink across a line at each pixel along it. */
function* samples(picture, a, b, middle) {
  const p = picture.place(a), q = picture.place(b), along = q.clone().sub(p), length = along.length();
  if (length < 0.05) return;
  along.divideScalar(length);
  const across = new T.Vector2(-along.y, along.x);
  for (let s = 0.5 * Math.min(1, length); s < length; s++) {
    const on = p.clone().addScaledVector(along, s).addScaledVector(across, middle);
    let ink = 0;
    for (let d = -2; d <= 2; d += 0.25) ink += 0.25 * picture.covered(on.x + across.x * d, on.y + across.y * d);
    yield { ink, x: Math.round(on.x), y: Math.round(on.y) };
  }
}

/** The line where the container's floor meets its back wall, with the floor let
 * into the wall by some depth, framed as Toha's view on the desk frames it from
 * 50 m. Another distance keeps the frame and changes the lens. */
export function meeting(depth, away = 50) {
  const turn = 7 * Math.PI / 180, target = [0.72, 1.7, -1.6], width = 1920, height = 480;
  const eye = [Math.cos(turn) * Math.sin(turn), Math.sin(turn), Math.cos(turn) ** 2].map((v, i) => target[i] + away * v);
  const fov = 2 * Math.atan(12.6 * height / width / 2 / away) * 180 / Math.PI;
  const back = -1.68 - depth, floor = { geometry: solids.box(10.46, 0.14, 3.34), at: [0.77, 0.23, back + 1.67] };
  const wall = { geometry: solids.box(11.9, 3.06, 0.04), at: [0, 1.7, -1.7], ink: false, paint: [0.6, 0.7, 0.8] };
  const picture = draw([floor, wall], { eye, target, fov, width, height, focused: false });
  return [...samples(picture, new T.Vector3(-4.23, 0.3, back), new T.Vector3(5.77, 0.3, back), 0.375)];
}

/** The most ink anywhere inside a cover that stands in front of a body. */
export function through(body, cover, view) {
  const solid = ({ size, at, ink }) => ({ geometry: solids.box(...size), at, ink });
  const picture = draw([solid(body), solid(cover)], view);
  // Its front, less the four pixels along each side that its own outline takes.
  const [w, h, d] = cover.size, [x, y, z] = cover.at;
  const [low, high] = [-1, 1].map(side => picture.place(new T.Vector3(x + side * w / 2, y + side * h / 2, z + d / 2)));
  let most = 0, pixels = 0, where;
  for (let v = Math.ceil(low.y + 4); v < high.y - 4; v++) for (let u = Math.ceil(low.x + 4); u < high.x - 4; u++) {
    const ink = picture.covered(u, v);
    if (ink > most) [most, where] = [ink, `${u}, ${v}`];
    pixels++;
  }
  return { most, pixels, where };
}

/** The two front uprights of a shin behind a plate: the longest run
 * of each that shows on the plate that covers them, in pixels. The plate has no ink of its own, which
 * from far off would be next to theirs. */
export function uprights(deep, view) {
  const [w, h, d] = [1.2, 8, 1.2], plate = { size: [2.9, 10, 0.05], at: [0, 0, d / 2 + deep - 0.025] };
  const picture = draw([{ geometry: solids.box(w, h, d) }, { geometry: solids.box(...plate.size), at: plate.at, ink: false }], view);
  return [-1, 1].map(side => {
    const [a, b] = [-1, 1].map(end => picture.place(new T.Vector3(side * w / 2, end * h / 2, d / 2)));
    let run = 0, longest = 0, rows = 0;
    for (let y = Math.ceil(Math.max(0, a.y)); y < Math.min(b.y, view.height); y++, rows++) {
      const x = a.x + (b.x - a.x) * (y + 0.5 - a.y) / (b.y - a.y);
      let ink = 0;
      for (let u = -3; u <= 3; u++) ink = Math.max(ink, picture.covered(x + u, y));
      run = ink > 0.15 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    return { longest, rows };
  });
}

/** The edge of the disc under the brass ring in the container's Automation rack:
 * the ink along its left side, as step 11 on the desk draws it. */
export function wheel() {
  const x = -0.12, y = 0.08, r = 0.215, front = 0.035, size = 240;
  const picture = draw([
    { geometry: new T.BoxGeometry(0.72, 0.69, 0.05), at: [0, 0, -0.025], ink: false, paint: [0.3, 0.35, 0.44] },
    { geometry: new T.CylinderGeometry(r, r, 0.05, 40).rotateX(Math.PI / 2), at: [x, y, 0.01], paint: [0.17, 0.16, 0.24] },
    { geometry: new T.TorusGeometry(0.205, 0.018, 10, 40), at: [x, y, 0.034], ink: false, paint: [0.81, 0.6, 0.24] },
  ], { eye: [-3.758, 8.662, 49.616], target: [x, y, 0], fov: 2.0625, width: size, height: size });
  const at = i => new T.Vector3(x + r * Math.cos(i * Math.PI / 20), y + r * Math.sin(i * Math.PI / 20), front);
  return Array.from({ length: 12 }, (_, i) => [...samples(picture, at(i + 14), at(i + 15), 0)]).flat();
}

const solids = {
  box: (...size) => new T.BoxGeometry(...size),
  disc: (radius, height, sides) => new T.CylinderGeometry(radius, radius, height, sides),
};
