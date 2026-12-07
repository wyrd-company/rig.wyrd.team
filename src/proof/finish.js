import * as T from "three";
import { toolNames } from "./tools.js";
import { markPlate } from "./engraving.js";
import { V, C, M, Bm, box, cyl, beam, figure, plate } from "./primitives.js";

const mono = '700 80px "Martian Mono"';
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
function panel(
  parent,
  outline,
  depth,
  color,
  x = 0,
  y = 0,
  z = 0,
  bevel = 0.045,
) {
  const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, v)));
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: !!bevel,
    bevelSegments: 1,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 6,
  });
  geometry.translate(0, 0, -depth / 2);
  const m = new T.Mesh(geometry, M(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function badge(g, text, w, h, x, y, z, ry = 0, bg = C.bone, fg = C.dark) {
  const p = plate(text, w, h, { bg, fg, font: mono, pad: 0.12, border: 2 });
  p.position.set(x, y, z);
  p.rotation.y = ry;
  g.add(p);
  return p;
}
function boss(g, x, y, z, r, col = C.brass) {
  const b = cyl(g, r, r, 0.075, r > 0.2 ? 48 : 12, col, x, y, z);
  b.rotation.x = Math.PI / 2;
  return b;
}
function tube(g, points, r, col) {
  const geo = new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => V(...p))),
    Math.max(12, points.length * 5),
    r,
    6,
    false,
  );
  g.add(new T.Mesh(geo, M(col)));
}
export function buildHead(xo) {
  const metal = C.night,
    edge = C.slate;
  beam(xo, V(-1, -0.6, 0), V(3.5, 5.6, 0), 2.15, 2.3, C.dark);
  for (let i = 0; i < 5; i++) {
    const collar = cyl(
      xo,
      1.5 + i * 0.045,
      1.65,
      0.32,
      64,
      i % 2 ? C.brass : C.oxideD,
      i * 0.68 - 0.15,
      i * 0.86 + 0.7,
      0,
    );
    collar.rotation.z = -0.62;
  }
  for (const sign of [-1, 1]) {
    const n = group(xo);
    n.scale.z = sign;
    for (let i = 0; i < 5; i++)
      panel(
        n,
        [
          [-0.7, 0],
          [0.5, 0.22],
          [0.92, -0.25],
          [0.25, -1.8],
          [-0.38, -1.12],
        ],
        0.22,
        i % 2 ? C.oxide : C.brass,
        i * 0.38,
        1.65 + i * 0.58,
        1.32,
        0.045,
      );
    tube(
      n,
      [
        [-0.9, 0.1, 1.25],
        [0.7, 1.6, 1.48],
        [1.85, 3.0, 1.55],
        [2.9, 5.2, 1.36],
      ],
      0.12,
      C.teal,
    );
  }
  const h = group(xo, 3.6, 6.2, 0);
  h.rotation.z = -0.12;
  // A stepped cheek, sloped brow and upturned muzzle are cut from different dies.
  // Cast the crown in courses: a domed poll under three overlapping armour
  // leaves. Each course tapers from the sagittal ridge to the cheek.
  const crown = (from, to, outset, pigment) => {
    const rows = 18,
      around = 60,
      positions = [],
      indices = [];
    for (let j = 0; j <= rows; j++) {
      const t = from + ((to - from) * j) / rows;
      const x = -2.05 + 4.25 * t;
      const radius = Math.sqrt(Math.max(0.012, 1 - (2 * t - 1) ** 2));
      for (let k = 0; k <= around; k++) {
        const angle = (2 * Math.PI * k) / around;
        const y = Math.cos(angle),
          z = Math.sin(angle);
        const top = Math.max(0, y);
        const flare = 1 + outset * (0.65 + (0.35 * j) / rows);
        positions.push(
          x - 0.21 * top,
          -0.06 + radius * y * 1.79 * flare + 0.18 * (1 - t),
          radius * z * 1.49 * flare,
        );
        if (j && k) {
          const n = j * (around + 1) + k;
          indices.push(
            n - 1,
            n - around - 2,
            n,
            n,
            n - around - 2,
            n - around - 1,
          );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    h.add(new T.Mesh(geo, M(pigment)));
  };
  crown(0, 1, 0, metal);
  for (const [from, to, paint] of [
    [0.055, 0.33, C.dark],
    [0.3, 0.53, C.slate],
    [0.505, 0.75, C.dark],
  ]) {
    crown(from, to, 0.07, paint);
    crown(to - 0.019, to, 0.082, C.brass);
  }
  panel(
    h,
    [
      [0.95, 0.16],
      [2.4, 0.3],
      [4.62, 0.23],
      [5.17, 0.53],
      [5.42, 0.22],
      [5.05, -0.64],
      [3.12, -0.85],
      [1.52, -0.75],
    ],
    1.83,
    metal,
    0,
    0,
    0,
    0.13,
  );
  panel(
    h,
    [
      [0.2, -0.7],
      [1.6, -1.15],
      [3.4, -1.51],
      [4.63, -1.17],
      [4.22, -1.84],
      [2.9, -2.04],
      [0.58, -1.75],
    ],
    1.58,
    metal,
    0,
    0,
    0,
    0.08,
  );
  for (const sign of [-1, 1]) {
    const g = group(h);
    g.scale.z = sign;
    const ear = group(g, -0.72, 1.16, 0.86);
    ear.rotation.x = 0.18;
    // A dished receiver with a rolled rim, tapered stiffener and round
    // pivot. Its back is embossed as well, so both ears read in three-quarter view.
    ear.rotation.y = -0.34;
    const leaf = new T.Shape();
    leaf.moveTo(-0.82, -0.23);
    leaf.bezierCurveTo(-1.21, 0.68, -1.34, 2.94, -1.12, 3.66);
    leaf.bezierCurveTo(-0.91, 3.55, 0.48, 1.64, 0.69, 0.56);
    leaf.bezierCurveTo(0.79, -0.09, 0.21, -0.43, -0.32, -0.4);
    leaf.quadraticCurveTo(-0.63, -0.4, -0.82, -0.23);
    const perimeter = leaf.getSpacedPoints(58).slice(0, -1);
    const center = new T.Vector2(-0.34, 0.87);
    const section = (scale, z) =>
      perimeter.map((p) =>
        V(
          center.x + (p.x - center.x) * scale,
          center.y + (p.y - center.y) * scale,
          z + 0.065 * (p.y - center.y) * scale,
        ),
      );
    const shell = (outer, inner, color) => {
      const positions = [],
        indices = [];
      for (const row of [outer, inner])
        for (const v of row) positions.push(v.x, v.y, v.z);
      for (let i = 0; i < outer.length; i++) {
        const j = (i + 1) % outer.length,
          n = outer.length;
        indices.push(i, j, i + n, j, j + n, i + n);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      ear.add(new T.Mesh(geo, M(color)));
    };
    const lip = section(1, 0.17),
      face = section(0.91, 0.21),
      back = section(0.93, -0.19);
    shell(back, lip, metal);
    shell(lip, face, C.slate);
    shell(face, section(0.75, 0.075), C.brass);
    shell(section(0.75, 0.075), section(0.03, -0.02), C.oxideD);
    shell(section(0.03, -0.02), section(0, -0.02), C.oxideD);
    const backLip = section(0.8, -0.22);
    shell(backLip, back, C.slate);
    shell(section(0.72, -0.237), backLip, C.brass);
    shell(section(0, -0.31), section(0.72, -0.237), C.oxideD);
    for (const sign of [-1, 1]) {
      const z = sign * 0.25;
      tube(
        ear,
        [
          [-0.28, -0.19, z],
          [-0.39, 0.65, z + 0.04],
          [-0.6, 1.55, z + 0.06],
          [-0.94, 2.83, z + 0.13],
        ],
        0.055,
        C.brass,
      );
    }
    for (let k = 0; k < 4; k++) {
      const y = 0.47 + k * 0.38;
      for (const z of [0.16, -0.3])
        tube(
          ear,
          [
            [-0.76 - 0.033 * k, y, z],
            [-0.49 - 0.065 * k, y + 0.1, z + 0.016],
            [-0.01 - 0.16 * k, y + 0.27, z + 0.032],
          ],
          0.041,
          C.brass,
        );
    }
    boss(ear, -0.31, 0.1, 0.27, 0.27, C.slate);
    boss(ear, -0.31, 0.1, 0.33, 0.14, C.brass);
    panel(
      g,
      [
        [-1.74, -0.2],
        [-1.29, 0.95],
        [-0.6, 1.1],
        [0.21, 0.55],
        [0.35, -0.26],
        [-0.47, -1.22],
        [-1.42, -1.09],
      ],
      0.14,
      edge,
      0,
      0,
      1.34,
    );
    for (let i = 0; i < 5; i++) {
      const x = -1.53 + i * 0.19;
      beam(g, V(x, -0.42, 1.47), V(x + 0.53, 0.3, 1.47), 0.075, 0.055, metal);
    }
    boss(g, -0.36, 0.2, 1.5, 0.43, C.brass);
    boss(g, -0.36, 0.2, 1.56, 0.28, C.dark);
    boss(g, -0.36, 0.2, 1.62, 0.115, C.bone2);
    panel(
      g,
      [
        [0.06, 0.7],
        [0.69, 1.12],
        [1.66, 0.68],
        [1.3, 0.28],
        [0.47, 0.35],
      ],
      0.1,
      metal,
      0,
      0,
      1.53,
    );
    const eye = panel(
      g,
      [
        [0.48, 0.65],
        [0.8, 0.85],
        [1.32, 0.67],
        [1.13, 0.46],
        [0.68, 0.43],
      ],
      0.03,
      C.win,
      0,
      0,
      1.65,
      0.012,
    );
    eye.material = Bm(C.win);
    boss(g, 0.88, 0.64, 1.71, 0.088, C.dark);
    panel(
      g,
      [
        [1.8, -0.24],
        [2.55, 0.04],
        [4.57, -0.01],
        [4.88, 0.15],
        [4.6, -0.32],
        [3.1, -0.54],
        [2.05, -0.48],
      ],
      0.08,
      edge,
      0,
      0,
      1.0,
      0.028,
    );
    for (let i = 0; i < 5; i++)
      boss(
        g,
        2.26 + i * 0.48,
        -0.29 + 0.02 * i,
        1.085,
        0.068,
        i % 2 ? C.dark : C.brass,
      );
    for (const [x, y] of [
      [-1.4, 0.63],
      [-1.36, -0.8],
      [0.28, -0.82],
      [0.19, 1.28],
    ])
      boss(g, x, y, 1.46, 0.085);
    const seam = panel(
      g,
      [
        [1.55, -0.81],
        [3.25, -0.9],
        [4.72, -0.73],
        [4.35, -1.03],
        [2.78, -1.14],
      ],
      0.03,
      C.win,
      0,
      0,
      0.83,
      0.012,
    );
    seam.material = Bm(C.win);
    for (const x of [2.08, 3.3, 4.4])
      panel(
        g,
        [
          [0, 0],
          [0.27, 0],
          [0.07, -0.36],
        ],
        0.23,
        C.bone,
        x,
        -0.83,
        0.72,
        0.015,
      );
    for (let i = 0; i < 3; i++)
      panel(
        g,
        [
          [0, 0],
          [0.35, 0.18],
          [0.22, 0.02],
        ],
        0.01,
        C.bone2,
        -1.4 + i * 0.35,
        0.38 + i * 0.13,
        1.44,
        0.004,
      );
  }
  for (const m of h.children.filter(
    (o) => o.geometry?.type === "ExtrudeGeometry",
  ))
    markPlate(m, metal, "skull");
  for (const side of h.children.filter((o) => o.isGroup)) {
    for (const m of side.children.filter(
      (o) =>
        o.geometry?.type === "ExtrudeGeometry" &&
        !o.material.isMeshBasicMaterial,
    )) {
      const color = m.material.color.getStyle();
      if (m.geometry.parameters.options.depth >= 0.08)
        markPlate(m, color, color === metal ? "skull" : "cheek");
    }
  }

  return h;
}

// Thirteen dies, arranged on two rails. The outline carries the identification at rack distance.
const dies = [
  [
    [-0.31, 0],
    [-0.15, 0.22],
    [0, 0.28],
    [0.25, 0.13],
    [0.32, 0],
    [0.12, -0.16],
    [0.09, -0.36],
    [-0.05, -0.39],
    [-0.07, -0.17],
  ],
  [
    [-0.28, -0.26],
    [-0.28, 0.24],
    [0.16, 0.24],
    [0.3, 0.13],
    [0.3, -0.25],
  ],
  [
    [-0.25, -0.32],
    [-0.25, -0.18],
    [-0.04, 0.04],
    [-0.22, 0.2],
    [-0.13, 0.3],
    [0.1, 0.11],
    [0.22, 0.25],
    [0.3, 0.16],
    [-0.1, -0.32],
  ],
  [
    [-0.3, -0.25],
    [-0.3, 0.18],
    [-0.18, 0.32],
    [0.13, 0.32],
    [0.29, 0.16],
    [0.29, -0.22],
    [0, -0.33],
  ],
  [
    [-0.32, -0.23],
    [-0.32, 0.24],
    [0.31, 0.24],
    [0.31, -0.23],
  ],
  [
    [-0.15, 0.32],
    [0.02, 0.34],
    [0.02, 0.01],
    [0.22, -0.08],
    [0.3, 0.1],
    [0.3, -0.15],
    [0.16, -0.3],
    [-0.12, -0.2],
  ],
  [
    [-0.28, -0.2],
    [-0.18, 0.1],
    [-0.18, 0.27],
    [0.2, 0.27],
    [0.16, 0.07],
    [0.27, -0.22],
    [0, -0.31],
  ],
  [
    [-0.3, 0.2],
    [0.3, 0.2],
    [0.19, 0.06],
    [0.19, -0.24],
    [0.1, -0.29],
    [0.1, 0.02],
    [0, 0.02],
    [0, -0.3],
    [-0.08, -0.31],
    [-0.08, 0.02],
    [-0.17, 0.02],
    [-0.17, -0.25],
    [-0.27, -0.2],
  ],
  [
    [-0.3, -0.27],
    [-0.3, 0.26],
    [0.13, 0.26],
    [0.3, 0.08],
    [0.3, -0.27],
  ],
  [
    [-0.27, -0.13],
    [-0.21, 0.18],
    [-0.09, 0.31],
    [0.2, 0.24],
    [0.31, 0.02],
    [0.17, -0.26],
    [-0.09, -0.29],
  ],
  [
    [-0.3, -0.28],
    [-0.3, 0.3],
    [0.29, -0.28],
  ],
  [
    [-0.29, 0.29],
    [-0.15, 0.28],
    [-0.06, -0.12],
    [0.06, -0.12],
    [0.19, 0.27],
    [0.3, 0.2],
    [0.16, -0.24],
    [-0.05, -0.3],
    [-0.19, -0.19],
  ],
  [
    [-0.36, 0.08],
    [-0.14, 0.08],
    [-0.1, 0.25],
    [0.13, 0.24],
    [0.17, 0.09],
    [0.36, 0.14],
    [0.22, -0.17],
    [-0.19, -0.21],
  ],
];
export function buildRack(rack, anchor) {
  const face = group(rack);
  face.rotation.y = Math.PI;
  const paintedTags = group(face);
  for (let i = 0; i < toolNames.length; i++) {
    const row = i < 7 ? 0 : 1,
      x = row ? (i - 9.5) * 0.97 : (i - 3) * 0.9,
      y = row ? 1.55 : 2.96;
    const g = group(face, x, y, 0.26);
    const col = [C.teal, C.oxide, C.brass, C.bone, C.mustard, C.slate][i % 6];
    markPlate(
      panel(g, dies[i], 0.19, col, 0, 0, 0, 0.018),
      col,
      i % 2 ? "case" : "vents",
    );
    if (i === 0 || i === 9) boss(g, 0, 0.04, 0.14, 0.125, C.dark);
    if ([1, 4, 8, 10].includes(i))
      for (let k = 0; k < 3; k++)
        box(
          g,
          0.05 + (k % 2) * 0.06,
          i === 4 ? 0.25 : 0.055,
          0.05,
          C.dark,
          (k - 1) * 0.135,
          0.04,
          0.14,
        );
    if (i === 1)
      for (let k = 0; k < 5; k++)
        box(
          g,
          0.042,
          0.12 + k * 0.022,
          0.07,
          C.brass,
          (k - 2) * 0.1,
          -0.28,
          0.02,
        );
    boss(g, -0.12, 0.12, 0.16, 0.034, C.bone2);
    box(g, 0.07, 0.34, 0.09, C.dark, 0, 0.36, -0.04);
    const tag = badge(paintedTags, toolNames[i], 0.81, 0.18, x, y - 0.44, 0.4);
    g.userData.toolName = "tool:" + toolNames[i];
    tag.userData.toolName = g.userData.toolName;
    anchor("tool:" + toolNames[i], g, 0, 0.04, 0.14);
    anchor("tag:" + toolNames[i], tag, 0, 0, 0);
    anchor("tagEdge:" + toolNames[i], tag, 0.43, 0, 0);
  }
  return paintedTags;
}
export const landings = ["Frame", "Own", "Prove", "Review", "Merge"];
export const heights = [37, 42, 47, 53, 61];
export function buildMast(R, mast, anchor) {
  const point = (y, r) => {
    const a = (y - 37) * 0.49;
    return V(2.2 + r * Math.cos(a), y, r * Math.sin(a));
  };
  for (let y = 35; y < 64.8; y += 0.45) {
    const a = point(y, 1.22),
      b = point(y, 2.1);
    beam(mast, a, b, 0.12, 0.12, C.bone2);
    for (const r of [1.22, 2.1])
      beam(mast, point(y, r), point(y + 0.45, r), 0.09, 0.09, C.dark);
  }
  landings.forEach((name, i) => {
    const y = heights[i],
      p = point(y, 2.42),
      g = group(mast, p.x, y, p.z);
    cyl(g, 1.75, 1.45, 0.3, 12, i === 3 ? C.oxide : C.bone2, 0, 0, 0);
    for (let k = 0; k < 9; k++) {
      const a = k * 0.62,
        b = a + 0.62;
      beam(
        g,
        V(1.64 * Math.cos(a), 1, 1.64 * Math.sin(a)),
        V(1.64 * Math.cos(b), 1, 1.64 * Math.sin(b)),
        0.1,
        0.1,
        C.tealD,
      );
      box(
        g,
        0.09,
        0.92,
        0.09,
        C.dark,
        1.64 * Math.cos(a),
        0.53,
        1.64 * Math.sin(a),
      );
    }
    figure(
      g,
      -0.35,
      0.16,
      0.1,
      i === 0 || i === 4 ? C.oxide : C.teal,
      C.bone,
      1.12,
    );
    if (i < 2) box(g, 1.1, i ? 0.93 : 0.15, 0.65, C.bone, 0.61, 0.82, 0.2);
    anchor(name, g, 0, 1.6, 0);
    if (i === 3) {
      const h = y - 35;
      box(g, 0.06, h, 0.06, C.brass, 0, -h / 2, 1.65);
      cyl(g, 0.38, 0.02, 1, 12, C.brass, 0, -h, 1.65);
      anchor("plumb", g, 0, -h, 1.65);
    }
  });
  for (let i = 0; i < 4; i++)
    panel(
      mast,
      [
        [0, 0],
        [-2.8, 0.24],
        [-1.95, -0.56],
        [-2.75, -0.94],
        [0, -0.7],
      ],
      0.06,
      [C.bone, C.mustard, C.oxide, C.teal][i],
      2.1,
      64.8 - i * 0.98,
      0.1,
    );
  box(mast, 1.2, 1.7, 1, C.tealD, 1, 35.6, 0.4);
  anchor("locker", mast, 1, 36, 0.4);
  cyl(mast, 0.46, 0.39, 0.72, 10, C.win, 2.2, 65, 0);
}
export function finishRig(R, anchor) {
  const l = R.legs[1];
  for (const [k, name] of Object.entries({
    nats: "NATS",
    trowelHome: "Trowel pod",
    deckSvc: "Deck pod",
    seekSvc: "Seek pod",
    clickhouse: "ClickHouse",
    otel: "OpenTelemetry gateway",
    grafana: "Grafana",
    arcaneWorker: "Arcane agent",
  })) {
    const g = R.parts[k],
      side = g.userData.side;
    finishPod(g, name, side, k === "otel");
  }
  finishWorkerLeg(l);
  buildSocketProxy(group(R.parts.arcaneWorker, 0.6, 1.9, 0));

  const wb = R.parts.workbench;
  for (const [i, name] of ["Homebrew", "npm", "uv", "Boat"].entries()) {
    const g = group(wb, -12.8 + i * 5.6, 35.1, 7);
    beam(g, V(0, 0, 0), V(0, 1.1, 0.62), 0.13, 0.13, C.oxide);
    cyl(g, 0.3, 0.3, 0.65, 12, C.brass, 0, 1.1, 0.62).rotation.z = Math.PI / 2;
    box(g, 0.06, 0.82, 0.06, C.dark, 0, 0.7, 0.94);
    anchor(name, g, 0, 1.1, 0.61);
  }
}

export function finishPod(g, name, side, vents = false) {
  for (const m of g.children.filter(
    (o) => o.isMesh && !o.material.isMeshBasicMaterial,
  )) {
    const geom = m.geometry;
    if (geom.type === "BoxGeometry" || geom.type === "CylinderGeometry")
      markPlate(
        m,
        m.material.color.getStyle(),
        vents ? "vents" : "case",
      );
  }
  const tag = group(g, side * 1.19, 0.56, 0);
  tag.rotation.y = (side * Math.PI) / 2;
  box(tag, 1.48, 0.49, 0.13, C.dark, 0, 0, 0);
  badge(tag, name, 1.32, 0.32, 0, 0.015, 0.08);
  for (let i = 0; i < 4; i++)
    boss(
      tag,
      -0.64 + (i % 2) * 1.28,
      -0.19 + Math.floor(i / 2) * 0.38,
      0.08,
      0.057,
    );
  for (let i = 0; i < 4; i++)
    box(g, 0.12, 0.32, 0.09, C.brass, -0.49 + i * 0.32, 0.36, 1.04);
  tube(
    g,
    [
      [0, 0.34, 0],
      [side * 0.8, 0.35, 0.8],
      [side * 1.03, 0.05, 1.12],
      [side * 0.58, -0.31, 1.13],
    ],
    0.08,
    C.tealD,
  );
}

export function finishWorkerLeg(l) {
  for (const joint of [l.thigh, l.shin, l.foot]) {
    for (const m of joint.children.filter((m) => m.isMesh && !m.material.map)) {
      const g = m.geometry,
        p = g.parameters;
      if (
        g.type === "CylinderGeometry" ||
        (g.type === "BoxGeometry" && Math.max(p.width, p.height, p.depth) > 3)
      ) {
        markPlate(
          m,
          m.material.color.getStyle(),
          g.type === "CylinderGeometry" ? "case" : "rail",
        );
      }
    }
  }
  for (const side of [-1, 1]) {
    const g = group(l.thigh, side * 1.22, -0.18, 7.2);
    g.rotation.y = (side * Math.PI) / 2;
    panel(
      g,
      [
        [-6, -0.85],
        [5.9, -0.85],
        [6.45, 0.34],
        [4.9, 0.84],
        [-4.95, 0.84],
        [-6.4, 0.17],
      ],
      0.18,
      C.mustard,
    );
    for (let i = 0; i < 9; i++) {
      boss(g, -5.4 + i * 1.3, -0.55, 0.13, 0.13);
      if (i % 2) box(g, 0.5, 0.15, 0.06, C.oxideD, -5 + i * 1.2, 0.49, 0.14);
    }
    badge(g, l.def.n + "   " + l.def.name, 4.1, 0.69, 0, 0.06, 0.16, 0, C.mustard, C.dark);
  }
}

export function buildSocketProxy(proxy) {
  box(proxy, 0.58, 0.43, 0.5, C.dark, 0, 0, 0);
  boss(proxy, 0, 0.03, 0.27, 0.13);
}
