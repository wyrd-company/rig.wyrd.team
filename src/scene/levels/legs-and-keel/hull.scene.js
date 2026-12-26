import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, Path, Shape, ShapeGeometry, SphereGeometry, Vector2 } from "three";
import {
  C,
  M,
  V,
  add,
  beam,
  box,
  cyl,
  plate,
  put,
} from "../../../proof/primitives.js";
import { buildHead } from "../../../proof/finish.js";
import { outline } from "../../../proof/fittings.js";
import { surveyed } from "../../fittings.js";
import { bolts, hatch } from "../../shapes.js";
import { flat, group } from "../cabins/cast.js";
import { round, spun } from "./castings.js";
import { side } from "./housing.js";
import { buildLedges } from "./trunk.js";

function hullCourse(frame, height, depth, sx, sz, paint) {
  const rim = outline.map(([x, z]) => new Vector2(sx * x, sz * z));
  const shell = new ExtrudeGeometry(new Shape(rim), {
    depth,
    bevelEnabled: false,
  });
  shell.rotateX(Math.PI / 2);
  return add(frame, new Mesh(shell, M(paint)), 0, height, 0);
}

/** A row of flat bolts along a course, one every `apart` metres of each side. */
function boltRow(frame, y, sx, sz, apart) {
  for (const [i, [ax, az]] of outline.entries()) {
    const [bx, bz] = outline[(i + 1) % outline.length], a = V(sx * ax, y, sz * az), run = V(sx * bx, y, sz * bz).sub(a);
    const count = Math.round(run.length() / apart), points = Array.from({ length: count }, (_, k) => a.clone().addScaledVector(run, (k + 0.5) / count).toArray());
    bolts(frame, points, 0.22, C.brass, [run.z, 0, -run.x], { laid: true });
  }
}

// This frame is the keel's deck seat. The cabin level adds the surface
// and railings above it. The hanging ribs and pipes belong to the hull.
const keel = {
  anchor: V(0.3, -4.3, -4.19),
  fittings: {
    in: V(15, -0.8, 0),
    out: V(-14, -0.8, 0),
    mount: V(0, 0, 0),
    collector: V(0, -2, 5.6),
  },
  build({ frame, joint }) {
    buildLedges(frame);
    hullCourse(frame, 0, 2, 1, 1, C.bone).name = "hull";
    hullCourse(frame, -0.7, 0.7, 1.035, 1.06, C.oxide);
    boltRow(frame, -1.05, 1.035, 1.06, 2.2);
    box(frame, 15, 4.6, 8.4, C.tealD, 0.5, -4.3, 0);
    for (let x = -6; x <= 7; x += 2.2)
      box(frame, 0.35, 5, 8.8, C.teal, x, -4.3, 0);
    joint("underside", box(frame, 11, 1.6, 6.4, C.dark, 0.5, -7.2, 0));
    for (const side of [-1, 1]) {
      const run = group(frame, -1, -2.7, side * 5.6);
      run.rotation.z = Math.PI / 2;
      cyl(run, 0.35, 0.35, 19.6, 16, C.slate, 0, 0, 0);
      for (const end of [-10, 9.75]) spun(run, [[0, end], [0.44, end], [0.44, end + 0.25], [0, end + 0.25]], C.dark, 16);
      // Each clip hangs from the hull and goes under the pipe.
      for (const x of [-6.4, 0, 6.4]) box(frame, 0.34, 1.2, 0.94, C.dark, x - 1, -2.55, side * 5.6);
      const face = group(frame, 0, 0, side * 4.2);
      face.rotation.y = side < 0 ? Math.PI : 0;
      // One at each end of the name, between two ribs.
      for (const x of [-4.95, 6.5]) hatch(face, 1.1, 2.2, C.tealD, x * side, -4.4, 0);
      // The headless fitting survey needs the hull without a canvas atlas.
      if (typeof document !== "undefined")
        put(
          frame,
          plate("WYRD", 9, 2.6, { bg: C.tealD, fg: C.bone }),
          0.3,
          -4.3,
          side * 4.6,
          side < 0 ? Math.PI : 0,
        );
    }
  },
  // The same outline in few faces.
  shadow({ frame }) {
    buildLedges(frame);
    hullCourse(frame, 0, 2, 1, 1, C.bone);
    hullCourse(frame, -0.7, 0.7, 1.035, 1.06, C.oxide);
    box(frame, 15, 4.6, 8.4, C.tealD, 0.5, -4.3, 0);
    box(frame, 11, 1.6, 6.4, C.dark, 0.5, -7.2, 0);
    for (const side of [-1, 1]) cyl(frame, 0.4, 0.4, 20, 8, C.slate, -1, -2.7, side * 5.6).rotation.z = Math.PI / 2;
  },
};

const BALL = 3.3;
/** A thin seam from pole to pole, laid on the ball at `angle`. */
function seam(frame, angle) {
  const rows = 30, wide = 0.045, r = BALL + 0.012, position = [], normal = [], index = [];
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let i = 0; i <= rows; i++) {
    const down = Math.PI * i / rows, out = Math.sin(down), y = Math.cos(down);
    for (const side of [-wide, wide]) {
      position.push(r * out * c - side * s, r * y, r * out * s + side * c);
      normal.push(out * c, y, out * s);
    }
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  flat(add(frame, new Mesh(geometry, M(C.dark))));
}

