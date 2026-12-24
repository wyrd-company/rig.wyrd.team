// The workspace container and what stands in it. A part of a cabin is drawn
// once, here: the bank's `mount` is this container's.
import { V } from "../../../proof/primitives.js";
import { defaultPlacements } from "../../defaults.js";
import { mountAt } from "../../fittings.js";
import { cabinFittings } from "../../routes.js";
import { buildContainer, lineLug, slingLugs } from "./container.js";
import { box, C, cyl, flat, group, ring, write } from "./cast.js";
import { pin, rope, seat, structure } from "./fittings.js";
import { agents, crateSeat, traySeat, units } from "./units.js";
import { AGENT, COLUMN, FACE, racks, ROW, STRIP, TURN } from "./measures.js";
import { buildFrame, buildRack } from "./racks.js";
import { workspace } from "./sequence.js";
import {
  buildKey, buildKeypad, buildLooseEnd, buildRoots, buildStrip, keyAnchor, keypadAnchor, keypadPin, looseAt, socket, socketPin,
} from "./strip.js";
import { rootCollars, rootJoin, rootLeads } from "./roots.js";

// Each unit's place in its rack, and the band of the rack it arrives with.
const [left, right] = COLUMN, [upper, lower] = ROW, [first, second] = AGENT.rows;
const seats = {
  "t3-code": {
    kiroshi: [0, 2.05, "upper"],
    ...Object.fromEntries(agents.map((slug, i) => [slug, [COLUMN[i % 2], i < 2 ? first : second, "lower"]])),
  },
  "group-automation": {
    "trowel-unit": [left, upper, "upper"], dagu: [right, upper, "upper"],
    "nats-unit": [left, lower, "lower"], vector: [right, lower, "lower"],
    "otel-collector": [right + 0.20, lower + 0.10, "lower", -0.20],
  },
  "group-setup": {
    "toha-template": [left, upper, "upper"], features: [right, upper, "upper"],
    "ansible-feature": [left, lower, "lower"], chezmoi: [right, lower, "lower"],
    "caddy-header-auth": [...traySeat(5), "upper"], "local-build-feature": [...traySeat(6), "upper"],
  },
  "group-toolchain": {
    docker: [left, upper, "upper"], "homebrew-feature": [right, upper, "upper"],
    "node-feature": [left, lower, "lower"], "optional-toolchains": [right, lower, "lower"],
    "docker-in-docker": [...crateSeat(0), "upper"], "docker-outside-of-docker": [...crateSeat(1), "upper"],
  },
  "group-projects": {
    tasks: [left, upper, "upper"], memory: [right, upper, "upper"],
    references: [left, lower, "lower"], "skills-unit": [right, lower, "lower"],
  },
  "group-repos": {
    clones: [left, upper, "upper"], worktrees: [right, upper, "upper"],
    state: [left, lower, "lower"], backup: [right, lower, "lower"],
  },
};
const rackOf = new Map(Object.entries(seats).flatMap(([rack, list]) => Object.keys(list).map(slug => [slug, racks.indexOf(rack)])));

function inRack(ctx) {
  const place = seats[ctx.carrier?.part.slug]?.[ctx.part.slug];
  if (!place) return defaultPlacements.module(ctx);
  const [x, y, band, z = 0] = place;
  mountAt(ctx.frame, ctx.carrier, band, ctx.part.slug);
  ctx.frame.position.set(x, y, FACE + z);
}
/** A unit's body, with what it lights and what the pose does to it. */
function unit(slug, build = units[slug]) {
  return ctx => {
    const lit = group(ctx.frame), own = build(ctx, lit), i = rackOf.get(slug);
    if (lit.children.length) ctx.joint("lit", lit);
    else lit.removeFromParent();
    ctx.onPose(({ container }) => {
      const state = workspace(container);
      lit.visible = state.powered[i];
      own?.pose(state);
    });
  };
}

