import { Group } from "three";
import { V, C, box, cyl, sph } from "../../../proof/primitives.js";
import { buildRack } from "../../../proof/finish.js";
import { otherRacks, tag } from "../../../proof/catalog.js";
import { toolNames } from "../../../proof/tools.js";
import { seat } from "./deck.scene.js";

const planning = "rack-plan-build-release";
const agents = "rack-agents-search-comms";
const hasLandmarks = slug => slug === planning || slug === agents;

// Reserve the first upper and last lower pegs for the two landmark plates.
// Read the intervening tools in the parts list's order, left to right.
export function toolSeat(ctx) {
  const reserved = hasLandmarks(ctx.carrier.part.slug);
  const count = ctx.count + (reserved ? 2 : 0);
  const slot = ctx.index + Number(reserved);
  const upper = Math.ceil(count / 2);
  const lower = slot >= upper;
  const width = lower ? count - upper : upper;
  const column = lower ? slot - upper : slot;
  const x = width === 1 ? 0 : -2.7 + 5.4 * column / (width - 1);
  seat(ctx, "rail", x, lower ? -2.18 : -0.7, 0.19);
}

export const landmarkPegs = {
  beholder: [-2.7, 3, 0.19], boat: [2.7, 1.52, 0.19],
  "deck-horn": [-2.7, 3, 0.19], "seek-light": [2.7, 1.52, 0.19],
};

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

const engraved = new Set(toolNames.map(name => name.toLowerCase()));
export function plateBody(frame, part, upper) {
  if (engraved.has(part.slug)) {
    const die = planningDies().get(part.slug).clone();
    die.position.set(0, 0, 0);
    frame.add(die);
  } else {
    unfinished(frame, part.slug);
  }
  // The horizontal return catches the rail behind the front of the plate.
  const reach = upper ? 0.66 : 0.58;
  box(frame, 0.065, reach, 0.07, C.dark, 0, reach / 2, -0.06);
  box(frame, 0.065, 0.07, 0.18, C.dark, 0, reach, -0.12);
  tag(frame, part.name, 0.81, 0.18, 0, part.slug === "gh" ? -0.66 : -0.44, 0.22);
  if (part.slug === "awscli")
    cyl(frame, 0.069, 0.081, 0.16, 24, C.brass, 0, 0.22, 0.24).rotation.x = Math.PI / 2;
}

const tool = {
  anchor: V(0, 0.05, 0), fittings: { in: V(0, 0.1, 0.12), out: V(0, 0.1, 0.12), mount: V(0, -0.28, 0.02) },
  build({ frame, part }) {
    plateBody(frame, part, frame.position.y > 2.1);
  },
  shadow({ frame }) { box(frame, 0.5, 0.7, 0.26, C.dark, 0, 0, 0); },
};

export function installTools({ include, defineBody, defineDefault, definePlacement }) {
  include(p => p.level === "03" && (p.kind === "tool" || p.kind === "extension"));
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
