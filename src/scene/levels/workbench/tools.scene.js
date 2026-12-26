import { ExtrudeGeometry, Path, Shape, Vector2 } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { V, C, box, cyl } from "../../../proof/primitives.js";
import { tag } from "../../../proof/catalog.js";
import { add, prism } from "../cabins/cast.js";
import { seat } from "./seat.js";
import { toolPlates } from "./tool-plates.js";
import { toolColumn } from "./pegs.js";

function toolSeat(ctx) {
  const { upper, x } = toolColumn(ctx);
  seat(ctx, "rail", x, upper ? -0.7 : -2.18, 0.19);
}

const paints = { ...C, iron: C.dark, leaflight: C.leaf2, window: C.win };

/** The corners of a disc, a box or a poly, in metres. */
function corners({ disc, box: b, poly, sides }) {
  if (disc) {
    const [x, y, r] = disc;
    sides ??= r > 9 ? 20 : r > 5 ? 14 : r > 4 ? 10 : 8;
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
  const mesh = add(frame, piece.flats ? solid : toCreasedNormals(solid, 0.8), paints[piece.paint], 0, 0, back, piece.lit);
  mesh.userData.flats = piece.flats;
}

/** A tool's plate and what is laid on it. */
function toolPlate(frame, { paint, flats, outline, holes = [], raised, behind = [], front = 0.06 }) {
  const back = front - 0.12;
  cut(frame, { paint, flats, poly: outline }, holes, back, front);
  // Each runs a centimetre into the plate.
  for (const piece of raised) cut(frame, piece, [], piece.from ?? front - 0.01, piece.out ?? 0.1);
  for (const piece of behind) cut(frame, piece, [], back - 0.04, back + 0.01);
}

/** How high a plate stands on its middle line. */
function topEdge({ outline }) {
  return Math.max(...outline.flatMap(([ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    return ax * bx > 0 ? [] : [ax === bx ? Math.max(ay, by) : ay + (by - ay) * ax / (ax - bx)];
  })) / 100;
}

export function plateBody(frame, part, upper) {
  const plate = toolPlates[part.slug];
  toolPlate(frame, plate);
  // The hanger ends behind the top of the plate, out of sight of its holes. From
  // the beam it hangs by an end just inside it, where the ink cannot show through.
  // Over the lower rail it has a return behind the plate.
  const top = upper ? 0.56 : 0.58, end = plate.hang ?? topEdge(plate) - 0.04;
  box(frame, 0.065, top - end, 0.07, C.dark, 0, (top + end) / 2, -0.06);
  if (!upper) box(frame, 0.065, 0.07, 0.18, C.dark, 0, top, -0.12);
  tag(frame, part.name, 0.81, 0.18, 0, part.slug === "gh" ? -0.66 : -0.44, 0.22);
  // The socket stands on the bucket's rim, with its back in the hanger.
  if (part.slug === "awscli")
    cyl(frame, 0.069, 0.081, 0.36, 24, C.brass, 0, 0.22, 0.14).rotation.x = Math.PI / 2;
}

// An extension is a brass tab, told from the others by how its foot is cut.
// Centimetres from its fitting on gh, clockwise from the right of its foot.
const feet = {
  "gh-download": [[4.3, -12], [0, -17], [-4.3, -12]],
  "gh-poi": [[4.3, -12.7], [3.7, -14.8], [2.1, -16.4], [0, -17], [-2.1, -16.4], [-3.7, -14.8], [-4.3, -12.7]],
  "gh-pr-review": [[4.3, -17], [0, -12], [-4.3, -17]],
  "gh-stack": [[4.3, -9], [1.4, -9], [1.4, -13], [-1.4, -13], [-1.4, -17], [-4.3, -17]],
  "gh-vault-agent-app-token": [[4.3, -17], [1.5, -17], [1.5, -11], [-1.5, -11], [-1.5, -17], [-4.3, -17]],
};
// Each hangs a little lower than the one before it.
const drop = index => -0.06 - 0.011 * index;
function extension({ frame, part, siblings }) {
  // Its shank runs up into the contact it hangs from, 3 cm over the fitting.
  // A shadow is built away from its place, so this is worked out and not read.
  const shank = 3 - 100 * drop(siblings.indexOf(part));
  prism(frame, [[-4.3, 1], [-1.5, 1], [-1.5, shank], [1.5, shank], [1.5, 1], [4.3, 1], ...feet[part.slug]]
    .map(([x, y]) => [x / 100, y / 100]), 0.1, C.brass, 0, 0, -0.05);
}

const tool = {
  anchor: V(0, 0.08, -0.06), fittings: { in: V(0, 0.1, 0.12), out: V(0, 0.1, 0.12), mount: V(0, -0.28, 0.02) },
  build({ frame, part }) {
    plateBody(frame, part, frame.position.y > 2.1);
  },
  shadow({ frame, part }) {
    toolPlate(frame, toolPlates[part.slug]);
  },
};

export default function install({ defineBody, defineDefault, definePlacement }) {
  definePlacement("tool", toolSeat);
  defineDefault("tool", tool);
  for (const [slug, { at }] of Object.entries(toolPlates))
    if (at) defineBody(slug, { ...tool, anchor: V(at[0] / 100, at[1] / 100, -0.06) });
  defineBody("awscli", { ...tool, fittings: { ...tool.fittings, in: V(0, 0.22, 0.32), out: V(0, 0.22, 0.32) } });

  // The five extensions hang from the five brass contacts on gh.
  defineDefault("extension", {
    build: extension, shadow: extension, anchor: V(0, -0.09, 0), fittings: { mount: V(0, -0.17, 0) },
  });
  definePlacement("extension", ctx => seat(ctx, "mount", (ctx.index - (ctx.count - 1) / 2) * 0.1, drop(ctx.index), 0));
}
