import * as THREE from "three";
import { colors } from "./tokens.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const C = Object.fromEntries(
  Object.entries({
    bone: "rig-bone",
    bone2: "rig-bone-shade",
    oxide: "rig-oxide",
    oxideD: "rig-oxide-deep",
    mustard: "rig-mustard",
    teal: "rig-teal",
    tealD: "rig-teal-deep",
    slate: "rig-slate",
    dark: "rig-iron",
    brass: "rig-brass",
    wood: "rig-wood",
    leaf: "rig-leaf",
    leaf2: "rig-leaf-light",
    night: "rig-obsidian",
    pale: "surface",
    rope: "primary",
    win: "rig-window",
    sand: "sky-dusk-ground",
  }).map(([k, token]) => [k, colors[token]]),
);
export const WIRE = Object.fromEntries(
  [
    "ingress",
    "credentials",
    "events",
    "model-exchanges",
    "telemetry",
    "skills",
  ].map((key) => [key, colors["wire-" + key]]),
);
const grad = new THREE.DataTexture(
  new Uint8Array([105, 105, 105, 255, 178, 178, 178, 255, 255, 255, 255, 255]),
  3,
  1,
  THREE.RGBAFormat,
);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;

const mats = new Map();
export function M(color) {
  if (!mats.has(color))
    mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: grad }));
  return mats.get(color);
}
const bmats = new Map();
export function Bm(color) {
  if (!bmats.has(color))
    bmats.set(color, new THREE.MeshBasicMaterial({ color, fog: false }));
  return bmats.get(color);
}

export function add(parent, mesh, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function box(parent, w, h, d, color, x, y, z) {
  return add(
    parent,
    new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(color)),
    x,
    y,
    z,
  );
}
export function cyl(parent, rt, rb, h, seg, color, x, y, z) {
  return add(
    parent,
    new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(color)),
    x,
    y,
    z,
  );
}
export function sph(parent, r, color, x, y, z, det = 1) {
  return add(
    parent,
    new THREE.Mesh(new THREE.IcosahedronGeometry(r, det), M(color)),
    x,
    y,
    z,
  );
}
export function glow(parent, w, h, color, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Bm(color));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
  m.userData.emissive = true;
  return m;
}
export function beam(parent, a, b, w, d, color) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, len), M(color));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  const mm = new THREE.Matrix4().lookAt(b, a, V(0, 1, 0));
  m.quaternion.setFromRotationMatrix(mm);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// painted plates -----------------------------------------------------------
export function plate(
  text,
  w,
  h,
  {
    bg = colors["rig-bone"],
    fg = colors["rig-iron"],
    font = "800 100px Syne",
    pad = 0.14,
    border = 0,
  } = {},
) {
  const pxh = 96,
    pxw = Math.min(512, Math.round((pxh * w) / h));
  const cv = document.createElement("canvas");
  cv.width = pxw;
  cv.height = pxh;
  const g = cv.getContext("2d");
  g.fillStyle = bg;
  g.fillRect(0, 0, pxw, pxh);
  if (border) {
    g.strokeStyle = fg;
    g.lineWidth = border;
    g.strokeRect(border, border, pxw - 2 * border, pxh - 2 * border);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textBaseline = "middle";
  g.textAlign = "center";
  const lines = text.split("\n");
  let size = (pxh * (1 - 2 * pad)) / lines.length;
  g.font = font.replace(/\d+px/, size + "px");
  let maxw = Math.max(...lines.map((l) => g.measureText(l).width));
  if (maxw > pxw * (1 - pad)) {
    size *= (pxw * (1 - pad)) / maxw;
    g.font = font.replace(/\d+px/, size + "px");
  }
  lines.forEach((l, i) =>
    g.fillText(
      l,
      pxw / 2,
      pxh / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + size * 0.04,
    ),
  );
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshToonMaterial({
      map: tex,
      gradientMap: grad,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.receiveShadow = true;
  m.userData.plate = true;
  return m;
}
export function put(parent, m, x, y, z, ry = 0, rx = 0) {
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  parent.add(m);
  return m;
}

// figures --------------------------------------------------------------------
export function figure(parent, x, y, z, color = C.dark, head = C.pale, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  parent.add(g);
  cyl(g, 0.22, 0.3, 1.1, 6, color, 0, 0.55, 0);
  sph(g, 0.22, head, 0, 1.3, 0, 1);
  return g;
}

