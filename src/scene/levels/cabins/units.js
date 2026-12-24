// The units in the six racks. A unit's own axes start at the middle of its
// place on the rack's face, with +z toward whoever looks at it. Each returns
// the pieces that are drawn only while its rack has power.
import { ConeGeometry, Path, Shape, ExtrudeGeometry, SphereGeometry } from "three";
import { colors } from "../../../proof/tokens.js";
import { M, WIRE } from "../../../proof/primitives.js";
import { AGENT, UNIT } from "./measures.js";
import { add, Bm, box, C, curve, cyl, disc, faceted, flat, glow, group, lead, mark, prism, ring, rod, sheet, turned, V, write } from "./cast.js";

const MID = 0.08;   // the middle of what the card leaves for the front
const { wide: W, high: H } = UNIT;

function tile(g, name, paint, { wide = W, high = H } = {}) {
  sheet(g, wide - 0.024, high - 0.024, 0.07, paint, 0, 0, -0.045);
  card(g, name, wide, high);
}
/** A unit that is a recess with its machine inside. */
function bay(g, name, paint, deep = 0.5) {
  box(g, W, H, 0.04, paint, 0, 0, -deep);
  for (const s of [-1, 1]) {
    box(g, 0.05, H, deep - 0.02, C.dark, s * (W / 2 - 0.025), 0, -deep / 2);
    box(g, W - 0.1, 0.05, deep - 0.02, C.dark, 0, s * (H / 2 - 0.025), -deep / 2);
  }
  card(g, name, W, H);
}
function card(g, name, wide, high) {
  const y = -high / 2 + 0.105;
  sheet(g, wide - 0.09, 0.135, 0.02, C.bone, 0, y, 0.022, 0.02);
  write(g, "mono", name, 0.125, C.dark, 0, y, 0.047, { max: wide - 0.17 });
}
const lamp = (g, lit, x, y, z, paint = C.win, r = 0.034) => {
  flat(disc(g, r + 0.008, 0.03, C.dark, x, y, z, 24));
  disc(lit, r, 0.012, paint, x, y, z + 0.017, 24, true);
};

/** The wheel's own outline, open between its spokes. */
function wheel(parent, r, teeth, spokes, depth, paint) {
  const shape = new Shape(), at = (a, k) => [r * k * Math.cos(a), r * k * Math.sin(a)];
  for (let i = 0; i < teeth; i++) for (const [d, k] of [[0, 0.86], [0.18, 0.86], [0.28, 1], [0.66, 1], [0.76, 0.86]])
    shape[i || d ? "lineTo" : "moveTo"](...at(2 * Math.PI * (i + d) / teeth, k));
  for (let i = 0; i < spokes; i++) {
    const a = 2 * Math.PI * i / spokes + 0.15, b = 2 * Math.PI * (i + 1) / spokes - 0.15, gap = new Path();
    gap.absarc(0, 0, r * 0.7, a, b, false);
    gap.lineTo(...at(b - 0.2, 0.33));
    gap.absarc(0, 0, r * 0.33, b - 0.2, a + 0.2, true);
    gap.closePath();
    shape.holes.push(gap);
  }
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
  geometry.translate(0, 0, -depth / 2);
  add(parent, geometry, paint);
  disc(parent, r * 0.24, depth + 0.05, C.dark, 0, 0, 0.01);
  disc(parent, r * 0.12, depth + 0.09, C.brass, 0, 0, 0.02);
}
/** A pressure tank lying on two feet, turned a little so that its side shows. */
function tank(unit, body, band) {
  const g = group(unit, 0.075, MID, -0.12);
  g.rotation.y = 0.35;
  const roll = profile => turned(g, profile, C.dark, 0, 0, 0, 48);
  const vessel = roll([[0, -0.52], [0.13, -0.50], [0.19, -0.45], [0.22, -0.36], [0.22, -0.12], [0.205, -0.05], [0.16, 0.01], [0.09, 0.045], [0, 0.055]]);
  const hoop = roll([[0.216, -0.27], [0.234, -0.27], [0.234, -0.22], [0.216, -0.22], [0.216, -0.27]]);
  const foot = roll([[0.216, -0.41], [0.230, -0.41], [0.230, -0.385], [0.216, -0.385], [0.216, -0.41]]);
  for (const [mesh, paint] of [[vessel, body], [hoop, band], [foot, band]]) {
    mesh.rotation.x = Math.PI / 2;
    mesh.material = M(paint);
  }
  dial(g, 0.085, 0, 0, 0.035);
}
function dial(g, r, x, y, z) {
  disc(g, r, 0.05, C.brass, x, y, z, 32);
  flat(disc(g, r * 0.84, 0.052, C.bone, x, y, z + 0.002, 32));
  const hand = flat(box(g, r * 0.08, r * 0.75, 0.004, C.oxide, x + r * 0.2, y + r * 0.2, z + 0.031));
  hand.rotation.z = -0.8;
  for (let k = 0; k < 5; k++) {
    const a = -0.6 + k * (Math.PI + 1.2) / 4, tick = flat(box(g, r * 0.05, r * 0.14, 0.003, C.dark, x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, z + 0.030));
    tick.rotation.z = a - Math.PI / 2;
  }
}

