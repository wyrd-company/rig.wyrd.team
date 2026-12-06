// The hanging workspace is a cutaway. The shell, slides and tools share the
// Rig's world space, paint atlas, ink passes and single-axis startup drives.
import * as T from "three";
import { V, C, WIRE, M, Bm, box, cyl, beam } from "./primitives.js";

const TAU = Math.PI * 2;
const quarter = Math.PI / 2;

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(parent, geometry, color, x, y, z) {
  const m = new T.Mesh(geometry, M(color));
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
function shape(points) {
  return new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
}
function casting(g, outline, depth, color, x = 0, y = 0, z = 0, bevel = 0.025) {
  const geometry = new T.ExtrudeGeometry(
    Array.isArray(outline) ? shape(outline) : outline,
    {
      depth,
      bevelEnabled: !!bevel,
      bevelSize: bevel,
      bevelThickness: bevel,
      steps: 1,
      bevelSegments: 1,
      curveSegments: 32,
    },
  );
  geometry.translate(0, 0, -depth / 2);
  return mesh(g, geometry, color, x, y, z);
}
// Flat sheared corners on a sheet; rolled radii are reserved for cast metal.
function sheet(g, w, h, d, cut, paint, x, y, z) {
  const a = w / 2,
    b = h / 2;
  return casting(
    g,
    [
      [-a + cut, -b],
      [a - cut, -b],
      [a, -b + cut],
      [a, b - cut],
      [a - cut, b],
      [-a + cut, b],
      [-a, b - cut],
      [-a, -b + cut],
    ],
    d,
    paint,
    x,
    y,
    z,
    0.012,
  );
}
function rod(g, a, b, radius, color, segments = 20) {
  const start = V(...a),
    end = V(...b);
  const v = end.sub(start);
  const m = cyl(g, radius, radius, v.length(), segments, color, 0, 0, 0);
  m.position.copy(start).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return m;
}
function pipe(g, points, radius, color, lit = false) {
  const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)));
  const m = mesh(
    g,
    new T.TubeGeometry(
      curve,
      Math.max(20, points.length * 7),
      radius,
      10,
      false,
    ),
    color,
    0,
    0,
    0,
  );
  if (lit) m.material = Bm(color);
  return m;
}
function turned(g, profile, color, x, y, z) {
  return mesh(
    g,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      64,
    ),
    color,
    x,
    y,
    z,
  );
}
function spindle(g, r, depth, color, x, y, z) {
  const m = cyl(g, r, r, depth, 48, color, x, y, z);
  m.rotation.x = quarter;
  return m;
}
function ring(g, r, wire, color, x, y, z) {
  return mesh(g, new T.TorusGeometry(r, wire, 10, 56), color, x, y, z);
}