const vault = {
  anchor: V(0, 0, 0),
  fittings: {
    in: V(0, 3.3, 0),
    out: V(0, 0, 3.5),
    mount: V(0, 4.7, 0),
    collector: V(-3.3, 0, 0),
  },
  build({ frame, joint }) {
    joint("sphere", add(frame, new Mesh(new SphereGeometry(BALL, 44, 30), M(C.brass))));
    const ring = add(frame, new Group());
    joint("ring", ring);
    cyl(ring, 3.42, 3.42, 0.7, 44, C.dark, 0, 0, 0);
    for (let i = 0; i < 4; i++) seam(frame, (i * 11 + 3) * 2 * Math.PI / 44);
    spun(frame, [[0, -3.42], [0.95, -3.42], [1.05, -3.3], [1.05, -3.05]], C.dark, 28);
    // The door. The credentials wire is held in the middle of its hub, and all
    // else is 8 cm clear of it.
    const door = group(frame);
    door.rotation.x = Math.PI / 2;
    spun(door, [[1.2, 2.9], [1.2, 3.52], [0.96, 3.52], [0.96, 3.4], [0, 3.4]], C.dark, 32);
    bolts(door, round(8, 1.08, 3.52), 0.13, C.brass, [0, 1, 0]);
    for (let i = 0; i < 3; i++) {
      const spoke = group(door);
      spoke.rotation.y = Math.PI / 6 + i * 2 * Math.PI / 3;
      box(spoke, 0.64, 0.12, 0.15, C.mustard, 0.65, 3.42, 0);
    }
    cyl(door, 0.37, 0.37, 0.27, 16, C.mustard, 0, 3.415, 0);
    cyl(frame, 0.5, 0.5, 2.2, 16, C.dark, 0, 3.6, 0);
    // The ring projects only 12 cm beyond the brass. Give each foot a
    // lug flush with its top, wide enough for the whole shoe.
    let n = 0;
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const yaw = Math.atan2(x, z);
        box(ring, 0.94, 0.5, 0.7, C.dark, x * 2.6, 0.1, z * 2.6).rotation.y = yaw;
        const support = add(frame, new Group());
        joint("support-" + ++n, support);
        box(support, 0.76, 0.22, 0.54, C.slate, x * 2.6, 0.46, z * 2.6).rotation.y = yaw;
        const head = V(x * 3.15, 3.4, z * 2.9);
        beam(support, V(x * 2.6, 0.51, z * 2.6), head, 0.42, 0.36, C.dark);
        // What holds the ring to it goes in from the side.
        const out = Math.SQRT1_2 * 3.02;
        bolts(ring, [[x * (out + 0.62), 0.05, z * (out + 0.62)]], 0.26, C.brass, [x, 0, z]);
        joint("seat-" + n, support, head);
      }
    }
  },
  shadow({ frame }) {
    add(frame, new Mesh(new SphereGeometry(BALL, 20, 14), M(C.brass)));
    cyl(frame, 3.42, 3.42, 0.7, 20, C.dark, 0, 0, 0);
    cyl(frame, 1, 1, 0.4, 10, C.dark, 0, -3.22, 0);
    cyl(frame, 1.2, 1.2, 0.6, 12, C.dark, 0, 0, 3.25).rotation.x = Math.PI / 2;
    cyl(frame, 0.5, 0.5, 2.2, 8, C.dark, 0, 3.6, 0).name = "post";
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      box(frame, 0.94, 0.74, 0.7, C.dark, x * 2.6, 0.21, z * 2.6).rotation.y = Math.atan2(x, z);
      beam(frame, V(x * 2.6, 0.51, z * 2.6), V(x * 3.15, 3.4, z * 2.9), 0.42, 0.36, C.dark);
    }
  },
};

const ownerMarks = {
  anchor: V(0, 0, 0),
  fittings: {
    in: V(-2.6, 0, 0),
    out: V(2.6, 0, 0),
    mount: V(0, 0.3, 0),
    collector: V(0, -0.3, 0),
  },
  build({ frame }) {
    // On the face of the lower hull, which is 4 cm behind this frame.
    box(frame, 9, 1.2, 0.12, C.dark, 0, 0, 0);
    const face = side(frame, "-z", 0.06), sign = (geometry, x) => flat(put(face, new Mesh(geometry, M(C.bone)), x, 0, 0.012));
    const ring = new Shape().absarc(0, 0, 0.4, 0, 2 * Math.PI);
    ring.holes.push(new Path().absarc(0, 0, 0.23, 0, 2 * Math.PI, true));
    sign(new ShapeGeometry(ring, 12), -2.7);
    sign(new ShapeGeometry(new Shape([[-0.46, -0.4], [0.46, -0.4], [0, 0.4]].map(p => new Vector2(...p)))), 0);
    sign(new ShapeGeometry(new Shape([[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]].map(p => new Vector2(...p)))), 2.7);
    for (const x of [-4.25, 4.25]) bolts(face, [[x, -0.38, 0], [x, 0.38, 0]], 0.16, C.brass, [0, 0, 1], { laid: true });
  },
};

const xolotl = {
  fixedTo: "keel",
  anchor: "muzzle",
  fittings: { in: "cheek", out: "mouth", mount: V(0, 0, 0) },
  build({ frame, joint }) {
    const head = buildHead(frame);
    // The outer button of the cheek boss stays forward of the rising overlay deck.
    joint("cheek", head, V(-0.36, 0.2, -1.646));
    joint("muzzle", head, V(4.55, -0.08, 0));
    joint("mouth", head, V(4.683, -1.142, -0.789));
  },
};

export default function install({ include, defineBody, placePart }) {
  const bodies = {
    keel,
    "openbao-vault": vault,
    "owner-marks": ownerMarks,
    xolotl,
  };
  include((p) => Object.hasOwn(bodies, p.slug));
  for (const [slug, body] of Object.entries(bodies)) defineBody(slug, body);
  placePart("keel", surveyed(0, 22, 0));
  placePart("openbao-vault", surveyed(1, 10.6, 0));
  placePart("owner-marks", surveyed(0.5, 14.8, -3.24));
  placePart("xolotl", surveyed(16.2, 22, 0));
}
