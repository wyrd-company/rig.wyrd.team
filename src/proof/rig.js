// The Rig — procedural model. All geometry is built here.
import * as THREE from "three";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

import { otherRacks, tag, cabinet } from "./catalog.js";
import { colors } from "./tokens.js";
import { buildHead, buildMast, buildRack, finishRig } from "./finish.js";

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

function add(parent, mesh, x = 0, y = 0, z = 0) {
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
function put(parent, m, x, y, z, ry = 0, rx = 0) {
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

// ---------------------------------------------------------------------------
export function buildRig(scene) {
  const R = { anchors: {}, anchorBodies: {}, parts: {}, legs: [], dyn: [] };
  const world = new THREE.Group();
  scene.add(world);
  const body = new THREE.Group();
  world.add(body);
  R.world = world;
  R.body = body;
  const anchor = (name, obj, x, y, z) => {
    R.anchorBodies[name] = obj;
    R.anchors[name] = () => obj.localToWorld(V(x, y, z));
  };
  const part = (name, obj) => {
    R.parts[name] = obj;
    obj.userData.part = name;
    return obj;
  };

  // ---------- chassis
  const outline = [
    [17, 0],
    [12, 6.2],
    [-8, 8],
    [-14.5, 5],
    [-14.5, -5],
    [-8, -8],
    [12, -6.2],
  ];
  const shape = new THREE.Shape(
    outline.map(([x, z]) => new THREE.Vector2(x, z)),
  );
  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 2,
    bevelEnabled: false,
  });
  deckGeo.rotateX(Math.PI / 2); // extrude along -y; shape z -> world z
  const deck = add(body, new THREE.Mesh(deckGeo, M(C.bone)), 0, 22, 0);
  part("chassis", deck);
  // rub rail
  const shape2 = new THREE.Shape(
    outline.map(([x, z]) => new THREE.Vector2(x * 1.035, z * 1.06)),
  );
  const railGeo = new THREE.ExtrudeGeometry(shape2, {
    depth: 0.7,
    bevelEnabled: false,
  });
  railGeo.rotateX(Math.PI / 2);
  add(body, new THREE.Mesh(railGeo, M(C.oxide)), 0, 21.3, 0);
  // deck railing
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      b = outline[(i + 1) % outline.length];
    const A = V(a[0], 22, a[1]),
      Bv = V(b[0], 22, b[1]);
    const n = Math.max(2, Math.round(A.distanceTo(Bv) / 2.2));
    for (let k = 0; k <= n; k++) {
      const p = A.clone().lerp(Bv, k / n);
      box(body, 0.12, 1.1, 0.12, C.dark, p.x, 22.55, p.z);
    }
    beam(body, A.clone().setY(23.1), Bv.clone().setY(23.1), 0.1, 0.1, C.dark);
    beam(body, A.clone().setY(22.6), Bv.clone().setY(22.6), 0.07, 0.07, C.dark);
  }
  // keel
  const keel = box(body, 15, 4.6, 8.4, C.tealD, 0.5, 17.7, 0);
  part("keel", keel);
  for (let x = -6; x <= 7; x += 2.2)
    box(body, 0.35, 5, 8.8, C.teal, x, 17.7, 0);
  box(body, 11, 1.6, 6.4, C.dark, 0.5, 14.8, 0);
  put(
    body,
    plate("WYRD", 9, 2.6, {
      bg: colors["rig-teal-deep"],
      fg: colors["rig-bone"],
      font: "800 100px Syne",
    }),
    0.3,
    17.7,
    4.6,
  );
  put(
    body,
    plate("WYRD", 9, 2.6, {
      bg: colors["rig-teal-deep"],
      fg: colors["rig-bone"],
      font: "800 100px Syne",
    }),
    0.3,
    17.7,
    -4.6,
    Math.PI,
  );
  // pipes under deck
  for (const z of [-5.6, 5.6]) {
    const p = cyl(body, 0.35, 0.35, 20, 8, C.slate, -1, 19.3, z);
    p.rotation.z = Math.PI / 2;
  }

  // ---------- vault (OpenBao)
  const vault = new THREE.Group();
  vault.position.set(1, 10.6, 0);
  body.add(vault);
  part("vault", vault);
  add(vault, new THREE.Mesh(new THREE.SphereGeometry(3.3, 72, 48), M(C.brass)));
  const band = cyl(vault, 3.42, 3.42, 0.7, 72, C.dark, 0, 0, 0);
  cyl(vault, 1.2, 1.2, 0.5, 48, C.dark, 0, 0, 3.15).rotation.x = Math.PI / 2;
  cyl(vault, 0.8, 0.8, 0.5, 8, C.mustard, 0, 0, 3.3).rotation.x = Math.PI / 2;
  for (const [x, z] of [
    [2.4, 2.4],
    [-2.4, 2.4],
    [2.4, -2.4],
    [-2.4, -2.4],
  ])
    beam(
      body,
      V(1 + x, 12.5, z),
      V(1 + x * 1.3, 15.4, z * 1.2),
      0.3,
      0.3,
      C.dark,
    );
  cyl(vault, 0.5, 0.5, 2.2, 8, C.dark, 0, 3.6, 0);
  anchor("vault", vault, 0, 3.3, 0);
  anchor("vaultFace", vault, 0, 0, 3.6);

  // ---------- NATS trunk (ring conduit)
  const ringPts = outline.map(([x, z]) => V(x * 1.07, 19.9, z * 1.13));
  const ringCurve = new THREE.CatmullRomCurve3(
    ringPts,
    true,
    "catmullrom",
    0.15,
  );
  const trunk = add(
    body,
    new THREE.Mesh(
      new THREE.TubeGeometry(ringCurve, 160, 0.5, 8, true),
      M(C.slate),
    ),
  );
  part("natsTrunk", trunk);
  R.ringCurve = ringCurve;
  for (let i = 0; i < 28; i++) {
    const t = i / 28,
      p = ringCurve.getPointAt(t),
      tg = ringCurve.getTangentAt(t);
    const c = cyl(
      body,
      0.62,
      0.62,
      0.35,
      8,
      i % 4 === 0 ? C.oxide : C.dark,
      p.x,
      p.y,
      p.z,
    );
    c.quaternion.setFromUnitVectors(V(0, 1, 0), tg);
  }

  // ---------- legs
  const L1 = 14.5,
    L2 = 27;
  const legDefs = [
    { id: "infra", n: "01", name: "CORE", th: 42, col: C.oxide, fr: 34.5 },
    {
      id: "worker",
      n: "02",
      name: "SHARED",
      th: -42,
      col: C.mustard,
      fr: 34.5,
    },
    {
      id: "postgres",
      n: "03",
      name: "DATA",
      th: -112,
      col: C.teal,
      fr: 33.5,
    },
    {
      id: "menagerie",
      n: "04",
      name: "PROVISION",
      th: 180,
      col: C.oxide,
      fr: 35,
    },
    {
      id: "workstation",
      n: "05",
      name: "WORKSTATION",
      th: 112,
      col: C.bone2,
      fr: 32.5,
      thin: true,
    },
  ];
  legDefs.forEach((d, i) => {
    const th = (d.th * Math.PI) / 180,
      cx = Math.cos(th),
      sz = Math.sin(th);
    const s = d.thin ? 0.78 : 1;
    const leg = {
      def: d,
      hipLocal: V(cx * 15.6, 20.5, sz * 9.4),
      footHome: V(cx * d.fr, 0, sz * d.fr),
      phase: [0, 0.4, 0.72, 0.2, 0.6][i],
      L1,
      L2,
    };
    // hip housing on body
    const hip = cyl(
      body,
      2.1 * s,
      2.1 * s,
      2.8 * s,
      64,
      C.dark,
      leg.hipLocal.x,
      leg.hipLocal.y,
      leg.hipLocal.z,
    );
    hip.rotation.order = "YXZ";
    hip.rotation.set(Math.PI / 2, -th, 0);
    {
      const b = box(
        body,
        4.6 * s,
        2.0,
        2.6 * s,
        d.col === C.bone2 ? C.slate : C.tealD,
        cx * 12.6,
        20.5,
        sz * 7.6,
      );
      b.rotation.y = -th;
    }
    // thigh group (world space)
    const thigh = new THREE.Group();
    world.add(thigh);
    leg.thigh = thigh;
    box(thigh, 2.3 * s, 2.7 * s, L1, C.bone, 0, 0, L1 / 2);
    box(thigh, 2.4 * s, 0.9 * s, L1 * 0.62, d.col, 0, -0.4 * s, L1 * 0.5);
    cyl(
      thigh,
      0.38 * s,
      0.38 * s,
      L1 * 0.8,
      8,
      C.slate,
      0,
      -1.9 * s,
      L1 * 0.5,
    ).rotation.x = Math.PI / 2;
    cyl(
      thigh,
      0.24 * s,
      0.24 * s,
      L1 * 0.5,
      8,
      C.pale,
      0,
      -1.9 * s,
      L1 * 0.72,
    ).rotation.x = Math.PI / 2;
    // rack on top of thigh for pods
    leg.rack = new THREE.Group();
    thigh.add(leg.rack);
    // knee
    const knee = cyl(thigh, 2.5 * s, 2.5 * s, 3.3 * s, 64, C.dark, 0, 0, L1);
    knee.rotation.z = Math.PI / 2;
    cyl(thigh, 1.5 * s, 1.5 * s, 3.6 * s, 64, d.col, 0, 0, L1).rotation.z =
      Math.PI / 2;
    // shin group
    const shin = new THREE.Group();
    world.add(shin);
    leg.shin = shin;
    const sg = new THREE.CylinderGeometry(0.75 * s, 1.55 * s, L2, 4);
    sg.rotateX(Math.PI / 2);
    sg.rotateZ(Math.PI / 4);
    add(shin, new THREE.Mesh(sg, M(C.slate)), 0, 0, L2 / 2).rotation.y =
      Math.PI; // wide end at knee
    const ag = new THREE.BoxGeometry(2.9 * s, 0.5, 10);
    add(shin, new THREE.Mesh(ag, M(C.bone)), 0, 1.25 * s, 7.5);
    add(
      shin,
      new THREE.Mesh(new THREE.BoxGeometry(2.9 * s, 0.5, 2.2), M(d.col)),
      0,
      1.25 * s,
      14.2,
    );
    put(
      shin,
      plate(d.n, 2.4 * s, 3.2 * s, {
        bg: colors["rig-bone"],
        fg: colors["rig-iron"],
      }),
      0,
      1.52 * s,
      5.4,
      0,
      -Math.PI / 2,
    ).rotation.z = Math.PI / 2;
    put(
      shin,
      plate(d.name, 5.2, 1.0, {
        bg: colors["rig-bone"],
        fg: colors["rig-iron"],
        font: '700 100px "Martian Mono"',
      }),
      0,
      1.52 * s,
      9.8,
      0,
      -Math.PI / 2,
    ).rotation.z = Math.PI / 2;
    cyl(
      shin,
      0.2,
      0.2,
      L2 * 0.5,
      6,
      C.dark,
      0.9 * s,
      -0.6,
      L2 * 0.4,
    ).rotation.x = Math.PI / 2;
    // foot (world, stays flat)
    const foot = new THREE.Group();
    world.add(foot);
    leg.foot = foot;
    sph(foot, 1.25 * s, C.dark, 0, 1.5, 0, 1);
    cyl(foot, 3.0 * s, 3.9 * s, 1.0, 7, C.bone2, 0, 0.5, 0);
    cyl(foot, 2.2 * s, 2.6 * s, 0.6, 7, d.col, 0, 1.2, 0);
    for (let k = 0; k < 3; k++) {
      const a = th + (k - 1) * 0.9;
      box(
        foot,
        2.2,
        0.7,
        1.3,
        C.dark,
        Math.cos(a) * 3.6 * s,
        0.35,
        Math.sin(a) * 3.6 * s,
      ).rotation.y = -a;
    }
    R.legs.push(leg);
    R.parts["leg:" + d.id] = thigh;
    R.parts["shin:" + d.id] = shin;
    R.parts["foot:" + d.id] = foot;
    anchor("hip:" + d.id, body, leg.hipLocal.x, leg.hipLocal.y, leg.hipLocal.z);
    anchor("knee:" + d.id, thigh, 0, 1.8, L1);
    anchor("foot:" + d.id, foot, 0, 1.2, 0);
    anchor("shin:" + d.id, shin, 0, 1.6, 9);
  });

  // pods on leg racks ----------------------------------------------------------
  // returns pod group; placed along thigh: u in 0..1 along, side -1/1
  function pod(leg, key, u, side, kind = "box", col = C.bone, scale = 1) {
    const g = new THREE.Group();
    leg.rack.add(g);
    g.userData.u = u;
    g.userData.side = side;
    const s = scale;
    if (kind === "box") {
      box(g, 2.3 * s, 1.9 * s, 2.3 * s, col, 0, 0.95 * s, 0);
      box(g, 2.5 * s, 0.25, 2.5 * s, C.dark, 0, 1.95 * s, 0);
      glow(g, 0.9 * s, 0.45 * s, C.win, 0, 1.1 * s, 1.16 * s);
      glow(g, 0.9 * s, 0.45 * s, C.win, 0, 1.1 * s, -1.16 * s, Math.PI);
      glow(g, 0.9 * s, 0.45 * s, C.win, 1.16 * s, 1.1 * s, 0, Math.PI / 2);
      glow(g, 0.9 * s, 0.45 * s, C.win, -1.16 * s, 1.1 * s, 0, -Math.PI / 2);
    } else if (kind === "tank") {
      for (let k = 0; k < 3; k++) {
        cyl(
          g,
          1.35 * s,
          1.35 * s,
          0.85 * s,
          56,
          k % 2 ? C.bone : col,
          0,
          (0.45 + k * 0.95) * s,
          0,
        );
      }
      cyl(g, 0.4 * s, 0.4 * s, 0.5, 8, C.dark, 0, 3.1 * s, 0);
    } else if (kind === "drum") {
      const d = cyl(g, 1.2 * s, 1.2 * s, 3.2 * s, 56, col, 0, 1.3 * s, 0);
      d.rotation.x = Math.PI / 2;
      for (const z of [-1, 0, 1])
        cyl(
          g,
          1.3 * s,
          1.3 * s,
          0.3,
          56,
          C.dark,
          0,
          1.3 * s,
          z * 1.1 * s,
        ).rotation.x = Math.PI / 2;
    } else if (kind === "dish") {
      box(g, 1.9 * s, 1.3 * s, 1.9 * s, col, 0, 0.65 * s, 0);
      cyl(g, 0.12, 0.12, 1.6, 6, C.dark, 0, 2.0 * s, 0);
      const dish = cyl(
        g,
        1.2 * s,
        0.25 * s,
        0.5 * s,
        12,
        C.pale,
        0,
        2.9 * s,
        0,
      );
      dish.rotation.z = -0.9 * side;
      glow(g, 0.8 * s, 0.35 * s, C.win, 0, 0.7 * s, 0.96 * s);
    } else if (kind === "gate") {
      box(g, 0.5, 2.6 * s, 0.5, col, -1.0 * s, 1.3 * s, 0);
      box(g, 0.5, 2.6 * s, 0.5, col, 1.0 * s, 1.3 * s, 0);
      box(g, 2.9 * s, 0.6, 0.7, col, 0, 2.8 * s, 0);
      glow(g, 1.4 * s, 1.9 * s, C.win, 0, 1.2 * s, 0.05);
      glow(g, 1.4 * s, 1.9 * s, C.win, 0, 1.2 * s, -0.05, Math.PI);
    } else if (kind === "screen") {
      box(g, 2.2 * s, 1.5 * s, 1.6 * s, col, 0, 0.75 * s, 0);
      const sc = box(g, 2.0 * s, 1.5 * s, 0.2, C.dark, 0, 2.3 * s, 0);
      glow(g, 1.7 * s, 1.2 * s, C.win, 0, 2.3 * s, 0.12);
      glow(g, 1.7 * s, 1.2 * s, C.win, 0, 2.3 * s, -0.12, Math.PI);
    } else if (kind === "lamp") {
      box(g, 1.8 * s, 1.2 * s, 1.8 * s, col, 0, 0.6 * s, 0);
      cyl(g, 0.15, 0.15, 1.2, 6, C.dark, 0, 1.8 * s, 0);
      const l = cyl(g, 0.9 * s, 0.5 * s, 1.2 * s, 10, C.dark, 0, 2.6 * s, 0.3);
      l.rotation.x = Math.PI / 2;
      const gl = new THREE.Mesh(
        new THREE.CircleGeometry(0.8 * s, 12),
        Bm(C.win),
      );
      gl.position.set(0, 2.6 * s, 0.95);
      g.add(gl);
    }
    R.parts[key] = g;
    g.userData.part = key;
    anchor(key, g, 0, 2.2 * s, 0);
    // Cables and leaders end at the anchor above, which for most pods is in
    // the air over the housing, and for a gate is in its opening. Cover is
    // read at a second point inside the pod's own body, where the part index
    // finds the pod from any side.
    const inside = {
      box: [0.95, 0],
      tank: [1.4, 0],
      drum: [1.3, 0],
      dish: [2.9, 0],
      gate: [1.2, 0],
      screen: [2.3, 0],
      lamp: [2.6, 0.3],
    }[kind];
    anchor("body:" + key, g, 0, inside[0] * s, inside[1]);
    return g;
  }
  const leg = (id) => R.legs.find((l) => l.def.id === id);
  // 01 infra
  pod(leg("infra"), "swarm", 0.2, -1, "box", C.slate);
  pod(leg("infra"), "edge", 0.76, 1, "gate", C.oxide);
  pod(leg("infra"), "pocketid", 0.47, 1, "box", C.mustard, 0.85);
  pod(leg("infra"), "wyrwoodCtl", 0.47, -1, "box", C.leaf, 0.9);
  pod(leg("infra"), "runner", 0.74, -1, "box", C.bone2, 0.85);
  pod(leg("infra"), "xolotlSvc", 0.2, 1, "box", C.night, 0.9);
  // 02 worker
  pod(leg("worker"), "nats", 0.18, -1, "drum", C.oxide);
  pod(leg("worker"), "trowelHome", 0.18, 1, "dish", C.bone);
  pod(leg("worker"), "clickhouse", 0.46, -1, "tank", C.mustard, 1.1);
  pod(leg("worker"), "otel", 0.46, 1, "box", C.teal, 0.85);
  pod(leg("worker"), "deckSvc", 0.72, 1, "dish", C.slate, 0.9);
  pod(leg("worker"), "seekSvc", 0.72, -1, "lamp", C.bone2, 0.9);
  pod(leg("worker"), "grafana", 0.93, 1, "screen", C.dark, 0.8);
  pod(leg("worker"), "arcaneWorker", 0.93, -1, "box", C.tealD, 0.72);
  // 03 postgres
  pod(leg("postgres"), "postgres", 0.35, 0, "tank", C.teal, 1.5);
  // 04 menagerie
  pod(leg("menagerie"), "menagerieSvc", 0.3, 0, "box", C.oxide, 1.25);
  pod(leg("menagerie"), "arcaneA", 0.72, 0, "box", C.bone2, 0.75);
  // 05 workstation
  pod(leg("workstation"), "wsWyrwood", 0.22, 0, "box", C.leaf, 0.8);
  pod(leg("workstation"), "wsMenagerie", 0.5, 0, "box", C.oxide, 0.8);
  pod(leg("workstation"), "wsDocker", 0.78, 0, "box", C.slate, 0.8);

  // ---------- Xolotl figurehead
  const xo = new THREE.Group();
  xo.position.set(16.2, 22, 0);
  body.add(xo);
  part("xolotl", xo);
  const head = buildHead(xo);
  anchor("xolotlTag", head, 4.55, -0.08, 0);
  anchor("xolotl", head, 4.8, -1.0, 0);
  anchor("xolotlBack", xo, -1.2, 0.8, 0);
  anchor("xolotlTop", head, 0, 1.6, 0);

  // ---------- workspace rack (cabins)
  const rack = new THREE.Group();
  body.add(rack);
  part("rack", rack);
  const rowsX = [-9, 1],
    colsZ = [-4.4, 0, 4.4],
    floorsY = [22.5, 26.4, 30.3];
  const CW = 7,
    CH = 3.3,
    CD = 3.6;
  // scaffold posts
  for (const x of [-12.7, -5.3, -2.7, 4.7])
    for (const z of [-6.4, -2.2, 2.2, 6.4])
      box(rack, 0.3, 12.6, 0.3, C.dark, x, 28.3, z);
  for (const y of [26.15, 30.05, 33.95])
    for (const z of [-6.4, 6.4]) {
      box(rack, 17.8, 0.22, 0.22, C.dark, -4, y, z);
    }
  for (const y of [26.15, 30.05, 33.95])
    for (const x of [-12.7, 4.7]) {
      box(rack, 0.22, 0.22, 12.8, C.dark, x, y, 0);
    }
  const cabCols = [
    C.oxide,
    C.teal,
    C.mustard,
    C.bone,
    C.slate,
    C.bone2,
    C.oxideD,
    C.tealD,
  ];
  const layout = [
    // [row, col, floor, color idx, name]
    [1, 2, 0, 0, "KAIZEN"],
    [1, 1, 0, 3, ""],
    [1, 0, 0, 1, ""],
    [0, 2, 0, 4, ""],
    [0, 0, 0, 2, ""],
    [1, 2, 1, 2, ""],
    [1, 0, 1, 5, ""],
    [0, 2, 1, 1, ""],
    [0, 1, 1, 0, ""],
    [0, 0, 1, 3, ""],
    [1, 1, 2, 4, ""],
    [1, 0, 2, 0, ""],
    [0, 2, 2, 3, ""],
  ];
  R.cabins = [];
  function cabin(parent, col, name, withFig = true) {
    const g = new THREE.Group();
    parent.add(g);
    // Press the ribs into one continuous skin. Separate bars intersecting a
    // box produce false silhouettes even where the folds subtend a fraction
    // of a pixel. The wide, shallow shoulders read by light at arrival.
    const skin = new THREE.Shape();
    for (const sign of [-1, 1]) {
      const start = (-sign * CW) / 2;
      if (sign < 0) skin.moveTo(start, (sign * CD) / 2);
      else skin.lineTo(start, (sign * CD) / 2);
      for (let i = 0; i < 8; i++) {
        const x = start + (sign * (i + 0.5) * CW) / 8;
        for (const [offset, relief] of [
          [-0.15, 0],
          [-0.055, 0.065],
          [0.055, 0.065],
          [0.15, 0],
        ])
          skin.lineTo(x + sign * offset, sign * (CD / 2 + relief));
      }
      skin.lineTo(-start, (sign * CD) / 2);
    }
    skin.closePath();
    const shell = new THREE.ExtrudeGeometry(skin, {
      depth: CH,
      bevelEnabled: false,
    });
    shell.rotateX(-Math.PI / 2);
    add(g, new THREE.Mesh(shell, M(col)));
    box(g, CW + 0.2, 0.22, CD + 0.2, C.dark, 0, CH + 0.05, 0);
    box(g, CW + 0.2, 0.22, CD + 0.2, C.dark, 0, 0.05, 0);
    // door end (+x)
    box(g, 0.15, CH - 0.6, CD - 0.6, C.dark, CW / 2 + 0.03, CH / 2, 0);
    glow(g, 1.0, 1.9, C.win, CW / 2 + 0.12, 1.25, -0.6, Math.PI / 2);
    glow(g, 1.1, 0.8, C.win, CW / 2 + 0.12, 2.1, 0.9, Math.PI / 2);
    // side windows
    for (const z of [-1, 1])
      for (const x of [-2, 0.2, 2.2])
        glow(
          g,
          1.1,
          0.7,
          C.win,
          x,
          2.2,
          z * (CD / 2 + 0.1),
          z > 0 ? 0 : Math.PI,
        );
    // little balcony
    box(g, 1.2, 0.12, CD - 0.4, C.dark, CW / 2 + 0.7, 0.1, 0);
    box(g, 0.08, 0.9, 0.08, C.dark, CW / 2 + 1.25, 0.55, CD / 2 - 0.3);
    box(g, 0.08, 0.9, 0.08, C.dark, CW / 2 + 1.25, 0.55, -CD / 2 + 0.3);
    box(g, 0.08, 0.08, CD - 0.5, C.dark, CW / 2 + 1.25, 1.0, 0);
    if (name) {
      put(
        g,
        plate(name, 4.2, 1.0, {
          bg: colors["rig-bone"],
          fg: colors["rig-iron"],
          font: '700 100px "Martian Mono"',
        }),
        0.2,
        0.95,
        CD / 2 + 0.11,
      );
      put(
        g,
        plate(name, 4.2, 1.0, {
          bg: colors["rig-bone"],
          fg: colors["rig-iron"],
          font: '700 100px "Martian Mono"',
        }),
        0.2,
        0.95,
        -CD / 2 - 0.11,
        Math.PI,
      );
    }
    // roof kit: trowel dish + vent
    cyl(g, 0.1, 0.1, 1.0, 6, C.dark, -2.6, CH + 0.6, 1.0);
    cyl(g, 0.55, 0.12, 0.3, 10, C.pale, -2.6, CH + 1.15, 1.0).rotation.z = 0.6;
    box(g, 0.9, 0.4, 0.9, C.slate, 1.8, CH + 0.3, -0.8);
    return g;
  }
  layout.forEach(([r, c, f, ci, name], i) => {
    const g = cabin(rack, cabCols[ci], name);
    g.position.set(
      rowsX[r] + (r ? 0.5 : -0.3) * (((i * 7) % 3) - 1) * 0.6,
      floorsY[f],
      colsZ[c],
    );
    if (r === 0) g.rotation.y = Math.PI; // doors face out both ends
    const cab = { g, name, i };
    R.cabins.push(cab);
    anchor("cab" + i + ":door", g, CW / 2 + 0.7, 1.3, 0);
    anchor("cab" + i + ":roof", g, 0, CH + 0.2, 0);
    anchor("cab" + i + ":trowel", g, -2.6, CH + 1.2, 1.0);
    anchor("cab" + i + ":under", g, -1, 0, 0);
    anchor("cab" + i + ":side", g, 0, 1.6, CD / 2);
  });
  part("kaizen", R.cabins[0].g);
  figure(R.cabins[0].g, CW / 2 + 0.75, 0.16, 0.9, C.dark, C.teal);
  figure(R.cabins[5].g, CW / 2 + 0.75, 0.16, -0.7, C.dark, C.pale);
  figure(R.cabins[8].g, CW / 2 + 0.75, 0.16, 0.5, C.dark, C.teal);
  // stairs in the gap
  for (let k = 0; k < 12; k++)
    box(rack, 1.6, 0.14, 0.5, C.dark, -4, 22.6 + k * 0.33, -5.4 + k * 0.42);
  for (let k = 0; k < 12; k++)
    box(rack, 1.6, 0.14, 0.5, C.dark, -4, 26.5 + k * 0.33, 5.4 - k * 0.42);

  // ---------- Menagerie crane
  const crane = new THREE.Group();
  body.add(crane);
  part("crane", crane);
  const cb = V(-13, 22, -5.6);
  for (const [dx, dz] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ])
    box(crane, 0.3, 24, 0.3, C.oxide, cb.x + dx, 34, cb.z + dz);
  for (let y = 23.5; y < 46; y += 2.2) {
    beam(
      crane,
      V(cb.x - 0.8, y, cb.z - 0.8),
      V(cb.x + 0.8, y + 2.2, cb.z - 0.8),
      0.14,
      0.14,
      C.oxide,
    );
    beam(
      crane,
      V(cb.x + 0.8, y, cb.z + 0.8),
      V(cb.x - 0.8, y + 2.2, cb.z + 0.8),
      0.14,
      0.14,
      C.oxide,
    );
    beam(
      crane,
      V(cb.x - 0.8, y, cb.z + 0.8),
      V(cb.x - 0.8, y + 2.2, cb.z - 0.8),
      0.14,
      0.14,
      C.oxide,
    );
    beam(
      crane,
      V(cb.x + 0.8, y, cb.z - 0.8),
      V(cb.x + 0.8, y + 2.2, cb.z + 0.8),
      0.14,
      0.14,
      C.oxide,
    );
  }
  const cab2 = box(crane, 2.8, 2.4, 2.8, C.oxide, cb.x, 47.2, cb.z);
  glow(crane, 2.0, 1.0, C.win, cb.x + 1.42, 47.4, cb.z, Math.PI / 2);
  glow(crane, 2.0, 1.0, C.win, cb.x, 47.4, cb.z - 1.42, Math.PI);
  put(
    crane,
    plate("MENAGERIE CRANE", 2.7, 0.6, {
      bg: colors["rig-bone"],
      fg: colors["accent-text"],
      font: '700 100px "Martian Mono"',
    }),
    cb.x,
    46.4,
    cb.z - 1.42,
    Math.PI,
  );
  const jibEnd = V(cb.x + 13, 49.2, cb.z - 9.5),
    jibBack = V(cb.x - 4.5, 49.2, cb.z + 3.3),
    jibBase = V(cb.x, 49.0, cb.z);
  beam(crane, jibBack, jibEnd, 0.9, 0.9, C.oxide);
  beam(crane, V(cb.x, 53.5, cb.z), jibEnd, 0.12, 0.12, C.dark);
  beam(crane, V(cb.x, 53.5, cb.z), jibBack, 0.12, 0.12, C.dark);
  box(crane, 0.5, 5, 0.5, C.oxide, cb.x, 51, cb.z);
  box(crane, 2.2, 1.8, 2.2, C.dark, jibBack.x, 48.2, jibBack.z);
  const hookTop = jibBase.clone().lerp(jibEnd, 0.86);
  R.heroPos = V(hookTop.x, 29.5, hookTop.z);
  R.hookTop = hookTop;
  // the hero cabin hanging from the crane
  const hero = new THREE.Group();
  hero.position.copy(R.heroPos);
  hero.rotation.y = Math.PI - 0.16;
  body.add(hero);
  part("hero", hero);
  R.hero = hero;
  buildHero(R, hero, anchor);
  for (const [dx, dz] of [
    [-2.8, -1.4],
    [2.8, -1.4],
    [-2.8, 1.4],
    [2.8, 1.4],
  ]) {
    const top = hookTop.clone().add(V(0, -6, 0));
    const b = hero.localToWorld(V(dx, CH + 3.6, dz));
    R.dyn.push({
      kind: "rope",
      a: () => R.body.localToWorld(top.clone()),
      b: () => R.heroRoof.localToWorld(V(dx, 0.15, dz)),
    });
  }
  beam(crane, hookTop, hookTop.clone().add(V(0, -6, 0)), 0.1, 0.1, C.dark);
  box(crane, 0.8, 0.8, 0.8, C.mustard, hookTop.x, hookTop.y - 6, hookTop.z);
  anchor("crane", crane, cb.x, 47.2, cb.z);
  anchor("hook", crane, hookTop.x, hookTop.y - 6, hookTop.z);
  // Toha template: stencil board on the crane tower
  const toha = put(
    crane,
    plate("TOHA\nTEMPLATE", 2.6, 1.9, {
      bg: colors["rig-mustard"],
      fg: colors["rig-iron"],
      font: '700 100px "Martian Mono"',
      border: 8,
    }),
    cb.x,
    27.5,
    cb.z - 1.05,
    Math.PI,
  );
  box(crane, 2.9, 2.2, 0.15, C.dark, cb.x, 27.5, cb.z - 0.95);
  anchor("toha", crane, cb.x, 27.5, cb.z - 1.1);

  // ---------- workbench deck (tools)
  const wb = new THREE.Group();
  body.add(wb);
  part("workbench", wb);
  box(wb, 19, 0.5, 15, C.bone, -4, 34.35, 0);
  box(wb, 19.4, 0.3, 15.4, C.oxide, -4, 34.0, 0);
  // railing
  const wr = [
    [-13.5, -7.5],
    [5.5, -7.5],
    [5.5, 7.5],
    [-13.5, 7.5],
  ];
  for (let i = 0; i < 4; i++) {
    const a = wr[i],
      b = wr[(i + 1) % 4],
      A = V(a[0], 34.6, a[1]),
      Bv = V(b[0], 34.6, b[1]);
    const n = Math.round(A.distanceTo(Bv) / 2.4);
    for (let k = 0; k <= n; k++) {
      const p = A.clone().lerp(Bv, k / n);
      box(wb, 0.1, 1.0, 0.1, C.dark, p.x, 35.1, p.z);
    }
    beam(wb, A.clone().setY(35.6), Bv.clone().setY(35.6), 0.09, 0.09, C.dark);
  }
  // tool racks: four frames with hanging tools
  const rackDefs = [
    { key: "rackPlan", x: -7.7, z: -7.7, col: C.oxide, n: 13 },
    { key: "rackAgent", x: -10.5, z: 4.6, col: C.teal, n: 9 },
    { key: "rackEvidence", x: 1.5, z: 4.6, col: C.mustard, n: 8 },
    { key: "rackCommands", x: -5, z: 0.5, col: C.tealD, n: 4 },
    { key: "rackShell", x: 1.5, z: -4.6, col: C.slate, n: 10 },
  ];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  rackDefs.forEach((rd) => {
    const g = new THREE.Group();
    g.position.set(rd.x, 34.6, rd.z);
    wb.add(g);
    part(rd.key, g);
    box(g, 0.25, 3.6, 0.25, C.dark, -3.2, 1.8, 0);
    box(g, 0.25, 3.6, 0.25, C.dark, 3.2, 1.8, 0);
    box(g, 6.9, 0.3, 0.5, rd.col, 0, 3.7, 0);
    box(g, 6.6, 0.12, 0.12, C.dark, 0, 2.1, 0);
    box(g, 6.9, 0.25, 1.6, C.bone2, 0, 0.9, 0); // bench
    box(g, 0.2, 0.9, 1.4, C.dark, -3.0, 0.45, 0);
    box(g, 0.2, 0.9, 1.4, C.dark, 3.0, 0.45, 0);
    if (rd.key === "rackPlan") R.paintedTags = buildRack(g, anchor);
    else
      for (let k = 0; k < rd.n; k++) {
        const upper = k < Math.ceil(rd.n / 2);
        const cnt = upper ? Math.ceil(rd.n / 2) : Math.floor(rd.n / 2);
        const idx = upper ? k : k - Math.ceil(rd.n / 2);
        const x = -2.7 + 5.4 * (cnt > 1 ? idx / (cnt - 1) : 0.5),
          y = upper ? 3.0 : 1.45;
        if (otherRacks[rd.key][k] === "awscli") {
          const lug = cyl(
            g,
            0.069,
            0.081,
            0.16,
            24,
            C.brass,
            x,
            y + 0.22,
            0.24,
          );
          lug.rotation.x = Math.PI / 2;
          anchor("tool:awscli", lug, 0, 0.08, 0);
        }
        tag(g, otherRacks[rd.key][k], 0.78, 0.2, x, y - 0.45, 0.28);
        const t = Math.floor(rnd() * 5),
          col = [C.oxide, C.mustard, C.teal, C.pale, C.slate, C.brass][
            Math.floor(rnd() * 6)
          ];
        if (upper) box(g, 0.05, 0.5, 0.05, C.dark, x, 3.35, 0);
        if (t === 0) box(g, 0.5, 0.7, 0.35, col, x, y, 0);
        else if (t === 1) cyl(g, 0.25, 0.25, 0.75, 8, col, x, y, 0);
        else if (t === 2) cyl(g, 0.05, 0.32, 0.8, 6, col, x, y, 0);
        else if (t === 3) sph(g, 0.33, col, x, y, 0, 0);
        else {
          box(g, 0.2, 0.8, 0.2, col, x, y, 0);
          box(g, 0.55, 0.22, 0.3, C.dark, x, y + 0.3, 0);
        }
      }
    anchor(rd.key, g, 0, 3.9, 0);
  });
  // Boat: lifeboats on davits (disposable sandboxes)
  R.boats = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group();
    g.position.set(-10 + k * 4.6, 33.2, 9.4);
    wb.add(g);
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 3.4, 8, 1, false, 0, Math.PI),
      M(C.oxide),
    );
    hull.rotation.z = Math.PI / 2;
    hull.rotation.y = 0;
    hull.rotation.x = Math.PI;
    hull.castShadow = true;
    g.add(hull);
    box(g, 3.4, 0.12, 1.7, C.pale, 0, 0.02, 0);
    box(g, 1.2, 0.5, 1.0, C.pale, 0.2, 0.3, 0);
    for (const dx of [-1.3, 1.3]) {
      beam(
        wb,
        V(g.position.x + dx, 34.6, 7.4),
        V(g.position.x + dx, 36.4, 8.2),
        0.14,
        0.14,
        C.dark,
      );
      beam(
        wb,
        V(g.position.x + dx, 36.4, 8.2),
        V(g.position.x + dx, 36.2, 9.4),
        0.14,
        0.14,
        C.dark,
      );
      beam(
        wb,
        V(g.position.x + dx, 36.2, 9.4),
        V(g.position.x + dx, 33.4, 9.4),
        0.05,
        0.05,
        C.dark,
      );
    }
    R.boats.push(g);
  }
  part("boat", R.boats[1]);
  anchor("boat", R.boats[1], 0.2, 0.54, 0);
  // Beholder: the eye on a stalk
  const beh = new THREE.Group();
  beh.position.set(5.2, 34.6, -5.2);
  wb.add(beh);
  part("beholder", beh);
  const stalkPts = [
    V(0, 0, 0),
    V(0.4, 3, -0.3),
    V(2.2, 6.2, -1.2),
    V(4.6, 7.4, -1.8),
  ];
  add(
    beh,
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stalkPts), 24, 0.32, 8),
      M(C.tealD),
    ),
  );
  for (const t of [0.25, 0.5, 0.75]) {
    const p = new THREE.CatmullRomCurve3(stalkPts).getPointAt(t);
    sph(beh, 0.45, C.dark, p.x, p.y, p.z, 0);
  }
  const eye = new THREE.Group();
  eye.position.set(5.4, 7.2, -2.0);
  beh.add(eye);
  R.eye = eye;
  sph(eye, 1.7, C.pale, 0, 0, 0, 2);
  const lid = add(
    eye,
    new THREE.Mesh(
      new THREE.SphereGeometry(1.82, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
      M(C.tealD),
    ),
  );
  lid.rotation.z = 0.5;
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.95, 20), Bm(C.leaf2));
  iris.position.set(1.52, -0.72, 0);
  iris.lookAt(eye.localToWorld(V(3, -1.45, 0)));
  eye.add(iris);
  eye.updateMatrixWorld(true);
  const irisDir = V(1.52, -0.72, 0).normalize();
  iris.position.copy(irisDir.clone().multiplyScalar(1.6));
  iris.quaternion.setFromUnitVectors(V(0, 0, 1), irisDir);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), Bm(C.dark));
  pupil.position.copy(irisDir.clone().multiplyScalar(1.63));
  pupil.quaternion.copy(iris.quaternion);
  eye.add(pupil);
  anchor("beholder", eye, 0, 1.9, 0);
  anchor("beholderFace", eye, ...pupil.position.toArray());
  // Deck horn (Discord)
  const dk = new THREE.Group();
  dk.position.set(-12.2, 34.6, 6.2);
  wb.add(dk);
  part("deckHorn", dk);
  cyl(dk, 0.18, 0.25, 4.5, 6, C.dark, 0, 2.25, 0);
  const horn = cyl(dk, 1.5, 0.2, 2.6, 12, C.brass, -1.1, 4.8, 0.6);
  horn.rotation.z = 1.15;
  horn.rotation.y = -0.5;
  anchor("deckHorn", dk, -2.2, 5.3, 1.1);
  // Seek searchlight
  const sk = new THREE.Group();
  sk.position.set(4.6, 34.6, 6.0);
  wb.add(sk);
  part("seek", sk);
  cyl(sk, 0.2, 0.3, 3.2, 6, C.dark, 0, 1.6, 0);
  const lampG = new THREE.Group();
  lampG.position.set(0, 3.6, 0);
  lampG.rotation.set(0.25, 0.9, 0);
  sk.add(lampG);
  cyl(lampG, 1.0, 0.7, 1.5, 12, C.bone, 0, 0, 0).rotation.x = Math.PI / 2;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.9, 16), Bm(C.win));
  lens.position.z = 0.77;
  lampG.add(lens);
  anchor("seek", sk, 0, 4.6, 0);
  anchor("seekLens", lampG, 0, 0, 0.77);

  // ---------- mast, crow's nest, rigging (technique)
  const mast = new THREE.Group();
  body.add(mast);
  part("mast", mast);
  const mx = 2.2,
    mz = 0;
  const mg = new THREE.CylinderGeometry(0.28, 0.75, 31, 6);
  add(mast, new THREE.Mesh(mg, M(C.dark)), mx, 50, mz);
  box(mast, 2.2, 0.6, 2.2, C.dark, mx, 34.9, mz);
  // yards
  box(mast, 0.3, 0.3, 15, C.dark, mx, 54, mz);
  box(mast, 0.26, 0.26, 9, C.dark, mx, 60, mz);
  buildMast(R, mast, anchor);
  anchor("mastTop", mast, mx, 65.3, mz);
  anchor("yardL", mast, mx, 54, 7.4);
  anchor("yardR", mast, mx, 54, -7.4);
  // ---------- Wyrwood: the tree
  const tree = new THREE.Group();
  body.add(tree);
  part("wyrwood", tree);
  const tp = [
    V(-4, 21.5, 0.4),
    V(-4.3, 26, 0.2),
    V(-3.8, 31, -0.3),
    V(-4.4, 35.5, 0.6),
    V(-6.2, 40, 2.4),
    V(-7.6, 44.5, 4.2),
  ];
  const tcurve = new THREE.CatmullRomCurve3(tp);
  const tgeo = new THREE.TubeGeometry(tcurve, 40, 1, 7);
  // taper
  {
    const pos = tgeo.attributes.position;
    const P = tgeo.parameters;
    for (let i = 0; i <= 40; i++) {
      const c = tcurve.getPointAt(i / 40);
      const k = 1.15 - 0.75 * (i / 40);
      for (let j = 0; j <= 7; j++) {
        const idx = i * 8 + j;
        const v = V(pos.getX(idx), pos.getY(idx), pos.getZ(idx))
          .sub(c)
          .multiplyScalar(k)
          .add(c);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    tgeo.computeVertexNormals();
  }
  add(tree, new THREE.Mesh(tgeo, M(C.wood)));
  const branch = (a, b, r) => {
    const g = new THREE.CylinderGeometry(r * 0.5, r, a.distanceTo(b), 6);
    g.translate(0, a.distanceTo(b) / 2, 0);
    const m = add(tree, new THREE.Mesh(g, M(C.wood)), a.x, a.y, a.z);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  };
  const tips = [
    V(-11.5, 47, 6.5),
    V(-5, 49.5, 8.2),
    V(-9.5, 50.5, 1),
    V(-3.6, 45.5, 5.5),
    V(-11, 44, 1.5),
    V(-7.5, 52, 5.5),
  ];
  tips.forEach((t, i) =>
    branch(tcurve.getPointAt(0.78 + (i % 3) * 0.09), t, 0.4),
  );
  const blobs = [
    [-11.5, 47.6, 6.5, 2.7],
    [-5, 50, 8.4, 2.5],
    [-9.5, 51.2, 1, 2.9],
    [-3.4, 46.2, 5.7, 2.1],
    [-11.2, 44.4, 1.4, 2.2],
    [-7.5, 52.8, 5.3, 3.2],
    [-8, 48.5, 8.6, 2.2],
    [-12.5, 50, 3.6, 2.0],
  ];
  blobs.forEach(([x, y, z, r], i) => {
    const b = sph(tree, r, i % 3 === 0 ? C.leaf2 : C.leaf, x, y, z, 1);
    b.scale.y = 0.72;
    b.rotation.y = i;
  });
  // key-fruit lights
  R.fruits = [];
  blobs.forEach(([x, y, z, r], i) => {
    for (let k = 0; k < 3; k++) {
      const a = i * 2.1 + k * 2.3;
      const f = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.2, 0),
        Bm(C.win),
      );
      f.position.set(
        x + Math.cos(a) * r * 0.8,
        y - r * 0.62,
        z + Math.sin(a) * r * 0.8,
      );
      f.layers.set(1);
      tree.add(f);
      R.fruits.push(f);
    }
  });
  anchor("treeBase", tree, -4, 22.2, 0.4);
  anchor("treeMid", tree, -4, 30, 0);
  anchor("treeTop", tree, -7.6, 46, 4.2);
  R.treeCurve = tcurve;

  // visitor on the ground (the browser)
  const vis = figure(world, 33, 0, 31, C.oxide, C.pale, 1.25);
  R.parts.visitor = vis;
  R.visitor = vis;
  anchor("visitor", vis, 0, 1.3, 0);

  // everything bolted straight to the body is the hull
  const hull = new THREE.Group();
  hull.userData.part = "hull";
  R.parts.hull = hull;
  for (const o of [...body.children]) if (o.isMesh) hull.add(o);
  body.add(hull);
  finishRig(R, anchor);
  cabinet(R, anchor);
  return R;
}