// These inks occupy the existing scene atlas. There are no image requests.
// Keep the rivets, slots and wear in pigment so they never sprout a second rim.
const dies = new Map();
function pigment(kind, paint) {
  const key = kind + paint;
  if (dies.has(key)) return dies.get(key);
  const tile = document.createElement("canvas");
  tile.width = 384;
  tile.height = 192;
  const c = tile.getContext("2d");
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  function line(points, col, width = 3) {
    c.beginPath();
    for (const [i, [x, y]] of points.entries())
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
  }
  function rivet(x, y, r = 5) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = C.dark;
    c.fill();
    line(
      [
        [x - r * 0.55, y + r * 0.35],
        [x + r * 0.55, y - r * 0.35],
      ],
      C.bone2,
      2,
    );
  }
  rect(0, 0, 384, 192, paint);
  if (kind === "screen") {
    // Five input traces join one terminal. No simulated microtype.
    for (let i = 0; i < 5; i++) {
      const v = 40 + i * 26,
        end = 81 + i * 6;
      line(
        [
          [18, v],
          [84 + i * 8, v],
          [115 + i * 8, end],
          [184, end],
        ],
        C.tealD,
        4,
      );
      rect(8, v - 4, 9, 8, C.teal);
    }
    line(
      [
        [186, 96],
        [222, 96],
        [240, 62],
        [255, 116],
        [270, 87],
        [285, 96],
        [351, 96],
      ],
      C.oxideD,
      6,
    );
    rect(22, 164, 100, 4, C.brass);
    rect(316, 20, 46, 6, C.teal);
  } else if (kind === "dial") {
    c.save();
    c.translate(192, 96);
    c.scale(2, 1);
    for (let i = 0; i <= 12; i++) {
      const a = 2.39 + i * 0.385;
      line(
        [
          [Math.cos(a) * 66, Math.sin(a) * 66],
          [Math.cos(a) * (i % 3 ? 74 : 80), Math.sin(a) * (i % 3 ? 74 : 80)],
        ],
        C.dark,
        i % 3 ? 2 : 4,
      );
    }
    line(
      [
        [-8, 8],
        [38, -40],
      ],
      C.oxideD,
      6,
    );
    c.restore();
  } else if (kind === "timber") {
    for (const y of [42, 94, 144]) {
      line(
        [
          [0, y],
          [110, y - 2],
          [208, y + 1],
          [384, y],
        ],
        C.wood,
        4,
      );
      line(
        [
          [0, y + 4],
          [135, y + 2],
          [237, y + 6],
          [384, y + 4],
        ],
        C.bone2,
        2,
      );
    }
    for (const [x, y] of [
      [49, 24],
      [160, 74],
      [240, 121],
      [84, 164],
    ])
      line(
        [
          [x, y],
          [x + 32, y - 2],
          [x + 49, y - 6],
          [x + 67, y - 2],
          [x + 90, y - 3],
        ],
        C.wood,
        2,
      );
  } else {
    line(
      [
        [7, 150],
        [7, 33],
        [30, 10],
        [302, 10],
      ],
      C.bone2,
      2.6,
    );
    line(
      [
        [12, 173],
        [333, 173],
        [370, 138],
        [370, 33],
      ],
      C.tealD,
      3,
    );
    if (kind === "louvres")
      for (let i = 0; i < 7; i++) {
        const x = 94 + i * 25;
        line(
          [
            [x - 7, 122],
            [x + 5, 76],
            [x + 14, 70],
          ],
          C.dark,
          9,
        );
        line(
          [
            [x + 1, 124],
            [x + 14, 78],
          ],
          C.bone2,
          3,
        );
      }
    if (kind === "lid")
      for (const x of [54, 132, 250, 327]) {
        line(
          [
            [x, 0],
            [x, 36],
            [x + 15, 60],
            [x + 15, 143],
            [x + 7, 163],
            [x + 7, 192],
          ],
          C.tealD,
          5,
        );
        line(
          [
            [x + 5, 0],
            [x + 5, 34],
            [x + 20, 57],
            [x + 20, 116],
          ],
          C.bone2,
          2,
        );
      }
    for (const [x, y] of [
      [26, 28],
      [354, 29],
      [25, 152],
      [342, 158],
    ])
      rivet(x, y);
    for (const [x, y] of [
      [54, 12],
      [100, 165],
      [295, 12],
    ])
      line(
        [
          [x, y],
          [x + 8, y - 2],
          [x + 18, y],
        ],
        C.bone2,
        2,
      );
  }
  const map = new T.CanvasTexture(tile);
  dies.set(key, map);
  return map;
}
function decal(g, kind, color, w, h, x, y, z, lit = false) {
  const m = mesh(g, new T.PlaneGeometry(w, h), color, x, y, z);
  m.material = (lit ? Bm(color) : M(color)).clone();
  m.material.map = pigment(kind, color);
  m.userData.plate = true;
  return m;
}
// Closed circular face for pressure and oil gauges. The dial die stays inside the bezel.
function gauge(g, r, x, y, z) {
  spindle(g, r, 0.055, C.brass, x, y, z);
  const m = mesh(
    g,
    new T.CircleGeometry(r * 0.82, 48),
    C.bone,
    x,
    y,
    z + 0.032,
  );
  m.material = M(C.bone).clone();
  m.material.map = pigment("dial", C.bone);
  m.userData.plate = true;
}
function key(g, x, y, z, style = 0) {
  if (style === 1) {
    const bow = ring(g, 0.104, 0.032, C.brass, x, y + 0.08, z);
    bow.scale.x = 0.78;
    bow.rotation.z = Math.PI / 4;
  } else {
    ring(g, 0.094, 0.031, C.brass, x, y + 0.08, z).scale.x =
      style === 2 ? 1.25 : 1;
  }
  box(g, 0.044, 0.29, 0.046, C.brass, x, y - 0.13, z);
  box(g, 0.115, 0.055, 0.046, C.brass, x + 0.035, y - 0.24, z);
  if (style !== 2) box(g, 0.083, 0.043, 0.046, C.brass, x + 0.02, y - 0.16, z);
}
function feet(g, w, d, col = C.dark) {
  for (const x of [-w / 2, w / 2])
    sheet(g, 0.24, 0.17, d, 0.045, col, x, 0.09, 0);
}
function setup(g) {
  // The fitter's tall corner tower, low drawer bank and a separate arched door.
  feet(g, 1.15, 0.78);
  sheet(g, 1.35, 1.73, 0.76, 0.13, C.oxideD, -0.18, 0.98, 0);
  sheet(g, 0.59, 2.2, 0.72, 0.105, C.tealD, 0.29, 1.18, -0.015);
  sheet(g, 0.48, 1.93, 0.05, 0.07, C.teal, 0.29, 1.18, 0.38);
  decal(g, "louvres", C.teal, 0.4, 0.62, 0.29, 1.82, 0.425);
  box(g, 0.09, 0.26, 0.11, C.brass, 0.43, 1.05, 0.43);
  sheet(g, 0.84, 0.4, 0.82, 0.1, C.bone, -0.42, 1.77, -0.01);
  gauge(g, 0.15, -0.42, 1.78, 0.44);
  for (let i = 0; i < 4; i++) {
    const y = 0.42 + i * 0.316;
    const z = i === 3 ? 0.66 : 0.41;
    if (i === 3) {
      box(g, 0.69, 0.055, 0.37, C.wood, -0.43, y - 0.06, 0.52);
      for (const x of [-0.76, -0.1])
        box(g, 0.04, 0.17, 0.37, C.oxideD, x, y, 0.52);
    }
    sheet(g, 0.77, 0.27, 0.1, 0.035, C.oxide, -0.43, y, z);
    rod(
      g,
      [-0.6, y + 0.025, z + 0.08],
      [-0.28, y + 0.025, z + 0.08],
      0.035,
      C.brass,
    );
  }
  // SSH hatch with a deadbolt below the locker.
  sheet(g, 0.49, 0.42, 0.12, 0.05, C.slate, 0.29, 0.38, 0.44);
  box(g, 0.29, 0.066, 0.08, C.brass, 0.3, 0.38, 0.54);
  const door = group(g, -1.24, 0, -0.14);
  const arch = new T.Shape();
  arch.moveTo(-0.42, 0.08);
  arch.lineTo(0.42, 0.08);
  arch.lineTo(0.42, 1.58);
  arch.absarc(0, 1.58, 0.42, 0, Math.PI);
  arch.closePath();
  casting(door, arch, 0.18, C.bone, 0, 0, 0);
  const inset = casting(door, arch, 0.06, C.tealD, 0, 0.07, 0.12);
  inset.scale.set(0.83, 0.88, 1);
  ring(door, 0.14, 0.03, C.brass, 0, 1.4, 0.19);
  spindle(door, 0.112, 0.025, C.win, 0, 1.4, 0.19).material = Bm(C.win);
  sheet(door, 0.24, 0.32, 0.06, 0.03, C.brass, 0.19, 0.77, 0.19);
  spindle(door, 0.047, 0.04, C.dark, 0.19, 0.8, 0.24);
  spindle(door, 0.13, 0.11, C.dark, 0, 1.99, 0.06);
  spindle(door, 0.106, 0.032, WIRE.ingress, 0, 1.99, 0.135).material = Bm(
    WIRE.ingress,
  );
  box(g, 0.66, 0.17, 0.12, C.wood, -0.42, 2.25, 0.39);
  for (let i = 0; i < 3; i++) key(g, -0.66 + i * 0.23, 2.25, 0.5, i);
  pipe(
    door,
    [
      [0.12, 0.1, 0.08],
      [-0.17, -0.19, 0.31],
      [-0.51, -0.48, 0.38],
      [-0.92, -1.06, 0.42],
      [-1.05, -1.68, 0.49],
      [-0.98, -2.08, 0.56],
    ],
    0.069,
    WIRE.telemetry,
    true,
  );
  const plug = group(door, -0.98, -2.08, 0.56);
  plug.rotation.z = 0.16;
  cyl(plug, 0.102, 0.115, 0.21, 36, C.dark, 0, -0.07, 0);
  cyl(plug, 0.083, 0.083, 0.17, 36, C.brass, 0, -0.23, 0);
  for (const x of [-0.048, 0.048])
    cyl(plug, 0.02, 0.02, 0.11, 16, C.bone, x, -0.36, 0);
}
function sessions(g) {
  for (const x of [-1.03, 1.03]) {
    const side = casting(
      g,
      [
        [-0.18, 0.05],
        [0.17, 0.05],
        [0.08, 0.55],
        [-0.16, 0.65],
      ],
      0.84,
      C.tealD,
      x,
      0,
      0,
    );
    side.rotation.z = x < 0 ? -0.06 : 0.06;
  }
  sheet(g, 2.9, 0.32, 1.0, 0.13, C.teal, 0, 0.7, 0);
  decal(g, "louvres", C.teal, 1.15, 0.2, 0, 0.71, 0.52);
  const screen = group(g, 0, 0.82, -0.33);
  screen.rotation.x = -0.09;
  sheet(screen, 1.94, 1.03, 0.28, 0.12, C.bone, 0, 0.57, 0);
  sheet(screen, 1.73, 0.82, 0.05, 0.08, C.dark, 0, 0.57, 0.17);
  decal(screen, "screen", C.win, 1.54, 0.62, 0, 0.57, 0.218, true);
  const hoods = [
    [
      [-0.16, 0],
      [-0.16, 0.19],
      [-0.08, 0.29],
      [0.11, 0.27],
      [0.17, 0.18],
      [0.14, 0],
    ],
    [
      [-0.16, 0],
      [-0.19, 0.16],
      [-0.1, 0.34],
      [0, 0.24],
      [0.12, 0.34],
      [0.18, 0.12],
      [0.13, 0],
    ],
    [
      [-0.15, 0],
      [-0.18, 0.12],
      [-0.1, 0.24],
      [0.16, 0.3],
      [0.13, 0.18],
      [0.18, 0.12],
      [0.13, 0],
    ],
    [
      [-0.14, 0],
      [-0.17, 0.19],
      [0.01, 0.36],
      [0.17, 0.19],
      [0.14, 0],
    ],
    [
      [-0.15, 0],
      [-0.19, 0.19],
      [-0.12, 0.31],
      [0.09, 0.31],
      [0.17, 0.25],
      [0.19, 0.16],
      [0.12, 0],
    ],
  ];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.48;
    cyl(g, 0.106, 0.13, 0.25, 20, C.dark, x, 0.32, 0.72);
    sheet(g, 0.35, 0.12, 0.36, 0.04, C.wood, x, 0.49, 0.7);
    const hood = casting(
      g,
      hoods[i],
      0.23,
      [C.slate, C.bone, C.oxide, C.teal, C.mustard][i],
      x,
      0.56,
      0.78,
      0.015,
    );
    box(hood, 0.24, 0.055, 0.03, C.dark, 0, 0.145, 0.125);
  }
  pipe(
    g,
    [
      [-1.22, 0.64, 0],
      [-1.5, 0.58, 0.1],
      [-1.66, 0.36, 0.1],
      [-1.75, 0.32, 0.38],
      [-1.75, 0.34, 0.9],
    ],
    0.053,
    WIRE["model-exchanges"],
    true,
  );
}
function wheel(g, r, teeth, spokes, color, x, y, z) {
  const s = new T.Shape();
  if (teeth) {
    const pts = [];
    for (let i = 0; i < teeth; i++)
      for (const [d, k] of [
        [0, 0.86],
        [0.18, 0.86],
        [0.28, 1],
        [0.66, 1],
        [0.76, 0.86],
      ]) {
        const a = (TAU * (i + d)) / teeth;
        pts.push(new T.Vector2(r * k * Math.cos(a), r * k * Math.sin(a)));
      }
    s.setFromPoints(pts);
    s.closePath();
  } else s.absarc(0, 0, r, 0, TAU);
  for (let i = 0; i < spokes; i++) {
    const a = (TAU * i) / spokes + 0.15,
      b = (TAU * (i + 1)) / spokes - 0.15;
    const p = new T.Path(),
      outer = r * (teeth ? 0.7 : 0.79),
      inner = r * 0.31;
    p.absarc(0, 0, outer, a, b);
    p.lineTo(inner * Math.cos(b - 0.24), inner * Math.sin(b - 0.24));
    p.absarc(0, 0, inner, b - 0.24, a - 0.02, true);
    p.closePath();
    s.holes.push(p);
  }
  casting(g, s, 0.14, color, x, y, z, 0.018);
  spindle(g, r * 0.22, 0.23, C.dark, x, y, z + 0.04);
  spindle(g, r * 0.12, 0.13, C.brass, x, y, z + 0.17);
}
function clockwork(g) {
  const foot = [
    [-0.75, 0.08],
    [0.68, 0.08],
    [0.53, 0.27],
    [0.28, 0.34],
    [0.15, 1.2],
    [-0.14, 1.2],
    [-0.31, 0.34],
    [-0.58, 0.28],
  ];
  casting(g, foot, 0.66, C.tealD, 0, 0, -0.09, 0.04);
  wheel(g, 0.85, 15, 5, C.mustard, -0.07, 1.05, 0.35);
  // Trowel's spun bowl is open, with a folded lip and a feed horn.
  const dish = group(g, 0.52, 2.05, -0.22);
  cyl(g, 0.065, 0.105, 1.72, 32, C.bone, 0.52, 1.19, -0.22);
  cyl(g, 0.135, 0.135, 0.18, 36, WIRE.events, 0.52, 1.92, -0.22).material = Bm(
    WIRE.events,
  );
  dish.rotation.z = -0.67;
  dish.rotation.x = 0.53;
  turned(
    dish,
    [
      [0.02, 0],
      [0.17, 0.025],
      [0.32, 0.09],
      [0.47, 0.2],
      [0.56, 0.31],
      [0.56, 0.35],
      [0.52, 0.33],
      [0.43, 0.23],
      [0.29, 0.145],
      [0.13, 0.098],
      [0, 0.095],
    ],
    C.bone,
    0,
    0,
    0,
  );
  rod(dish, [0, 0.1, 0], [0, 0.46, 0], 0.036, C.brass);
  cyl(dish, 0.08, 0.05, 0.11, 24, C.tealD, 0, 0.47, 0);
  // Collector funnel empties into the Vector manifold.
  turned(
    g,
    [
      [0.13, 0],
      [0.12, 0.2],
      [0.3, 0.51],
      [0.32, 0.54],
      [0.32, 0.58],
      [0.27, 0.57],
      [0.09, 0.23],
      [0.08, 0.04],
    ],
    C.bone,
    -0.94,
    0.52,
    -0.13,
  );
  for (const h of [0.32, 0.48, 0.64]) {
    pipe(
      g,
      [
        [-1.03, h, -0.1],
        [-1.13, h, 0.03],
        [-1.1, h, 0.2],
        [-0.87, h, 0.28],
        [-0.7, h, 0.28],
      ],
      0.044,
      C.brass,
    );
  }
  cyl(g, 0.095, 0.095, 0.6, 32, C.teal, -0.97, 0.46, -0.12);
}
function toolchains(g) {
  // Two horizontal pressure vessels on a cast saddle, their axes visible
  // through the space between them. The capped header runs across the saddle.
  const saddle = [
    [-1.09, 0.08],
    [1.08, 0.08],
    [1.13, 0.32],
    [0.9, 0.62],
    [0.63, 0.4],
    [-0.65, 0.4],
    [-0.91, 0.62],
    [-1.13, 0.32],
  ];
  for (const z of [-0.43, 0.48])
    casting(g, saddle, 0.16, C.oxideD, 0, 0, z, 0.023);
  for (const [i, x] of [-0.62, 0.6].entries()) {
    const tank = group(g, x, 0.7, i ? 0.06 : 0);
    tank.rotation.y = -0.34;
    const r = i ? 0.41 : 0.47,
      col = i ? C.teal : C.bone;
    const profile = [
      [0, -0.86],
      [0.48, -0.83],
      [0.77, -0.77],
      [0.94, -0.64],
      [1, -0.49],
      [1, 0.5],
      [0.95, 0.64],
      [0.8, 0.74],
      [0.55, 0.81],
      [0.3, 0.84],
      [0, 0.85],
    ];
    turned(
      tank,
      profile.map(([k, y]) => [r * k, y]),
      col,
      0,
      0,
      0,
    ).rotation.x = quarter;
    for (const z of [-0.4, 0.4]) {
      spindle(tank, r + 0.023, 0.105, C.brass, 0, 0, z);
    }
    spindle(tank, r * 0.41, 0.06, C.tealD, 0, 0, 0.82);
    gauge(tank, r * 0.31, 0, 0, 0.868);
    cyl(tank, 0.1, 0.11, 0.16, 32, C.dark, 0, r + 0.05, -0.26);
    cyl(tank, 0.12, 0.12, 0.05, 32, C.brass, 0, r + 0.15, -0.26);
  }
  rod(g, [-0.99, 0.21, 0.88], [0.99, 0.21, 0.88], 0.073, C.tealD);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.275;
    cyl(g, 0.067, 0.079, 0.17, 24, C.tealD, x, 0.29, 0.88);
    cyl(g, 0.092, 0.092, 0.067, 8, C.brass, x, 0.4, 0.88);
  }
}
function engine(g) {
  feet(g, 1.9, 1.06);
  sheet(g, 2.36, 0.2, 1.12, 0.09, C.slate, 0, 0.23, 0);
  // Empty bolt pattern at the end of the bed, beside enclosure and PTO.
  for (const z of [-0.32, 0.3]) {
    const hole = cyl(g, 0.066, 0.066, 0.012, 24, C.dark, 0.99, 0.34, z);
    hole.userData.plate = true;
  }
  const body = casting(
    g,
    [
      [-0.75, 0],
      [0.67, 0],
      [0.74, 0.28],
      [0.43, 0.64],
      [0.2, 0.76],
      [-0.52, 0.73],
      [-0.82, 0.47],
    ],
    0.73,
    C.oxide,
    -0.08,
    0.35,
    -0.05,
    0.05,
  );
  decal(body, "louvres", C.oxide, 0.54, 0.45, -0.38, 0.39, 0.42);
  const block = group(g, -0.32, 1.03, -0.1);
  block.rotation.z = 0.22;
  sheet(block, 0.9, 0.53, 0.6, 0.1, C.bone, 0, 0.2, 0);
  for (const y of [0.04, 0.17, 0.3])
    box(block, 0.87, 0.045, 0.67, C.slate, 0, y, 0);
  pipe(
    g,
    [
      [-0.65, 1.4, -0.06],
      [-0.8, 1.5, -0.15],
      [-0.85, 1.75, -0.16],
      [-0.99, 1.8, -0.15],
    ],
    0.09,
    C.tealD,
  );
  wheel(g, 0.61, 0, 4, C.bone, 0.52, 1.0, 0.52);
  rod(g, [0.26, 0.76, 0], [1.45, 0.76, 0], 0.11, C.brass);
  // Section through the workspace wall with a stuffing box around the shaft.
  const wall = sheet(g, 0.44, 0.67, 0.065, 0.075, C.bone2, 1.17, 0.65, 0);
  wall.rotation.y = quarter;
  spindle(wall, 0.19, 0.11, C.slate, 0, 0.11, 0.07);
  ring(wall, 0.12, 0.029, C.brass, 0, 0.11, 0.145);
  const bearing = sheet(g, 0.22, 0.5, 0.47, 0.06, C.teal, 0.84, 0.58, 0);
  bearing.rotation.y = 0.08;
  cyl(g, 0.21, 0.21, 0.13, 48, C.tealD, 1.28, 0.76, 0).rotation.z = quarter;
}
function workbench(g) {
  for (const x of [-0.7, 0.71]) {
    const side = casting(
      g,
      [
        [-0.14, 0],
        [0.16, 0],
        [0.1, 0.68],
        [-0.08, 0.68],
      ],
      0.65,
      C.tealD,
      x,
      0,
      0,
    );
    side.rotation.z = x < 0 ? -0.1 : 0.1;
  }
  box(g, 1.5, 0.1, 0.12, C.brass, 0, 0.27, -0.22);
  sheet(g, 1.97, 0.22, 0.88, 0.065, C.wood, 0, 0.78, 0);
  box(g, 1.82, 0.046, 0.84, C.bone2, 0, 0.92, 0);
  const vice = group(g, -0.32, 0.96, 0.1);
  casting(
    vice,
    [
      [-0.46, 0],
      [0.42, 0],
      [0.4, 0.16],
      [0.2, 0.2],
      [0.16, 0.42],
      [-0.03, 0.42],
      [-0.05, 0.2],
      [-0.43, 0.14],
    ],
    0.37,
    C.oxide,
    0,
    0,
    0,
  );
  sheet(vice, 0.21, 0.3, 0.38, 0.04, C.oxide, -0.36, 0.26, 0);
  for (const x of [-0.36, 0.07])
    box(vice, 0.24, 0.06, 0.43, C.slate, x, 0.46, 0.0);
  rod(vice, [-0.63, 0.2, 0], [-0.16, 0.2, 0], 0.061, C.brass);
  rod(vice, [-0.61, 0.02, 0.07], [-0.61, 0.39, -0.07], 0.033, C.bone);
  // Riveted gooseneck with an open forged hook, not a pole ending in a dot.
  casting(
    g,
    [
      [0.53, 0.9],
      [0.85, 0.9],
      [0.77, 1.09],
      [0.77, 1.89],
      [0.55, 2.16],
      [-0.12, 2.16],
      [-0.24, 2.05],
      [0.46, 1.99],
      [0.57, 1.82],
    ],
    0.15,
    C.brass,
    0,
    0,
    -0.25,
  );
  spindle(g, 0.11, 0.2, C.slate, 0.63, 1.95, -0.23);
  pipe(
    g,
    [
      [-0.16, 2.1, -0.25],
      [-0.17, 1.91, -0.25],
      [-0.26, 1.79, -0.25],
      [-0.41, 1.85, -0.25],
      [-0.4, 1.98, -0.25],
    ],
    0.043,
    C.dark,
  );
}
const builders = [setup, sessions, clockwork, toolchains, engine, workbench];
const machineNames = [
  "Setup and access",
  "Agent sessions",
  "Workflows and events",
  "Toolchains",
  "Docker",
  "Local build",
];
function buildCabinMachine(index) {
  const g = new T.Group();
  g.name = machineNames[index];
  builders[index](g);
  return g;
}

