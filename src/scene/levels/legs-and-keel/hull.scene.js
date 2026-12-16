import { ExtrudeGeometry, Mesh, Shape, SphereGeometry, Vector2 } from "three";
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

function hullCourse(frame, height, depth, sx, sz, paint) {
  const rim = outline.map(([x, z]) => new Vector2(sx * x, sz * z));
  const shell = new ExtrudeGeometry(new Shape(rim), {
    depth,
    bevelEnabled: false,
  });
  shell.rotateX(Math.PI / 2);
  add(frame, new Mesh(shell, M(paint)), 0, height, 0);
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
  build({ frame }) {
    hullCourse(frame, 0, 2, 1, 1, C.bone);
    hullCourse(frame, -0.7, 0.7, 1.035, 1.06, C.oxide);
    box(frame, 15, 4.6, 8.4, C.tealD, 0.5, -4.3, 0);
    for (let x = -6; x <= 7; x += 2.2)
      box(frame, 0.35, 5, 8.8, C.teal, x, -4.3, 0);
    box(frame, 11, 1.6, 6.4, C.dark, 0.5, -7.2, 0);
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
  build({ frame }) {
    add(frame, new Mesh(new SphereGeometry(3.3, 72, 48), M(C.brass)));
    cyl(frame, 3.42, 3.42, 0.7, 72, C.dark, 0, 0, 0);
    cyl(frame, 1.2, 1.2, 0.5, 48, C.dark, 0, 0, 3.15).rotation.x = Math.PI / 2;
    cyl(frame, 0.8, 0.8, 0.5, 8, C.mustard, 0, 0, 3.3).rotation.x = Math.PI / 2;
    cyl(frame, 0.5, 0.5, 2.2, 8, C.dark, 0, 3.6, 0);
    for (const x of [-2.4, 2.4])
      for (const z of [-2.4, 2.4])
        beam(frame, V(x, 1.9, z), V(x * 1.3, 4.8, z * 1.2), 0.3, 0.3, C.dark);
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