// --- The four agents -----------------------------------------------------------
const m = name => colors["mark-" + name];
const AGENTS = {
  "claude-code-cli": { mark: "claude", paint: C.oxide, ink: C.bone, edge: m("claude"), lit: m("claude") },
  "codex-cli": { mark: "codex", paint: C.bone, ink: C.dark, edge: m("codex"), lit: [[0.5, 0.12, m("codex-top")], [0.5, 0.48, m("codex")], [0.5, 0.86, m("codex-foot")]] },
  "antigravity-cli": { mark: "antigravity", paint: C.slate, ink: C.bone, edge: m("antigravity"), lit: [
    [0.40, 0.09, m("antigravity-1")], [0.53, 0.07, m("antigravity-2")], [0.65, 0.15, m("antigravity-3")], [0.30, 0.22, m("antigravity-4")], [0.23, 0.42, m("antigravity-5")],
    [0.72, 0.33, m("antigravity-6")], [0.49, 0.42, m("antigravity-7")], [0.78, 0.52, m("antigravity-8")], [0.15, 0.75, m("antigravity-9")], [0.86, 0.78, m("antigravity")],
  ] },
  pi: { mark: "pi", paint: C.teal, ink: C.bone, edge: m("pi"), lit: m("pi") },
};
export const agents = Object.keys(AGENTS);
function agent(slug) {
  const { mark: name, paint, ink, edge, lit } = AGENTS[slug], index = agents.indexOf(slug);
  return ctx => {
    const g = ctx.frame;
    sheet(g, AGENT.wide - 0.024, AGENT.high - 0.024, 0.07, paint, 0, 0, -0.045);
    const [cold, rest, on] = ["cold", "rest", "on"].map(state => { const node = group(g); ctx.joint(state, node); return node; });
    mark(cold, name, 0.32, ink, 0, 0, 0.006);
    for (const node of [rest, on]) glow(node, 0.58, 0.35, C.night, 0, 0, 0.012);
    mark(rest, name, 0.30, m("dim"), 0, 0, 0.018, true);
    glow(on, 0.63, 0.40, edge, 0, 0, 0.007);
    if (Array.isArray(lit)) faceted(on, name, 0.30, lit, 0, 0, 0.018);
    else mark(on, name, 0.30, lit, 0, 0, 0.018, true);
    return { pose(state) {
      const powered = state.powered[0], working = powered && state.agents[index];
      cold.visible = !powered;
      rest.visible = powered && !working;
      on.visible = working;
    } };
  };
}