export default function install({ include, defineBody, placePart, definePlacement }) {
  include(p => p.level === "02");
  placePart("new-cabin", ctx => {
    seat("mount")(ctx);
    ctx.frame.rotateY(TURN);
  });
  defineBody("new-cabin", structure(buildContainer, V(1.0, 1.42, 1.93), {
    ...cabinFittings, mount: V(), collector: pin("group-connection-strip", "telemetry"), feed: pin("registry-line", "in"),
    ...Object.fromEntries(slingLugs.map((at, i) => ["sling" + i, at])),
  }));

  // The template's name on the empty container's back wall, and its stencil in
  // the Setup rack once the frame has covered that.
  const onWall = new WeakSet();
  placePart("toha-template", ctx => {
    if (ctx.carrier.part.slug !== "new-cabin") return inRack(ctx);
    seat("mount")(ctx);
    onWall.add(ctx.frame);
  });
  const words = ctx => {
    const board = group(ctx.frame, 0.72, 1.65, -1.665);
    ctx.joint("face", board, V(-4.6, 0.33, 0.02));
    flat(box(board, 9.9, 1.32, 0.03, C.tealD, 0, 0, 0));
    for (const y of [-0.63, 0.63]) flat(box(board, 9.9, 0.045, 0.01, C.bone, 0, y, 0.02));
    write(board, "syne", "Toha workspace template", 0.46, C.bone, 0, 0, 0.021);
  };
  const stencil = unit("toha-template");
  defineBody("toha-template", { anchor: "face", fittings: { in: "face", out: "face", mount: "face" }, build(ctx) {
    if (onWall.has(ctx.frame)) return words(ctx);
    stencil(ctx);
    ctx.joint("face", ctx.frame, V(0.24, 0.24, 0.045));
  } });

  placePart("devcontainer-frame", seat("mount"));
  defineBody("devcontainer-frame", { ...structure(buildFrame, "title"), fixedTo: "new-cabin" });
  placePart("group-connection-strip", seat("mount"));
  const strip = Object.fromEntries(["caddy", "ssh", "t3-code", "xolotl", "telemetry"].map((name, i) => [name, socketPin(i)]));
  defineBody("group-connection-strip", {
    anchor: V(STRIP.x - 0.45, 0.96, STRIP.front + 0.012), fixedTo: "new-cabin", build: buildStrip,
    fittings: { ...strip, xolotl: "plug-3", in: "plug-3", out: strip.telemetry, mount: V() },
  });

  definePlacement("group", seat("mount"));
  for (const slug of racks) defineBody(slug, {
    anchor: "title", fixedTo: "devcontainer-frame", build: buildRack(slug),
    fittings: { mount: "base", lower: "lower", upper: "upper", in: "port", out: "port" },
  });
  definePlacement("module", inRack);
  for (const [slug, i] of [["caddy-socket", 0], ["sshd", 1]]) {
    placePart(slug, seat("mount"));
    defineBody(slug, { anchor: socketPin(i).add(V(0, 0, 0.012)), fittings: { in: "plug-" + i, out: "plug-" + i }, build: ctx => socket(ctx, i) });
  }
  // The middle of what a cable or a press finds on a unit's face.
  const card = V(-0.30, -0.31, 0.035), face = {
    kiroshi: V(-0.60, -0.245, 0.035), ...Object.fromEntries(agents.map(slug => [slug, V(0.20, 0.15, 0.014)])),
    "otel-collector": V(0, 0.08, 0.13), "caddy-header-auth": V(-0.04, 0, -0.025), "local-build-feature": V(-0.04, 0, -0.025),
    "docker-in-docker": V(-0.10, 0, -0.07), "docker-outside-of-docker": V(-0.10, 0, -0.07),
  };
  const fittings = {
    "nats-unit": { in: V(-0.12, 0.08, 0.028), out: V(-0.12, 0.15, 0.028) },
    "trowel-unit": { in: V(-0.10, 0.08, 0.05), out: V(0.10, 0.16, 0.05) },
    dagu: { in: V(-0.22, 0.28, 0.0), out: V(-0.22, 0.28, 0.0) },
    "skills-unit": { in: V(0, 0.06, 0.05), out: V(0, 0.06, 0.05) },
  };
  for (const slug of rackOf.keys()) if (slug !== "toha-template")
    defineBody(slug, { anchor: face[slug] ?? card, fittings: fittings[slug] ?? { in: V(), out: V() }, build: unit(slug) });

  // What is on the strip, and stays there while the side moves.
  const onStrip = { fixedTo: "group-connection-strip" };
  for (const slug of ["identity-keys", "wyrwood-roots", "telemetry-loose-end"]) placePart(slug, seat("mount"));
  defineBody("identity-keys", { ...structure(buildKeypad, keypadAnchor, { mount: V(), in: keypadPin, out: keypadPin }), ...onStrip });
  definePlacement("key", ctx => ["identity-keys"].includes(ctx.carrier?.part.slug) && ctx.index < 3 ? seat("mount")(ctx) : defaultPlacements.key(ctx));
  for (const [i, slug] of ["key-operator", "key-harness-app", "key-automation-app"].entries())
    defineBody(slug, { anchor: keyAnchor(i), fittings: { mount: V() }, build: buildKey(i) });
  defineBody("wyrwood-roots", { ...structure(buildRoots(rootLeads, rootCollars, rootJoin), "port-0", { in: "port-0", out: "port-1" }), ...onStrip });
  defineBody("telemetry-loose-end", { ...structure(buildLooseEnd, looseAt.clone().add(V(0, -0.08, 0.075)), { out: looseAt }), ...onStrip });

  // Made fast on the lifting bar. The long span follows both live fittings.
  placePart("registry-line", seat("mount"));
  const line = structure(ctx => {
    const { x, y, z } = lineLug;
    cyl(ctx.frame, 0.10, 0.12, 0.10, 24, C.brass, x, y + 0.05, z).name = "foot";
    cyl(ctx.frame, 0.055, 0.075, 0.22, 24, C.brass, x, y + 0.20, z);
    ring(ctx.frame, 0.085, 0.022, C.dark, x, y + 0.12, z, 24);
    rope(ctx, "supply", 0.021);
    rope(ctx, "drop", 0.021);
  }, lineLug.clone().add(V(0, 0.20, 0.07)), { in: lineLug.clone().add(V(0, 0.27, 0)) });
  defineBody("registry-line", { ...line, spans: {
    supply: [pin("horizon-registry", "line"), pin("menagerie-crane", "fairlead-in")],
    drop: [pin("menagerie-crane", "fairlead-out"), pin("new-cabin", "feed")],
  } });
}