function crate(g, kind, w) {
  const paint = [C.bone2, C.oxide, C.tealD, C.slate][kind];
  const h = [0.76, 0.93, 0.66, 0.83][kind];
  if (kind === 2) {
    // An open stillage for the host-wide stores, with daylight between its rails.
    for (const x of [-w * 0.46, w * 0.46])
      for (const z of [-0.48, 0.48])
        box(g, 0.086, h + 0.09, 0.086, C.tealD, x, 0, z);
    for (const y of [-h / 2, 0, h / 2]) {
      for (const z of [-0.5, 0.5]) box(g, w, 0.067, 0.085, C.teal, 0, y, z);
      for (const x of [-w * 0.46, w * 0.46])
        box(g, 0.085, 0.067, 1.02, C.tealD, x, y, 0);
    }
    for (const x of [-0.4, 0, 0.4])
      spindle(g, 0.15, 0.77, C.bone2, x, -0.13, -0.04);
  } else if (kind === 3) {
    const bin = casting(
      g,
      [
        [-w * 0.44, -h / 2],
        [w * 0.44, -h / 2],
        [w * 0.5, h * 0.28],
        [w * 0.4, h * 0.39],
        [-w * 0.46, h * 0.39],
      ],
      1.04,
      paint,
      0,
      0,
      0,
      0.04,
    );
    decal(bin, "case", paint, w * 0.8, h * 0.58, 0, -0.065, 0.565);
    for (let i = 0; i < 3; i++)
      sheet(
        g,
        w * (0.72 + i * 0.045),
        0.28,
        0.14,
        0.035,
        [C.bone, C.bone2, C.wood][i],
        0,
        h * 0.35 + i * 0.055,
        0.26 - i * 0.26,
      );
  } else {
    sheet(g, w, h, 1.13, 0.1, paint, 0, 0, 0);
    decal(
      g,
      kind === 0 ? "timber" : "case",
      paint,
      w - 0.15,
      h - 0.13,
      0,
      0,
      0.584,
    );
    sheet(g, w + 0.06, 0.12, 1.17, 0.04, C.wood, 0, h / 2 + 0.025, 0);
  }
  for (const s of [-1, 1]) {
    box(
      g,
      0.09,
      h + 0.09,
      1.17,
      kind === 1 ? C.bone2 : C.brass,
      s * w * 0.34,
      0,
      0,
    );
    // The ends of the sling remain with the crate when it lowers.
    rod(
      g,
      [s * w * 0.38, h / 2, 0.42],
      [s * w * 0.48, h / 2 + 0.49, 0.24],
      0.031,
      C.dark,
    );
    rod(
      g,
      [s * w * 0.38, h / 2, -0.42],
      [s * w * 0.48, h / 2 + 0.49, 0.24],
      0.031,
      C.dark,
    );
  }
  if (kind === 0)
    beam(
      g,
      V(-w * 0.42, -0.26, 0.62),
      V(w * 0.42, 0.26, 0.62),
      0.09,
      0.07,
      C.wood,
    );
  if (kind === 1) sheet(g, 0.36, 0.25, 0.095, 0.035, C.brass, 0, 0.25, 0.62);
  if (kind === 2)
    for (const x of [-0.36, 0.36]) ring(g, 0.092, 0.025, C.bone, x, 0.2, 0.63);
  if (kind === 0) {
    const tag = sheet(
      g,
      0.32,
      0.24,
      0.045,
      0.055,
      C.bone,
      w * 0.17,
      0.07,
      0.64,
    );
    tag.rotation.z = -0.22;
    ring(g, 0.052, 0.015, C.brass, w * 0.1, 0.2, 0.66);
  }
}
function canopy(g) {
  // Rounded railway-car roof, folded from a single flanged sheet. The
  // soffit, fascia and end caps are all visible on the climb beneath it.
  const cross = new T.Shape();
  cross.moveTo(-1.44, -0.62);
  cross.lineTo(-1.51, -0.28);
  cross.quadraticCurveTo(-1.45, 0.3, -0.92, 0.45);
  cross.quadraticCurveTo(0, 0.69, 0.92, 0.45);
  cross.quadraticCurveTo(1.45, 0.3, 1.51, -0.28);
  cross.lineTo(1.44, -0.62);
  cross.lineTo(1.3, -0.62);
  cross.quadraticCurveTo(0.95, 0.24, 0, 0.35);
  cross.quadraticCurveTo(-0.95, 0.24, -1.3, -0.62);
  cross.closePath();
  const cover = casting(g, cross, 7.76, C.teal, 0, 0, 0, 0.035);
  cover.rotation.y = quarter;
  for (const x of [-3.83, -2.43, 0, 2.43, 3.83]) {
    const rib = casting(
      g,
      cross,
      0.088,
      Math.abs(x) > 3 ? C.bone2 : C.tealD,
      x,
      0.035,
      0,
      0.012,
    );
    rib.rotation.y = quarter;
  }
  for (const z of [-1.44, 1.44]) {
    sheet(g, 7.82, 0.71, 0.13, 0.13, C.tealD, 0, -0.43, z);
    for (const x of [-2.68, 0, 2.68]) {
      sheet(
        g,
        1.77,
        0.45,
        0.08,
        0.13,
        C.bone2,
        x,
        -0.4,
        z + Math.sign(z) * 0.085,
      );
      sheet(
        g,
        1.57,
        0.3,
        0.05,
        0.09,
        C.win,
        x,
        -0.4,
        z + Math.sign(z) * 0.145,
      ).material = Bm(C.win);
      for (const dx of [-0.41, 0.35])
        box(
          g,
          0.055,
          0.34,
          0.06,
          C.tealD,
          x + dx,
          -0.4,
          z + Math.sign(z) * 0.19,
        );
    }
    rod(g, [-3.74, -0.84, z], [3.74, -0.84, z], 0.054, C.brass);
  }
  // Roof cleat and incoming lantern line. The other lug takes the registry line.
  for (const z of [-1.517, 1.517]) {
    const sign = Math.sign(z);
    for (const x of [-3.52, -1.34, 1.34, 3.52]) {
      const mark = decal(
        g,
        "case",
        C.tealD,
        0.43,
        0.41,
        x,
        -0.43,
        z + sign * 0.009,
      );
      if (sign < 0) mark.rotation.y = Math.PI;
    }
  }
  const cleat = group(g, -2.83, 0.49, 0.26);
  for (const x of [-0.17, 0.17])
    cyl(cleat, 0.075, 0.105, 0.19, 24, C.brass, x, 0.08, 0);
  sheet(cleat, 0.7, 0.11, 0.13, 0.04, C.bone, 0, 0.19, 0);
  pipe(
    cleat,
    [
      [-0.55, 0.67, -0.32],
      [-0.37, 0.41, -0.24],
      [-0.17, 0.21, 0.01],
      [0.03, 0.15, 0.08],
      [0.21, 0.18, -0.02],
      [0.27, 0.24, 0.02],
    ],
    0.043,
    WIRE.skills,
    true,
  );
  ring(g, 0.13, 0.046, C.brass, 3.28, 0.59, 0.03);
  pipe(
    g,
    [
      [3.3, 0.61, 0.05],
      [3.42, 0.67, -0.01],
      [3.6, 0.76, -0.12],
      [3.73, 0.84, -0.23],
    ],
    0.027,
    C.dark,
  );
}
function underframe(g, anchor, R) {
  sheet(g, 7.79, 0.29, 2.99, 0.13, C.tealD, 0, 0, 0);
  decal(g, "case", C.teal, 7.29, 0.22, 0, 0, 1.512);
  for (const x of [-3.1, -1.52, 0, 1.52, 3.1]) {
    const tile = decal(g, "lid", C.bone2, 1.49, 2.67, x, 0.16, 0);
    tile.rotation.x = -quarter;
  }
  for (const z of [-1.37, 1.37])
    rod(g, [-3.78, -0.14, z], [3.78, -0.14, z], 0.065, C.brass);
  for (const x of [-3.68, 3.68]) {
    sheet(g, 0.28, 0.42, 2.92, 0.07, C.slate, x, -0.02, 0);
  }
  // The end cheeks are cut below the bearing line at the front of the
  // cutaway, with a return flange beside the exposed root sockets.
  for (const sign of [-1, 1]) {
    const cheek = casting(
      g,
      [
        [-1.38, 0],
        [1.38, 0],
        [1.38, 0.28],
        [0.83, 0.32],
        [-0.38, 1.43],
        [-1.25, 1.43],
        [-1.38, 1.28],
      ],
      0.09,
      C.tealD,
      sign * 3.76,
      0.14,
      0,
      0.026,
    );
    cheek.rotation.y = -quarter;
  }
  // The three ownership ferrules at the workspace, playbook and home fittings.
  for (const [i, p] of [C.bone, C.oxide, C.teal].entries()) {
    spindle(g, 0.12, 0.1, C.dark, 2.39 + i * 0.31, 0.0, 1.52);
    spindle(g, 0.077, 0.055, p, 2.39 + i * 0.31, 0.0, 1.6);
  }
  sheet(g, 0.71, 0.64, 0.31, 0.1, C.tealD, -3.86, -0.17, 1.41);
  for (const [i, y] of [-0.04, -0.31].entries()) {
    const socket = group(g, -3.94, y, 1.62);
    socket.rotation.y = -0.5;
    const connector = group(socket);
    R.rootPlugs.push(connector);
    if (i === 0) anchor("hero:roots", connector, -0.64, -0.13, 1.0);
    anchor("hero:lead" + i, connector, -0.64, -0.13, 1 + i * 0.18);
    anchor("hero:socket" + i, socket, 0, 0, 0.13);
    spindle(socket, 0.16, 0.21, C.bone, 0, 0, 0);
    spindle(socket, 0.127, 0.055, WIRE.credentials, 0, 0, 0.13).material = Bm(
      WIRE.credentials,
    );
    spindle(socket, 0.084, 0.031, C.dark, 0, 0, 0.163);
    spindle(connector, 0.12, 0.24, C.brass, 0, 0, 0.3);
    pipe(
      connector,
      [
        [0, 0, 0.37],
        [-0.1, -0.02, 0.55],
        [-0.35, -0.04, 0.72],
        [-0.64, -0.13, 1 + i * 0.18],
      ],
      0.065,
      WIRE.credentials,
      true,
    );
  }
}
function stencil(g) {
  const frame = shape([
    [-0.6, -0.34],
    [0.46, -0.34],
    [0.6, -0.2],
    [0.6, 0.34],
    [-0.6, 0.34],
  ]);
  for (const [x, w, h] of [
    [-0.34, 0.16, 0.34],
    [-0.07, 0.18, 0.23],
    [0.23, 0.23, 0.15],
  ]) {
    const cut = new T.Path();
    cut.moveTo(x - w / 2, -h / 2);
    cut.lineTo(x + w / 2, -h / 2);
    cut.lineTo(x + w / 2, h / 2);
    cut.lineTo(x - w / 2, h / 2);
    cut.closePath();
    frame.holes.push(cut);
  }
  casting(g, frame, 0.055, C.mustard, 0, 0, 0, 0.012);
  rod(g, [-0.59, -0.35, 0], [0.46, -0.35, 0], 0.035, C.bone);
}
export function buildCabin(R, anchor) {
  const hero = R.hero;
  // Keep the proof's pre-registered transform roots: the crane cables,
  // startup drives and projection code all retain references to them.
  for (const g of R.heroParts) {
    g.traverse((o) => {
      o.geometry?.dispose();
      if (o.userData.plate) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    g.clear();
  }
  hero.rotation.y = 1.53;
  const active = [];
  function slide(id, home, travel) {
    const k = "hero:" + id;
    const g = R.parts[k] ?? group(hero);
    R.parts[k] = g;
    g.userData.home = V(...home);
    g.position.copy(g.userData.home);
    g.userData.ex = V(...travel);
    active.push(g);
    return g;
  }
  const base = slide("shell", [0, 0, 0], [0, 0, 0]);
  R.rootPlugs = [];
  underframe(base, anchor, R);
  const lid = slide("roof", [0, 2.69, 0], [0, 3.89, 0]);
  canopy(lid);
  anchor("hero:top", lid, 0, 0.57, 0);
  anchor("hero:shell", base, 0, 0.1, 1.48);
  anchor("hero:registry-feed", lid, 3.73, 0.84, -0.23);
  anchor("hero:registry", lid, 3.28, 0.6, 0.03);
  anchor("hero:skills", lid, -2.83, 0.69, 0.26);
  R.dyn.push({
    kind: "rope",
    a: R.anchors.mastTop,
    b: () => lid.localToWorld(V(-3.38, 1.16, -0.06)),
  });

  const machines = [
    // The tall machines occupy the back rank. The shorter units come
    // forward on side rails, leaving a clear sight line to the upper tier.
    ["ansible", [-2.38, 0.25, -0.61], [0, 2.12, 0], [-1.6, 1.5, 0.06]],
    ["t3", [-0.06, 0.27, -0.4], [0, 2.3, 0], [0, 1.91, -0.35]],
    ["dagu", [3.38, 0.27, -0.65], [0, 2.31, 0], [0.83, 1.4, 0.47]],
    ["tanks", [-2.89, 0.22, -0.09], [0, 0, 0.97], [-1.06, 1.05, 0.3]],
    ["engine", [0, 0.23, -0.18], [0, 0, 1.04], [0.49, 1.55, 0.59]],
    ["bench", [2.07, 0.23, 0.84], [1.52, 0, 0], [1.0, 0.91, 0.3]],
  ];
  const groups = machines.map(([id, home, travel, point], i) => {
    const root = slide(id, home, travel);
    const machine = buildCabinMachine(i);
    root.add(machine);
    machine.rotation.y = [0.06, -0.12, -0.18, 0.08, -0.19, 0.16][i];
    anchor("featureGroup" + i, machine, ...point);
    if (i === 1 || i === 4)
      anchor(
        "approach" + i,
        machine,
        point[0] + (i === 4 ? 0.62 : 0),
        point[1] + (i === 1 ? 0.77 : 1.08),
        point[2],
      );
    return root;
  });
  anchor("hero:caddy", groups[0].children[0], -1.24, 1.99, -0.005);
  anchor("hero:telemetry", groups[0].children[0], -2.16, -2.46, 0.42);
  anchor("hero:trowel", groups[2].children[0], 0.52, 1.92, -0.22);
  anchor("hero:model-exchanges", groups[1].children[0], -1.75, 0.34, 0.9);

  // The front shutter slides through the guides to become the rear lining.
  const shutter = slide("front", [0, 1.04, 1.46], [0, 0, -3.05]);
  sheet(shutter, 7.65, 1.54, 0.1, 0.18, C.teal, 0, 0, 0);
  for (const x of [-2.53, 0, 2.53]) {
    decal(shutter, "louvres", C.teal, 2.33, 1.25, x, 0, 0.066);
    sheet(shutter, 0.14, 1.36, 0.12, 0.05, C.bone2, x - 1.14, 0, 0.06);
  }
  // The upper slides locate on the back beam. The bright collars mark
  // the bearing surfaces where the telescoping posts emerge.
  for (const x of [-2.38, -0.06, 3.38]) {
    box(base, 0.14, 1.06, 0.18, C.tealD, x, 0.67, -0.93);
    box(base, 0.094, 1.24, 0.11, C.brass, x, 1.6, -0.93);
    box(base, 0.2, 0.13, 0.25, C.bone2, x, 1.12, -0.93);
  }
  for (const [i, rail] of groups.slice(0, 3).entries()) {
    sheet(
      rail,
      i === 0 ? 2.13 : 2.32,
      0.12,
      1.03,
      0.04,
      C.tealD,
      i === 0 ? -0.39 : 0,
      -0.04,
      0.04,
    );
  }
  R.define = group(hero, 1.7, -0.06, 0);
  // The Define drive moves along Z. Offset the die inside its carriage
  // because the shared drive writes that coordinate in absolute metres.
  const die = group(R.define, 0, 0, 3.44);
  stencil(die);
  die.scale.setScalar(1.08);
  R.provision = group(hero, -3.45, 2.8, 1.52);
  const ward = group(R.provision, 0, -3.78, 0.25);
  ward.scale.setScalar(2.75);
  ward.rotation.z = Math.PI;
  key(ward, 0, 0, 0, 2);
  const bind = sheet(base, 0.36, 0.25, 0.26, 0.05, C.bone, -3.45, 0.73, 1.77);
  box(bind, 0.12, 0.05, 0.03, C.dark, 0, 0, 0.15);

  for (const [i, [name, x, w]] of [
    ["workspace", -2.93, 1.62],
    ["state", -0.98, 1.44],
    ["shared", 1.0, 1.54],
    ["repos", 2.98, 1.4],
  ].entries()) {
    const crateRoot = slide(
      "crate:" + name,
      [x, -0.53, 0],
      [0, -(0.81 + (i % 2) * 0.16), 0],
    );
    crate(crateRoot, i, w);
    anchor("hero:crate:" + name, crateRoot, 0, 0, 0.62);
    const slingHeight = [0.76, 0.93, 0.66, 0.83][i] / 2 + 0.49;
    for (const side of [-1, 1])
      R.dyn.push({
        kind: "rope",
        a: () => base.localToWorld(V(x + side * w * 0.48, -0.13, 0.24)),
        b: () => crateRoot.localToWorld(V(side * w * 0.48, slingHeight, 0.24)),
      });
  }
  for (const g of R.heroParts)
    if (!active.includes(g)) {
      g.removeFromParent();
      for (const [id, part] of Object.entries(R.parts))
        if (part === g) delete R.parts[id];
    }
  R.heroParts = active;
}