// --- The push -------------------------------------------------------------------
// How far the push has gone when each lamp comes on, and between which shares
// a streak is on each lead. Past 1 only Dagu's wheel goes on.
export const HEARD = [0.08, 0.45, 0.83], RUNS = [[0.20, 0.45], [0.58, 0.83]];
const WHEEL_TURN = 1.8;   // radians for one push, which plays for three seconds: 1.4 teeth a second
/** Points of the two events leads, from the rack's middle on its face. */
export const eventsLeads = [
  [[-0.52, 1.26, 0.055], [-0.60, 1.36, 0.16], [-0.76, 1.46, 0.17], [-0.77, 1.72, 0.17], [-0.70, 1.98, 0.17], [-0.50, 2.06, 0.13]],
  [[-0.30, 2.14, 0.13], [-0.20, 2.26, 0.17], [0.02, 2.30, 0.17], [0.16, 2.24, 0.10]],
];
function hears(ctx, lit, index, place) {
  const on = group(ctx.frame);
  ctx.joint("heard", on);
  place(on);
  return ({ push, home }) => { on.visible = home && push !== null && push >= HEARD[index]; };
}
/** A lead with one streak of light on it, and an arrow for a picture. Its
 * points are in the rack's axes and `at` is the unit's place in the rack. */
function events(ctx, index, [x, y]) {
  const points = eventsLeads[index].map(([u, v, w]) => [u - x, v - y, w]), path = curve(points);
  const run = group(ctx.frame), streak = group(run), arrow = group(run);
  for (const [name, node] of [["run", run], ["streak", streak], ["arrow", arrow]]) ctx.joint(name, node);
  lead(run, points, 0.034, WIRE.events, "events", 8);
  const light = add(streak, new SphereGeometry(0.055, 16, 10), C.win, 0, 0, 0, true);
  light.scale.y = 2.6;
  const head = add(arrow, new ConeGeometry(0.075, 0.17, 20), C.win, 0, 0, 0, true);
  const share = index ? 0.5 : 0.52;
  arrow.position.copy(path.getPointAt(share));
  head.quaternion.setFromUnitVectors(V(0, 1, 0), path.getTangentAt(share));
  const [from, to] = RUNS[index];
  return ({ home, push, still }) => {
    run.visible = home;
    arrow.visible = still;
    streak.visible = !still && push !== null && push >= from && push < to;
    if (!streak.visible) return;
    const u = (push - from) / (to - from);
    streak.position.copy(path.getPointAt(u));
    streak.quaternion.setFromUnitVectors(V(0, 1, 0), path.getTangentAt(u));
  };
}

