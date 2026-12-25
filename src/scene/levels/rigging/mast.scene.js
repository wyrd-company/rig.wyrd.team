import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { heights, landings } from "../../../proof/finish.js";
import { C, M, V, beam, box, cyl } from "../../../proof/primitives.js";
import { figure, figureShadow } from "../../figures.js";
import { mountAt } from "../../fittings.js";
import { structure, yardHeight } from "./structure.js";

// The foot is the origin of the mast. Heights in the concept and proof are
// elevations above ground, so convert them here before building the spiral.
const deck = 34.6;
const elevations = new Map(landings.map((name, i) => ["landing-" + name.toLowerCase(), heights[i]]));
// The floor sits a hand beyond the outside stringer. In each landing's
// frame +X points out from the mast and +Z follows the climb.
const rise = 0.25;
const outer = 2.1;
const radius = 1.75;
const reach = outer + 0.15 + radius;
// Delay the turn midway between Frame and Own to leave the bench tools
// in sight. Ease the last flight past the upper yard.
const angle = y => 0.5 + (y - heights[0]) * 0.51
  - Math.max(0, 2.5 - Math.abs(y - 39.5)) * 0.1
  - Math.max(0, y - elevations.get("landing-review")) * 0.14;
function spiral(y, r) {
  return V(r * Math.cos(angle(y)), y - deck, r * Math.sin(angle(y)));
}

function mast({ frame, joint }) {
  const top = 64.64 - deck;
  cyl(frame, 0.28, 0.75, top, 6, C.dark, 0, top / 2, 0);
  box(frame, 2.2, 0.6, 2.2, C.dark, 0, 0.3, 0);
  joint("long-yard", box(frame, 0.3, 0.3, 15, C.dark, 0, yardHeight - deck, 0));
  joint("upper-yard", box(frame, 0.26, 0.26, 9, C.dark, 0, 60 - deck, 0));
  const ladder = new Group(), treads = new Group();
  frame.add(ladder);
  joint("ladder", ladder);
  ladder.add(treads);
  joint("treads", treads);
  // Whole-metre landings always meet a tread's top. Stop at Merge.
  for (let y = 34.75; y <= heights.at(-1); y += rise) {
    const tread = beam(treads, spiral(y, 1.22), spiral(y, outer), 0.24, 0.12, C.bone2);
    tread.position.y -= 0.06;
    if (y === heights.at(-1)) break;
    for (const r of [1.22, outer]) {
      const stringer = beam(ladder, spiral(y, r), spiral(y + rise, r), 0.09, 0.09, C.dark);
      stringer.position.y -= 0.13;
    }
  }
}

function placeLanding({ frame, part, index, count }) {
  const y = elevations.get(part.slug) ?? 37 + 24 * (index + 0.5) / count;
  frame.position.copy(spiral(y, reach));
  frame.rotation.y = -angle(y);
}

function platform(frame) {
  return cyl(frame, radius, 1.45, 0.3, 24, C.bone2, 0, -0.15, 0);
}

// Leave one bay open on the mast side.
const bays = 10;
const handrail = 1;
const rim = Array.from({ length: bays + 1 }, (_, i) => {
  const a = (i / bays - 0.5) * (2 * Math.PI - 0.72);
  return { a, point: V(1.64 * Math.cos(a), handrail, 1.64 * Math.sin(a)) };
});
const landing = {
  anchor: V(0.85, 0, -0.75),
  fittings: { mount: V(0.58, 0, 0.12) },
  shadow({ frame }) { platform(frame); },
  build({ frame, part, joint }) {
    joint("floor", platform(frame));
    joint("bracket", beam(frame, V(-reach, -1.55, 0), V(0.55, -0.21, 0), 0.2, 0.2, C.dark));
    for (const [i, { a, point }] of rim.entries()) {
      const post = box(frame, 0.08, handrail, 0.14, C.dark, point.x, handrail / 2, point.z);
      post.rotation.y = -a;
      joint("post-" + (i + 1), post);
      if (i) beam(frame, rim[i - 1].point, point, 0.1, 0.1, C.tealD);
    }
    if (part.slug === "landing-frame" || part.slug === "landing-own") {
      const board = part.slug === "landing-own";
      const stand = new Group();
      stand.position.set(board ? 0 : -0.35, 0, board ? -0.92 : 0.91);
      if (board) stand.rotation.y = 1.25;
      frame.add(stand);
      joint(board ? "board" : "table", stand);
      box(stand, 0.15, 0.66, 0.15, C.dark, 0, 0.33, 0);
      box(stand, 1.1, board ? 0.93 : 0.15, 0.65, C.bone, 0, 0.67, 0);
    }
  },
};

