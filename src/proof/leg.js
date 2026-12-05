// Shared geometry and joint transforms for the proof and the parts-list scene.
import * as THREE from "three";
import { colors } from "./tokens.js";
import { V, C, M, Bm, add, box, cyl, sph, glow, plate, put } from "./primitives.js";

const L1 = 14.5,
  L2 = 27;
export const legDefs = [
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

export function buildLeg(d, i, world, body) {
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
  return leg;
}

export function poseLeg(leg, hip, cyc = 0, gait = 0, travel = 0) {
  const stride = 9;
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
}

export function buildPodHousing(g, kind, col, s, side) {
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
}

export function mountPod(g, leg, u, side) {
  const hip = leg.hipW, knee = leg.kneeW;
  const slope = Math.atan2(
    knee.y - hip.y,
    Math.hypot(knee.x - hip.x, knee.z - hip.z),
  );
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