const LEFT = -0.40, TOP = 1.98, LOW = 1.11;
export const units = {
  kiroshi(ctx, lit) {
    const g = ctx.frame, high = 0.69, y = 0.075;
    sheet(g, 1.556, high - 0.024, 0.07, C.night, 0, 0, -0.045);
    sheet(g, 1.42, 0.42, 0.012, C.dark, 0, y, 0.012);
    sheet(g, 1.49, 0.135, 0.02, C.bone, 0, -0.245, 0.022, 0.02);
    write(g, "mono", "Kiroshi", 0.125, C.dark, 0, -0.245, 0.047);
    const lines = [0.5, 0.66, 0.4, 0.58];
    mark(g, "kiroshi", 0.38, { body: C.bone, slash: C.oxide }, -0.44, y, 0.032);
    for (const [k, w] of lines.entries()) flat(box(g, w, 0.035, 0.004, k === 1 ? C.oxideD : C.slate, -0.05 + w / 2, y + 0.145 - k * 0.095, 0.032));
    glow(lit, 1.40, 0.40, C.win, 0, y, 0.037);
    mark(lit, "kiroshi", 0.38, { body: C.dark, slash: C.oxide }, -0.44, y, 0.043, true);
    for (const [k, w] of lines.entries()) glow(lit, w, 0.035, k === 1 ? C.oxide : C.dark, -0.05 + w / 2, y + 0.145 - k * 0.095, 0.043);
  },
  ...Object.fromEntries(agents.map(slug => [slug, agent(slug)])),
  "nats-unit"(ctx) {
    const g = ctx.frame;
    tile(g, "NATS.io", C.slate);
    disc(g, 0.215, 0.05, C.night, -0.12, MID, 0.01, 40);
    ring(g, 0.205, 0.018, C.brass, -0.12, MID, 0.034);
    for (let k = 0; k < 6; k++) disc(g, 0.022, 0.03, C.brass, -0.12 + 0.145 * Math.cos(k * 1.047), MID + 0.145 * Math.sin(k * 1.047), 0.045, 16);
    mark(g, "nats", 0.20, C.bone, 0.23, MID - 0.06, 0.007);
    disc(g, 0.044, 0.03, C.dark, 0.25, MID + 0.22, 0.012, 24);
    const heard = hears(ctx, null, 0, on => {
      disc(on, 0.036, 0.012, WIRE.events, 0.25, MID + 0.22, 0.029, 24, true);
      disc(on, 0.10, 0.012, WIRE.events, -0.12, MID, 0.040, 32, true);
    });
    const run = events(ctx, 0, [LEFT, LOW]);
    return { pose(state) { const own = { ...state, home: state.racks[1].home }; heard(own); run(own); } };
  },
  "trowel-unit"(ctx) {
    const g = ctx.frame;
    tile(g, "Trowel", C.bone);
    disc(g, 0.20, 0.10, C.slate, 0, MID, 0.04, 40);
    ring(g, 0.20, 0.014, C.dark, 0, MID, 0.088);
    for (const x of [0.19, 0.305]) disc(g, 0.044, 0.03, C.dark, x, -0.17, 0.012, 24);
    const heard = hears(ctx, null, 1, on => {
      disc(on, 0.165, 0.012, WIRE.events, 0, MID, 0.093, 40, true);
      for (const x of [0.19, 0.305]) disc(on, 0.036, 0.012, WIRE.events, x, -0.17, 0.029, 24, true);
    });
    const run = events(ctx, 1, [LEFT, TOP]);
    return { pose(state) { const own = { ...state, home: state.racks[1].home }; heard(own); run(own); } };
  },
  dagu(ctx) {
    const g = ctx.frame;
    bay(g, "Dagu", C.tealD);
    ring(g, 0.30, 0.03, C.bone, 0, MID, 0.0, 48);
    const gear = group(g, 0, MID, -0.10);
    ctx.joint("gear", gear);
    wheel(gear, 0.26, 14, 5, 0.09, C.mustard);
    for (const x of [0.07, 0.185, 0.30]) disc(g, 0.044, 0.03, C.dark, x, -0.19, 0.012, 24);
    const heard = hears(ctx, null, 2, on => {
      glow(on, 0.66, 0.72, C.win, 0, 0.055, -0.46);
      for (const x of [0.07, 0.185, 0.30]) disc(on, 0.036, 0.012, WIRE.events, x, -0.19, 0.029, 24, true);
    });
    return { pose(state) {
      heard({ ...state, home: state.racks[1].home });
      gear.rotation.z = state.push > HEARD[2] ? -(state.push - HEARD[2]) * WHEEL_TURN : 0;
    } };
  },
  vector(ctx, lit) {
    const g = ctx.frame;
    bay(g, "Vector", C.night);
    cyl(g, 0.075, 0.075, 0.46, 32, C.teal, -0.14, MID, -0.24);
    for (const y of [-0.13, 0, 0.13]) {
      lead(g, [[-0.14, MID + y, -0.34], [-0.29, MID + y, -0.24], [-0.24, MID + y, -0.13], [-0.05, MID + y, -0.10], [0.10, MID + y, -0.10]], 0.036, C.brass);
      disc(g, 0.05, 0.03, C.dark, -0.14, MID + y, -0.09, 24);
    }
    lamp(g, lit, 0.20, -0.17, -0.02);
    lamp(g, lit, 0.295, -0.17, -0.02, C.leaf2);
  },
  "otel-collector"({ frame }) {
    turned(frame, [[0.045, -0.20], [0.055, -0.20], [0.06, -0.02], [0.15, 0.12], [0.16, 0.15], [0.16, 0.18], [0.145, 0.18], [0.13, 0.13], [0.045, 0.0], [0.045, -0.20]], C.bone, 0, 0, 0, 40);
  },
  "toha-template"(ctx) {
    const g = ctx.frame;
    tile(g, "Template", C.bone2);
    sheet(g, 0.60, 0.44, 0.04, C.mustard, 0, MID, 0.02, 0.05);
    for (const [x, w, h] of [[-0.18, 0.11, 0.28], [-0.01, 0.13, 0.20], [0.17, 0.15, 0.12]]) flat(box(g, w, h, 0.006, C.night, x, MID, 0.054));
    for (const x of [-0.255, 0.255]) for (const y of [-0.175, 0.175]) flat(disc(g, 0.014, 0.006, C.dark, x, MID + y, 0.054, 12));
  },
  features(ctx, lit) {
    const g = ctx.frame;
    bay(g, "Features", C.night, 0.3);
    for (const [k, paint] of [C.oxide, C.bone, C.teal, C.mustard, C.slate, null, null, C.brass, C.tealD].entries())
      if (paint) moduleAt(g, lit, k, paint);
  },
  "ansible-feature"(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Ansible", C.oxideD);
    for (const k of [-1, 0, 1]) {
      sheet(g, 0.62, 0.145, 0.04, C.oxide, 0, MID - k * 0.175, 0.016, 0.02);
      box(g, 0.24, 0.035, 0.04, C.brass, 0, MID - k * 0.175, 0.066);
    }
    lamp(g, lit, 0.24, MID - 0.175, 0.042, C.win, 0.022);
  },
  chezmoi(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Chezmoi", C.tealD);
    prism(g, [[-0.30, 0], [0.30, 0], [0, 0.25]], 0.07, C.bone, 0, MID + 0.02, 0.0);
    box(g, 0.07, 0.14, 0.05, C.oxideD, 0.17, MID + 0.19, 0.03);
    box(g, 0.44, 0.26, 0.05, C.bone, 0, MID - 0.11, 0.03);
    box(g, 0.12, 0.19, 0.02, C.tealD, -0.09, MID - 0.145, 0.058);
    box(g, 0.14, 0.12, 0.02, C.dark, 0.10, MID - 0.10, 0.058);
    glow(lit, 0.11, 0.09, C.win, 0.10, MID - 0.10, 0.071);
  },
  docker(ctx, lit) {
    const g = ctx.frame;
    bay(g, "Docker", C.night);
    crateAt(g, 0.02, MID - 0.18, C.oxide);
    glow(lit, 0.08, 0.06, C.win, 0.18, MID - 0.18, -0.056);
  },
  "homebrew-feature"(ctx) { bay(ctx.frame, "Homebrew", C.night, 0.75); tank(ctx.frame, C.bone, C.brass); },
  "node-feature"(ctx) { bay(ctx.frame, "Node", C.night, 0.75); tank(ctx.frame, C.teal, C.brass); },
  "optional-toolchains"(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Languages", C.oxide);
    for (let k = 0; k < 6; k++) {
      const x = -0.2 + (k % 3) * 0.2, y = MID + 0.1 - Math.floor(k / 3) * 0.2;
      ring(g, 0.066, 0.014, C.dark, x, y, 0.0, 28);
      disc(g, 0.058, 0.06, k < 4 ? C.brass : C.night, x, y, k < 4 ? 0.02 : -0.02, 28);
      if (k < 4) disc(lit, 0.040, 0.012, C.win, x, y, 0.052, 24, true);
    }
  },
  tasks(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Tasks", C.bone2);
    for (const [x, count] of [[-0.21, 3], [0, 2], [0.21, 1]]) {
      flat(box(g, 0.18, 0.46, 0.01, C.slate, x, MID, 0.008));
      for (let k = 0; k < count; k++) box(g, 0.14, 0.10, 0.02, [C.bone, C.mustard, C.oxide][k], x, MID + 0.16 - k * 0.135, 0.022);
    }
    glow(lit, 0.14, 0.10, C.win, 0, MID + 0.16, 0.034);
  },
  memory(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Memory", C.wood);
    for (let k = 0; k < 9; k++) {
      const x = -0.21 + (k % 3) * 0.21, y = MID + 0.17 - Math.floor(k / 3) * 0.17;
      sheet(g, 0.17, 0.13, 0.03, C.brass, x, y, 0.012, 0.015);
      box(g, 0.07, 0.03, 0.02, C.dark, x, y - 0.025, 0.048);
      if ([1, 5, 6].includes(k)) glow(lit, 0.10, 0.03, C.win, x, y + 0.035, 0.041);
    }
  },
  references(ctx, lit) {
    const g = ctx.frame;
    bay(g, "References", C.night);
    for (const [k, [paint, h]] of [[C.oxide, 0.44], [C.bone, 0.50], [C.teal, 0.40], [C.mustard, 0.48], [C.slate, 0.42], [C.bone2, 0.50], [C.oxideD, 0.45]].entries()) {
      const x = -0.27 + k * 0.09;
      box(g, 0.082, h, 0.26, paint, x, MID - 0.27 + h / 2, -0.15);
      for (const y of [h - 0.07]) flat(box(g, 0.082, 0.014, 0.006, C.brass, x, MID - 0.27 + y, -0.018));
    }
    lamp(g, lit, 0.20, -0.17, 0.0);
    lamp(g, lit, 0.295, -0.17, 0.0, C.leaf2);
  },
  "skills-unit"(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Skills", C.tealD);
    cyl(g, 0.15, 0.20, 0.34, 6, C.bone2, 0, MID - 0.02, 0.05);
    cyl(g, 0.04, 0.17, 0.09, 6, C.dark, 0, MID + 0.195, 0.05);
    ring(g, 0.045, 0.012, C.dark, 0, MID + 0.265, 0.05, 20);
    cyl(g, 0.21, 0.21, 0.05, 6, C.dark, 0, MID - 0.215, 0.05);
    cyl(lit, 0.154, 0.204, 0.33, 6, C.win, 0, MID - 0.02, 0.05).material = Bm(C.win);
  },
  clones(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Clones", C.slate);
    for (const k of [0, 1, 2]) {
      cyl(g, 0.24, 0.24, 0.11, 40, [C.bone, C.brass, C.bone][k], 0, MID - 0.17 + k * 0.17, -0.02);
      cyl(g, 0.247, 0.247, 0.014, 40, C.dark, 0, MID - 0.17 + k * 0.17 - 0.05, -0.02);
      box(g, 0.11, 0.045, 0.02, C.dark, 0, MID - 0.165 + k * 0.17, 0.222);
      glow(lit, 0.07, 0.022, C.win, 0, MID - 0.165 + k * 0.17, 0.234);
    }
  },
  worktrees(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Worktrees", C.night);
    rod(g, [-0.30, MID - 0.20, 0.03], [0.30, MID - 0.20, 0.03], 0.02, C.bone, 16);
    for (const [x, h] of [[-0.18, 0.17], [0, 0.31], [0.18, 0.43]]) {
      lead(g, [[x - 0.09, MID - 0.20, 0.03], [x - 0.01, MID - 0.13, 0.03], [x + 0.02, MID - 0.20 + h, 0.03]], 0.019, C.leaf2, undefined, 8);
      disc(g, 0.05, 0.04, C.leaf, x + 0.02, MID - 0.18 + h, 0.035, 28);
      disc(lit, 0.034, 0.012, C.win, x + 0.02, MID - 0.18 + h, 0.058, 24, true);
    }
  },
  state(ctx, lit) {
    const g = ctx.frame;
    tile(g, "State", C.oxideD);
    for (const x of [-0.17, 0.17]) dial(g, 0.145, x, MID + 0.06, 0.015);
    for (const k of [0, 1, 2]) {
      box(g, 0.13, 0.05, 0.03, C.brass, -0.17 + k * 0.17, MID - 0.18, 0.018);
      glow(lit, 0.03, 0.03, k ? C.win : C.leaf2, -0.205 + k * 0.17, MID - 0.18, 0.035);
    }
  },
  backup(ctx, lit) {
    const g = ctx.frame;
    tile(g, "Backup", C.bone2);
    for (const x of [-0.17, 0.17]) {
      disc(g, 0.152, 0.04, C.dark, x, MID + 0.05, 0.02, 40);
      for (let k = 0; k < 3; k++) flat(disc(g, 0.034, 0.006, C.slate, x + 0.09 * Math.cos(k * 2.094 + 0.5), MID + 0.05 + 0.09 * Math.sin(k * 2.094 + 0.5), 0.042, 20));
      disc(g, 0.045, 0.06, C.mustard, x, MID + 0.05, 0.03, 24);
    }
    flat(box(g, 0.34, 0.022, 0.012, C.wood, 0, MID - 0.112, 0.022));
    lamp(g, lit, -0.05, MID - 0.19, 0.012);
    lamp(g, lit, 0.05, MID - 0.19, 0.012, C.leaf2);
  },
};