// Who stands where, and how far round from straight out of the mast they face,
// in degrees toward +z: what they are busy with, with their mark to the camera.
const standing = {
  "landing-frame": ["operator", 110],
  "landing-own": ["agent", -50],
  "landing-prove": ["agent", 110],
  "landing-review": ["reviewer", -20],
  "landing-merge": ["holder", 180],
};
function figures() {
  const seats = new WeakMap();
  // The scene shades each copy straight after it builds it.
  let kind;
  return [{
    ...structure(({ frame, joint, part }) => {
      const seat = seats.get(frame);
      [kind] = standing[seat?.part.slug] ?? ["agent"];
      // The balcony passenger stays with the cabin when the levels part in the
      // manifest, so take it off the lift the scene put this level on.
      if (seat?.part.slug === "cabin") mountAt(frame, seat, "balcony", part.slug);
      const person = figure(frame, kind);
      joint("feet", person);
      joint("coat", person, V(0, 0.728, 0));
    }, "coat", { mount: "feet" }),
    shadow({ frame }) { figureShadow(frame, kind); },
  }, ({ frame, carrier, part }) => {
    const [, facing] = standing[carrier.part.slug] ?? [];
    mountAt(frame, carrier, facing === undefined ? "balcony" : "mount", part.slug);
    frame.rotation.y = -(facing ?? 0) * Math.PI / 180;
    seats.set(frame, carrier);
  }];
}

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

export default function install({ include, defineBody, defineDefault, definePlacement, placePart }) {
  const structures = {
    mast: [structure(mast, V(0, yardHeight - deck, 5)), ({ frame, carrier, part }) => mountAt(frame, carrier, "mast-foot", part.slug)],
    "skills-repository": [structure(({ frame }) => {
      cyl(frame, 0.46, 0.39, 0.72, 10, C.win, 0, 0, 0);
    }, V(0, 0.18, 0), { out: V(0.25, 0.25, -0.12), lanterns: V(0, 0.3, 0) }), offset(0, 65 - deck, 0)],
    "kaizen-locker": [structure(({ frame }) => {
      box(frame, 1.2, 1.7, 1, C.tealD, 0, 0.85, 0);
    }, V(0, 1.1, 0)), offset(-1.72, 0, 0.4)],
    "operators-and-agents": figures(),
    "instruction-pennants": [structure(({ frame }) => {
      box(frame, 0.1, 4.1, 0.1, C.brass, 0, -1.9, 0);
      for (const y of [0.1, -3.9]) box(frame, 0.48, 0.1, 0.12, C.dark, 0.2, y, 0);
    }, V(0, -3.84, 0)), offset(-0.54, 64.8 - deck, 0.1)],
  };
  const plumbDrop = elevations.get("landing-review") + handrail - 35.16;
  // Hang the bob one post round from the tip, over bare deck beside the rack.
  const { point, a } = rim[bays / 2 + 1];
  structures["plumb-line"] = [structure(({ frame }) => {
    box(frame, 0.26, 0.08, 0.08, C.brass, -0.11, 0, 0);
    box(frame, 0.06, plumbDrop, 0.06, C.brass, 0, -plumbDrop / 2, 0);
    cyl(frame, 0.38, 0.02, 1, 12, C.brass, 0, -plumbDrop, 0);
  }, V(-0.11, 0, 0)), ({ frame }) => {
    frame.position.copy(point);
    frame.rotation.y = -a;
    frame.translateX(0.22);
  }];

  include(p => p.level === "04");
  for (const [slug, [body, rule]] of Object.entries(structures)) {
    defineBody(slug, body);
    placePart(slug, rule);
  }
  defineDefault("landing", landing);
  definePlacement("landing", placeLanding);
  defineDefault("pennant", { anchor: V(-1.45, -0.32, 0), fittings: { line: V() }, build: pennant, shadow: pennant });
  definePlacement("pennant", ({ frame, index }) => {
    frame.position.set(0, -0.98 * index, 0);
    frame.rotation.y = 1.05;
  });
}
