import { ExtrudeGeometry, Group, Path, Shape, Vector2 } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { V, C, box, cyl, sph } from "../../../proof/primitives.js";
import { buildRack } from "../../../proof/finish.js";
import { otherRacks, tag } from "../../../proof/catalog.js";
import { toolNames } from "../../../proof/tools.js";
import { add } from "../cabins/cast.js";
import { seat } from "./seat.js";
import { toolPlates } from "./tool-plates.js";
import { toolColumn } from "./pegs.js";

function toolSeat(ctx) {
  const { upper, x } = toolColumn(ctx);
  seat(ctx, "rail", x, upper ? -0.7 : -2.18, 0.19);
}

// The proof exports its engraved dies as a rack. Keep a local prototype of
// each named die, so assembly can hang just the ones present in the list.
let dies;
function planningDies() {
  if (dies) return dies;
  dies = new Map();
  buildRack(new Group(), (name, mesh) => {
    if (name.startsWith("tool:")) dies.set(name.slice(5).toLowerCase(), mesh);
  });
  return dies;
}

// Preserve the unfinished silhouettes and colours assigned by the proof's
// seeded draw. Derive them by name, so moving a tool doesn't change its body.
const styles = new Map();
let seed = 7;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const colors = [C.oxide, C.mustard, C.teal, C.pale, C.slate, C.brass];
for (const rack of ["rackAgent", "rackEvidence", "rackCommands", "rackShell"]) {
  for (const name of otherRacks[rack]) {
    styles.set(name.toLowerCase().replaceAll(" ", "-"), [Math.floor(random() * 5), colors[Math.floor(random() * colors.length)]]);
  }
}

function unfinished(frame, slug) {
  const [shape, color] = styles.get(slug) ?? [0, C.bone];
  switch (shape) {
    case 0: box(frame, 0.5, 0.7, 0.35, color, 0, 0, 0); break;
    case 1: cyl(frame, 0.25, 0.25, 0.75, 8, color, 0, 0, 0); break;
    case 2: cyl(frame, 0.05, 0.32, 0.8, 6, color, 0, 0, 0); break;
    case 3: sph(frame, 0.33, color, 0, 0, 0, 0); break;
    default:
      box(frame, 0.2, 0.8, 0.2, color, 0, 0, 0);
      box(frame, 0.55, 0.22, 0.3, C.dark, 0, 0.3, 0);
  }
}

const paints = { ...C, iron: C.dark, leaflight: C.leaf2, window: C.win };

/** The corners of a disc, a box or a poly, in metres. */
function corners({ disc, box: b, poly }) {
  if (disc) {
    const [x, y, r] = disc, sides = r > 9 ? 20 : r > 5 ? 14 : 10;
    poly = Array.from({ length: sides }, (_, i) => {
      const angle = (i + 0.5) * 2 * Math.PI / sides;
      return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
    });
  } else if (b) {
    const [x, y, w, h] = b;
    poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [x + sx * w / 2, y + sy * h / 2]);
  }
  return poly.map(([x, y]) => new Vector2(x / 100, y / 100));
}

/** One piece of a tool, from `back` to `front`. What bends gently is shaded round. */
function cut(frame, piece, holes, back, front) {
  const shape = new Shape(corners(piece));
  shape.holes = holes.map(hole => new Path(corners(hole)));
  const solid = new ExtrudeGeometry(shape, { depth: front - back, bevelEnabled: false });
  return add(frame, toCreasedNormals(solid, 0.8), paints[piece.paint], 0, 0, back, piece.lit);
}

/** A tool's plate and what is laid on it. */
function toolPlate(frame, { paint, outline, holes = [], raised, behind = [], front = 0.06 }) {
  const back = front - 0.12;
  cut(frame, { paint, poly: outline }, holes, back, front);
  // Each runs a centimetre into the plate.
  for (const piece of raised) cut(frame, piece, [], front - 0.01, piece.out ?? 0.1);
  for (const piece of behind) cut(frame, piece, [], back - 0.04, back + 0.01);
}

/** How high a plate stands on its middle line. */
function topEdge({ outline }) {
  return Math.max(...outline.flatMap(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    return ax * bx > 0 ? [] : [ax === bx ? Math.max(ay, by) : ay + (by - ay) * ax / (ax - bx)];
  })) / 100;
}

const engraved = new Set(toolNames.map(name => name.toLowerCase()));
export function plateBody(frame, part, upper) {
  const plate = toolPlates[part.slug];
  if (plate) toolPlate(frame, plate);
  else if (engraved.has(part.slug)) {
    const die = planningDies().get(part.slug).clone();
    die.position.set(0, 0, 0);
    frame.add(die);
  } else {
    unfinished(frame, part.slug);
  }
  // The horizontal return catches the rail behind the front of the plate.
  // The hanger ends behind the top of a finished plate, out of sight of its holes.
  const reach = upper ? 0.66 : 0.58, end = plate ? topEdge(plate) - 0.04 : 0;
  box(frame, 0.065, reach - end, 0.07, C.dark, 0, (reach + end) / 2, -0.06);
  box(frame, 0.065, 0.07, 0.18, C.dark, 0, reach, -0.12);
  tag(frame, part.name, 0.81, 0.18, 0, part.slug === "gh" ? -0.66 : -0.44, 0.22);
  if (part.slug === "awscli")
    cyl(frame, 0.069, 0.081, 0.16, 24, C.brass, 0, 0.22, 0.24).rotation.x = Math.PI / 2;
}

const tool = {
  anchor: V(0, 0.08, -0.06), fittings: { in: V(0, 0.1, 0.12), out: V(0, 0.1, 0.12), mount: V(0, -0.28, 0.02) },
  build({ frame, part }) {
    plateBody(frame, part, frame.position.y > 2.1);
  },
  shadow({ frame, part }) {
    const plate = toolPlates[part.slug];
    if (plate) toolPlate(frame, plate);
    else box(frame, 0.5, 0.7, 0.26, C.dark, 0, 0, 0);
  },
};

export default function install({ defineBody, defineDefault, definePlacement }) {
  definePlacement("tool", toolSeat);
  defineDefault("tool", tool);
  defineBody("awscli", { ...tool, fittings: { ...tool.fittings, in: V(0, 0.22, 0.32), out: V(0, 0.22, 0.32) } });

  // The five extensions hang on the five brass contacts already cut into gh.
  function extension({ frame }) { box(frame, 0.086, 0.18, 0.1, C.brass, 0, -0.08, 0); }
  defineDefault("extension", {
    build: extension, shadow: extension, anchor: V(0, -0.09, 0), fittings: { mount: V(0, -0.17, 0) },
  });
  definePlacement("extension", ctx => seat(ctx, "mount", (ctx.index - (ctx.count - 1) / 2) * 0.1, -0.06 - 0.011 * ctx.index, 0));
}