// Two of the tray's nine modules, and two of Docker's three containers, are
// parts of their own.
function moduleAt(g, lit, k, paint, x = -0.2 + (k % 3) * 0.2, y = MID + 0.17 - Math.floor(k / 3) * 0.17) {
  sheet(g, 0.165, 0.135, 0.08, paint, x, y, -0.08, 0.02);
  disc(g, 0.026, 0.02, C.dark, x + 0.045, y, -0.024, 16);
  disc(lit, 0.018, 0.010, C.win, x + 0.045, y, -0.010, 16, true);
}
export const traySeat = k => [0.40 - 0.2 + (k % 3) * 0.2, TOP + MID + 0.17 - Math.floor(k / 3) * 0.17];
units["caddy-header-auth"] = (ctx, lit) => moduleAt(ctx.frame, lit, 0, C.bone, 0, 0);
units["local-build-feature"] = (ctx, lit) => moduleAt(ctx.frame, lit, 0, C.oxide, 0, 0);

function crateAt(g, x, y, paint) {
  const crate = group(g, x, y, -0.22);
  box(crate, 0.56, 0.15, 0.28, paint, 0, 0, 0);
  for (let k = 0; k < 4; k++) flat(box(crate, 0.026, 0.12, 0.012, C.dark, -0.21 + k * 0.11, 0, 0.147));
  for (const s of [-1, 1]) box(crate, 0.60, 0.018, 0.32, C.dark, 0, s * 0.078, 0);
}
export const crateSeat = k => [LEFT + [-0.02, 0.01][k], TOP + MID + k * 0.18];
units["docker-in-docker"] = (ctx, lit) => { crateAt(ctx.frame, 0, 0, C.bone); glow(lit, 0.08, 0.06, C.win, 0.20, 0, -0.056); };
units["docker-outside-of-docker"] = (ctx, lit) => { crateAt(ctx.frame, 0, 0, C.mustard); glow(lit, 0.08, 0.06, C.win, 0.17, 0, -0.056); };