// ---------------------------------------------------------------------------
// The hero cabin: a workspace that opens up (shell = image, modules = Features)
function buildHero(R, hero, anchor) {
  const CW = 7,
    CH = 3.3,
    CD = 3.6;
  const ex = [];
  R.heroParts = ex;
  const grp = (name, dx, dy, dz) => {
    const g = new THREE.Group();
    hero.add(g);
    g.userData.ex = V(dx, dy, dz);
    g.userData.base = V(0, 0, 0);
    ex.push(g);
    R.parts["hero:" + name] = g;
    return g;
  };
  // floor + back wall + end walls stay
  const base = grp("shell", 0, 0, 0);
  box(base, CW, 0.25, CD, C.dark, 0, 0.12, 0);
  box(base, CW, CH, 0.18, C.teal, 0, CH / 2, -CD / 2 + 0.09);
  for (let x = -CW / 2 + 0.5; x < CW / 2; x += 0.7)
    box(base, 0.14, CH - 0.5, 0.3, C.teal, x, CH / 2, -CD / 2 + 0.05);
  box(base, 0.18, CH, CD, C.teal, -CW / 2 + 0.09, CH / 2, 0);
  put(
    base,
    plate("ubuntu · resolute", 3.4, 0.5, {
      bg: colors["rig-teal"],
      fg: colors["rig-bone"],
      font: '500 100px "Martian Mono"',
    }),
    -1.2,
    0.6,
    -CD / 2 - 0.02,
    Math.PI,
  );
  // roof lifts
  const roof = grp("roof", 0, 3.6, 0);
  R.heroRoof = roof;
  box(roof, CW + 0.2, 0.25, CD + 0.2, C.tealD, 0, CH + 0.05, 0);
  for (let x = -CW / 2 + 0.5; x < CW / 2; x += 0.7)
    box(roof, 0.14, 0.2, CD, C.teal, x, CH + 0.2, 0);
  // front wall drops/slides
  const front = grp("front", 0, 5.7, 0);
  box(front, CW, CH, 0.18, C.teal, 0, CH / 2, CD / 2 - 0.09);
  for (let x = -CW / 2 + 0.5; x < CW / 2; x += 0.7)
    box(front, 0.14, CH - 0.5, 0.3, C.teal, x, CH / 2, CD / 2 - 0.02);
  for (const x of [-2, 0.2, 2.2])
    glow(front, 1.1, 0.7, C.win, x, 2.2, CD / 2 + 0.14);
  put(
    front,
    plate("NEW CABIN", 4.4, 0.9, {
      bg: colors["rig-bone"],
      fg: colors["rig-iron"],
      font: '700 100px "Martian Mono"',
    }),
    0.2,
    0.9,
    CD / 2 + 0.15,
  );
  // door end = Caddy
  const door = grp("caddy", 3.4, 0, 0);
  box(door, 0.18, CH, CD, C.tealD, CW / 2 - 0.09, CH / 2, 0);
  glow(door, 1.0, 2.0, C.win, CW / 2 + 0.02, 1.25, -0.6, Math.PI / 2);
  box(door, 1.2, 0.12, CD - 0.4, C.dark, CW / 2 + 0.7, 0.1, 0);
  anchor("hero:caddy", door, CW / 2 + 0.1, 2.6, -0.6);
  // modules inside (Features), each lifts a little, spread along x
  const mod = (name, x, z, dy, build) => {
    const g = grp(name, x * 0.85, 0, 0);
    g.userData.home = V(x, 0.25, z);
    g.position.copy(g.userData.home);
    build(g);
    anchor("hero:" + name, g, 0, 1.9, 0);
    return g;
  };
  mod("s6", -2.9, -1.0, 0.3, (g) => {
    cyl(g, 0.5, 0.6, 1.5, 10, C.dark, 0, 0.75, 0);
    cyl(g, 0.15, 0.15, 1.3, 6, C.dark, 0, 2.0, 0);
    const f = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22, 0),
      Bm(C.mustard),
    );
    f.position.set(0, 0.7, 0.55);
    f.layers.set(1);
    g.add(f);
  });
  mod("ansible", -2.9, 0.7, 0.9, (g) => {
    box(g, 0.9, 1.9, 1.0, C.oxide, 0, 0.95, 0);
    for (let k = 0; k < 4; k++)
      box(g, 0.95, 0.06, 1.04, C.dark, 0, 0.35 + k * 0.4, 0);
  });
  mod("chezmoi", -1.75, 0.9, 1.5, (g) => {
    box(g, 0.9, 1.6, 0.8, C.bone, 0, 0.8, 0);
    box(g, 0.1, 0.3, 0.06, C.dark, 0.2, 0.9, 0.42);
    box(g, 1.0, 0.1, 0.9, C.dark, 0, 1.65, 0);
  });
  mod("t3", -0.2, -0.9, 2.1, (g) => {
    box(g, 2.2, 0.8, 0.9, C.slate, 0, 0.4, 0);
    box(g, 2.0, 1.1, 0.12, C.dark, 0, 1.45, -0.3);
    const s = glow(g, 1.8, 0.9, C.win, 0, 1.45, -0.22);
  });
  mod("agents", -0.2, 0.5, 1.2, (g) => {
    const cols = [C.teal, C.mustard, C.oxide, C.leaf2, C.pale];
    cols.forEach((c, k) =>
      figure(g, -0.9 + k * 0.45, 0, (k % 2) * 0.35, C.dark, c, 0.75),
    );
  });
  mod("dagu", 1.6, -0.9, 1.6, (g) => {
    const d = cyl(g, 0.75, 0.75, 0.5, 12, C.mustard, 0, 1.0, 0);
    d.rotation.x = Math.PI / 2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      box(
        g,
        0.22,
        0.22,
        0.5,
        C.mustard,
        Math.cos(a) * 0.85,
        1.0 + Math.sin(a) * 0.85,
        0,
      ).rotation.z = a;
    }
    box(g, 0.5, 0.3, 0.6, C.dark, 0, 0.15, 0);
    cyl(g, 0.2, 0.2, 0.56, 8, C.dark, 0, 1.0, 0).rotation.x = Math.PI / 2;
  });
  mod("trowel", 1.7, 0.8, 2.6, (g) => {
    box(g, 0.8, 0.7, 0.8, C.bone, 0, 0.35, 0);
    cyl(g, 0.07, 0.07, 0.9, 6, C.dark, 0, 1.1, 0);
    cyl(g, 0.5, 0.1, 0.28, 10, C.pale, 0, 1.6, 0).rotation.z = 0.6;
  });
  mod("vector", 2.75, 0.9, 1.0, (g) => {
    box(g, 0.7, 1.0, 0.7, C.tealD, 0, 0.5, 0);
    cyl(g, 0.16, 0.16, 1.2, 6, C.pale, 0, 1.2, 0).rotation.z = Math.PI / 2;
  });
  mod("otelc", 2.75, -0.2, 0.5, (g) => {
    box(g, 0.7, 0.8, 0.7, C.bone2, 0, 0.4, 0);
    cyl(g, 0.3, 0.12, 0.4, 8, C.mustard, 0, 1.0, 0);
  });
  // slung crates: what persists
  const crates = [
    ["workspace", -2.4, C.bone, 1.9],
    ["state", -0.3, C.mustard, 1.6],
    ["repos", 1.6, C.oxide, 1.4],
    ["shared", 3.1, C.slate, 1.1],
  ];
  crates.forEach(([n, x, col, w], k) => {
    const g = grp("crate:" + n, 0, -1.6 - (k % 2) * 0.5, 0);
    box(g, w, 1.1, 2.0, col, x, -0.75, 0);
    box(g, w + 0.1, 0.12, 2.1, C.dark, x, -0.2, 0);
    box(g, 0.08, 1.2, 2.1, C.dark, x, -0.75, 0);
    anchor("hero:crate:" + n, g, x, -1.35, 1.0);
  });
  anchor("hero:top", roof, 0, CH + 0.4, 0);
  anchor("hero:shell", base, -CW / 2, 2.6, -CD / 2);
  anchor("hero:roots", base, -CW / 2 - 0.1, 1.0, 0.6);
}

