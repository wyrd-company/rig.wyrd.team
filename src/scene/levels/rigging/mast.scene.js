import { ExtrudeGeometry, Mesh, Shape, Vector2 } from "three";
import { heights, landings } from "../../../proof/finish.js";
import { C, M, V, beam, box, cyl, figure } from "../../../proof/primitives.js";
import { mountAt, surveyed } from "../../fittings.js";
import { structure } from "./structure.js";

// The foot is the origin of the mast. Heights in the concept and proof are
// elevations above ground, so convert them here before building the spiral.
const deck = 34.6;
const balconySeats = new WeakMap();
const elevations = new Map(landings.map((name, i) => ["landing-" + name.toLowerCase(), heights[i]]));
function spiral(y, radius) {
  const angle = (y - heights[0]) * 0.49;
  return V(radius * Math.cos(angle), y - deck, radius * Math.sin(angle));
}

function mast({ frame }) {
  const top = 64.64 - deck;
  cyl(frame, 0.28, 0.75, top, 6, C.dark, 0, top / 2, 0);
  box(frame, 2.2, 0.6, 2.2, C.dark, 0, 0.3, 0);
  box(frame, 0.3, 0.3, 15, C.dark, 0, 54 - deck, 0);
  box(frame, 0.26, 0.26, 9, C.dark, 0, 60 - deck, 0);
  for (let y = 35; y < 64.8; y += 0.45) {
    beam(frame, spiral(y, 1.22), spiral(y, 2.1), 0.12, 0.12, C.bone2);
    for (const r of [1.22, 2.1])
      beam(frame, spiral(y, r), spiral(y + 0.45, r), 0.09, 0.09, C.dark);
  }
}

function placeLanding({ frame, part, index, count }) {
  const y = elevations.get(part.slug) ?? 37 + 24 * (index + 0.5) / count;
  frame.position.copy(spiral(y, 2.42));
}

function platform({ frame, part }) {
  cyl(frame, 1.75, 1.45, 0.3, 12, part.slug === "landing-review" ? C.oxide : C.bone2, 0, 0, 0);
}
function railPoint(i) {
  return V(1.64 * Math.cos(i * 0.62), 1, 1.64 * Math.sin(i * 0.62));
}
const landing = {
  anchor: V(0.85, 0, -0.75),
  fittings: { mount: V(-0.35, 0.15, 0.1) },
  shadow: platform,
  build(ctx) {
    const { frame, part } = ctx;
    platform(ctx);
    // Tie the inner edge to the pole beneath the platform.
    const axis = V(-frame.position.x, -0.12, -frame.position.z);
    beam(frame, V(0, -0.12, 0), axis, 0.18, 0.18, C.dark);
    for (let k = 0; k < 9; k++) {
      const a = railPoint(k);
      beam(frame, a, railPoint(k + 1), 0.1, 0.1, C.tealD);
      box(frame, 0.09, 0.92, 0.09, C.dark, a.x, 0.53, a.z);
    }
    if (part.slug === "landing-frame" || part.slug === "landing-own") {
      const h = part.slug === "landing-frame" ? 0.15 : 0.93;
      box(frame, 0.15, 0.66, 0.15, C.dark, 0.61, 0.48, 0.2);
      box(frame, 1.1, h, 0.65, C.bone, 0.61, 0.82, 0.2);
    }
  },
};

const outline = [[0, 0], [-2.8, 0.24], [-1.95, -0.56], [-2.75, -0.94], [0, -0.7]];
const flag = new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), {
  depth: 0.06, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.045, bevelThickness: 0.045,
});
flag.translate(0, 0, -0.03);
const flagPaint = [C.bone, C.mustard, C.oxide, C.teal];
function pennant({ frame, siblings, part }) {
  frame.add(new Mesh(flag, M(flagPaint[siblings.indexOf(part) % flagPaint.length])));
}

const offset = (x, y, z) => ({ frame }) => frame.position.set(x, y, z);

export default function install({ include, defineBody, defineDefault, definePlacement, placePart, placeUntilCarried }) {
  const structures = {
    mast: [structure(mast, V(0, 54 - deck, 5)), ({ frame, carrier, part }) => mountAt(frame, carrier, "mast-foot", part.slug)],
    "skills-repository": [structure(({ frame }) => {
      cyl(frame, 0.46, 0.39, 0.72, 10, C.win, 0, 0, 0);
    }, V(0, 0.18, 0), { out: V(0.25, 0.25, -0.12), lanterns: V(0, 0.3, 0) }), offset(0, 65 - deck, 0)],
    "kaizen-locker": [structure(({ frame }) => {
      box(frame, 1.2, 1.7, 1, C.tealD, 0, 0.85, 0);
    }, V(0, 1.1, 0)), offset(-1.72, 0, 0.4)],
    "operators-and-agents": [structure(({ frame, joint, part }) => {
      const person = figure(frame, 0, 0, 0, frame.userData.operator ? C.oxide : C.teal, C.bone, 1.12);
      // The balcony passenger takes the cabin's pose, including in the
      // manifest. Bind its paint, shadow, anchor and fittings to those feet.
      const balcony = balconySeats.get(frame);
      if (balcony) mountAt(person, balcony, "balcony", part.slug);
      joint("feet", person);
      joint("coat", person, V(0, 0.65, 0));
    }, "coat", { mount: "feet" }), ({ frame, carrier, part }) => {
      const seat = carrier.part.slug;
      mountAt(frame, carrier, seat === "cabin" ? "balcony" : "mount", part.slug);
      if (seat === "cabin") balconySeats.set(frame, carrier);
      frame.userData.operator = seat === "landing-frame" || seat === "landing-merge";
    }],
    "instruction-pennants": [structure(({ frame }) => {
      box(frame, 0.1, 4.1, 0.1, C.brass, 0, -1.9, 0);
      for (const y of [0.1, -3.9]) box(frame, 0.48, 0.1, 0.12, C.dark, 0.2, y, 0);
    }, V(0, -3.84, 0)), offset(-0.54, 64.8 - deck, 0.1)],
  };
  const plumbDrop = 54 - 35.16;
  // The outer post faces an open patch of deck beside the evidence rack.
  const rail = railPoint(0);
  structures["plumb-line"] = [structure(({ frame }) => {
    box(frame, 0.26, 0.08, 0.08, C.brass, -0.11, 0, 0);
    box(frame, 0.06, plumbDrop, 0.06, C.brass, 0, -plumbDrop / 2, 0);
    cyl(frame, 0.38, 0.02, 1, 12, C.brass, 0, -plumbDrop, 0);
  }, V(0, -plumbDrop + 0.22, 0)), offset(rail.x + 0.22, rail.y, rail.z)];

  include(p => p.level === "04");
  for (const [slug, [body, rule]] of Object.entries(structures)) {
    defineBody(slug, body);
    placePart(slug, rule);
  }
  placeUntilCarried("mast", surveyed(2.2, deck, 0));
  placeUntilCarried("operators-and-agents", surveyed(4.95, 22.66, 5.3));
  defineDefault("landing", landing);
  definePlacement("landing", placeLanding);
  defineDefault("pennant", { anchor: V(-1.45, -0.32, 0), fittings: { line: V() }, build: pennant, shadow: pennant });
  definePlacement("pennant", ({ frame, index }) => frame.position.set(0, -0.98 * index, 0));
}
