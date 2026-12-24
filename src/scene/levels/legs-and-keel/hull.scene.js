import { ExtrudeGeometry, Group, Mesh, Shape, SphereGeometry, Vector2 } from "three";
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
    box(frame, 15, 4.6, 8.4, C.tealD, 0.5, -4.3, 0);
    for (let x = -6; x <= 7; x += 2.2)
      box(frame, 0.35, 5, 8.8, C.teal, x, -4.3, 0);
    joint("underside", box(frame, 11, 1.6, 6.4, C.dark, 0.5, -7.2, 0));
    for (const side of [-1, 1]) {
      cyl(frame, 0.35, 0.35, 20, 8, C.slate, -1, -2.7, side * 5.6).rotation.z =
        Math.PI / 2;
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
};

const vault = {
  anchor: V(0, 0, 0),
  fittings: {
    in: V(0, 3.3, 0),
    out: V(0, 0, 3.5),
    mount: V(0, 4.7, 0),
    collector: V(-3.3, 0, 0),
  },
  build({ frame, joint }) {
    joint("sphere", add(frame, new Mesh(new SphereGeometry(3.3, 72, 48), M(C.brass))));
    const ring = add(frame, new Group());
    joint("ring", ring);
    cyl(ring, 3.42, 3.42, 0.7, 72, C.dark, 0, 0, 0);
    cyl(frame, 1.2, 1.2, 0.5, 48, C.dark, 0, 0, 3.15).rotation.x = Math.PI / 2;
    cyl(frame, 0.8, 0.8, 0.5, 8, C.mustard, 0, 0, 3.3).rotation.x = Math.PI / 2;
    cyl(frame, 0.5, 0.5, 2.2, 8, C.dark, 0, 3.6, 0);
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
        joint("seat-" + n, support, head);
      }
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
    box(frame, 5.6, 0.72, 0.1, C.dark, 0, 0, 0);
    put(
      frame,
      plate("ANSIBLE   ARCANE   MENAGERIE", 5.5, 0.65, {
        bg: C.bone,
        fg: C.dark,
      }),
      0,
      0,
      -0.06,
      Math.PI,
    );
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