// ---------------------------------------------------------------------------
// leg pose: called every frame. walk = distance travelled along +x (0 for standing), gait 0..1 blend
export function poseRig(
  R,
  {
    travel = 0,
    gait = 0,
    time = 0,
    settle = 0,
    phase: walkPhase = travel / 9,
  } = {},
) {
  const body = R.body;
  const stride = 9;
  const cyc = walkPhase;
  const amp = gait * (1 - settle);
  body.position.set(
    travel,
    amp * (Math.sin(cyc * Math.PI * 2 * 2.5) * 0.28),
    0,
  );
  body.rotation.z = amp * Math.sin(cyc * Math.PI * 2) * 0.012;
  body.rotation.x = amp * Math.cos(cyc * Math.PI * 2) * 0.014;
  body.updateMatrixWorld(true);
  R.legs.forEach((leg, li) => {
    const hip = body.localToWorld(leg.hipLocal.clone());
    // foot
    const phase = cyc + leg.phase + 1e-10;
    const cycle = Math.floor(phase);
    const p = phase - cycle,
      sw = 0.22;
    // During stance the contact is fixed in world coordinates. A foot only
    // advances to the next stride while it is above the ground.
    const swing = THREE.MathUtils.clamp((p - (1 - sw)) / sw, 0, 1);
    const foot = leg.footHome.clone();
    if (gait > 0) {
      foot.x += stride * (cycle + swing * swing * (3 - 2 * swing));
      foot.y = Math.sin(swing * Math.PI) * 4.2;
    } else foot.x += travel;
    const ankle = foot.clone().setY(foot.y + 1.6);
    leg.foot.position.copy(foot);
    // IK
    const d = ankle.clone().sub(hip);
    const dist = Math.min(d.length(), leg.L1 + leg.L2 - 0.01);
    const dir = d.clone().normalize();
    const a = (leg.L1 * leg.L1 - leg.L2 * leg.L2 + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, leg.L1 * leg.L1 - a * a));
    const up = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
    const knee = hip.clone().addScaledVector(dir, a).addScaledVector(up, h);
    const m = new THREE.Matrix4();
    leg.thigh.position.copy(hip);
    m.lookAt(knee, hip, V(0, 1, 0));
    leg.thigh.quaternion.setFromRotationMatrix(m);
    leg.shin.position.copy(knee);
    m.lookAt(ankle, knee, V(0, 1, 0));
    leg.shin.quaternion.setFromRotationMatrix(m);
    // local "up" for shin plates: face outward. lookAt keeps +Y roughly up; for a downward shin +Y points outward-ish. fine.
    leg.kneeW = knee;
    leg.hipW = hip;
    if (!leg.rackSet) {
      // level the pods in the stand pose: thigh slope
      const slope = Math.atan2(
        knee.y - hip.y,
        Math.hypot(knee.x - hip.x, knee.z - hip.z),
      );
      for (const g of leg.rack.children) {
        const u = g.userData.u,
          side = g.userData.side;
        const rise = leg.def.id === "worker" && side < 0 ? 1.25 : 0;
        g.position.set(
          side * 1.75,
          1.3 + rise + (side === 0 ? 0.1 : 0),
          u * leg.L1,
        );
        g.rotation.x = slope;
        // bracket
        const br = new THREE.Mesh(
          new THREE.BoxGeometry(side === 0 ? 3.2 : 2.7, 0.25, 2.9),
          M(C.dark),
        );
        br.position.set(0, -0.02, 0);
        br.castShadow = true;
        g.add(br);
        const st = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 1.6 + rise, 0.3),
          M(C.dark),
        );
        st.position.set(-side * 0.9, -0.7 - rise * 0.5, 0);
        st.rotation.x = -slope;
        g.add(st);
      }
      leg.rackSet = true;
    }
  });
  R.world.updateMatrixWorld(true);
}
