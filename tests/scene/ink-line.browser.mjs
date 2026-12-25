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
    const p = picture.place(a), q = picture.place(b), along = q.clone().sub(p), length = along.length();
    if (length < 0.05) continue;
    along.divideScalar(length);
    const across = new T.Vector2(-along.y, along.x);
    // The line stands outside a silhouette and over the middle of a crease.
    const middle = left === right ? 0 : left ? -0.75 : 0.75;
    for (let s = 0.5 * Math.min(1, length); s < length; s++) {
      const on = p.clone().addScaledVector(along, s).addScaledVector(across, middle);
      let ink = 0;
      for (let d = -2; d <= 2; d += 0.25) {
        ink += 0.25 * picture.covered(on.x + across.x * d, on.y + across.y * d);
      }
      found.push({ ink, crease: left === right, x: Math.round(on.x), y: Math.round(on.y) });
    }
  }
  return found;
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

const solids = {
  box: (...size) => new T.BoxGeometry(...size),
  disc: (radius, height, sides) => new T.CylinderGeometry(radius, radius, height, sides),
};
