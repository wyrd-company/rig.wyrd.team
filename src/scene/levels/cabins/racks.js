// The devcontainer frame and the six racks that stand in it.
import { WIRE } from "../../../proof/primitives.js";
import { bay, BAY, BAY_START, FACE, RACK_WIDE, racks, SILL, socketY, SOCKET_X, STRIP, FLOOR } from "./measures.js";
import { Bm, box, C, flat, glow, group, lead, sheet, V, write } from "./cast.js";
import { workspace } from "./sequence.js";

const WIDE = BAY * 6, MIDDLE = BAY_START + WIDE / 2;
const light = mesh => { mesh.material = Bm(C.win); return mesh; };
/** The outline a thing arrives as: its twelve edges in window light. */
function outline(parent, x0, x1, y0, y1, z0, z1) {
  const t = 0.028;
  for (const y of [y0, y1]) for (const z of [z0, z1]) light(box(parent, x1 - x0, t, t, C.win, (x0 + x1) / 2, y, z));
  for (const x of [x0, x1]) for (const z of [z0, z1]) light(box(parent, t, y1 - y0, t, C.win, x, (y0 + y1) / 2, z));
  for (const x of [x0, x1]) for (const y of [y0, y1]) light(box(parent, t, t, z1 - z0, C.win, x, y, (z0 + z1) / 2));
}
const BANDS = ["base", "lower", "upper", "card"];
function arriving(ctx, name) {
  const root = group(ctx.frame), ghost = group(root);
  ctx.joint(name, root);
  ctx.joint("outline", ghost);
  const bands = BANDS.map(band => { const node = group(root); ctx.joint(band, node); return node; });
  return { root, ghost, bands, show(state) {
    root.visible = state.shown;
    root.position.z = state.out;
    ghost.visible = state.outline;
    for (const [i, node] of bands.entries()) node.visible = state.bands[i];
  } };
}

export function buildFrame(ctx) {
  const { ghost, bands: [sill, posts, upper, head], show } = arriving(ctx, "frame");
  const back = FACE - 1.26, z = (FACE + 0.01 + back) / 2, deep = FACE + 0.01 - back;
  outline(ghost, BAY_START, BAY_START + WIDE, SILL, 3.10, back, FACE);
  box(sill, WIDE, SILL - FLOOR, deep, C.slate, MIDDLE, (SILL + FLOOR) / 2, z).name = "sill";
  for (let i = 0; i < 6; i++) for (const x of [-0.6, 0.6]) flat(box(sill, 0.08, 0.002, 1.05, C.brass, bay(i) + x, SILL + 0.001, z));
  for (let i = 0; i <= 6; i++) for (const at of [FACE - 0.04, back + 0.05]) for (const [node, y, high] of [[posts, 0.95, 1.28], [upper, 2.185, 1.19]])
    box(node, 0.06, high, 0.09, C.dark, BAY_START + BAY * i + (i === 0 ? 0.03 : i === 6 ? -0.03 : 0), y, at);
  box(posts, WIDE, 0.05, 0.04, C.slate, MIDDLE, 1.50, back + 0.03);
  box(head, WIDE, 0.34, deep, C.dark, MIDDLE, 2.95, z);
  write(head, "syne", "devcontainer", 0.27, C.bone, MIDDLE, 2.95, FACE + 0.018);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) flat(box(head, 1.7, 0.035, 0.008, C.slate, MIDDLE + s * 3.6, 2.87 + k * 0.08, FACE + 0.013));
  ctx.joint("title", head, V(MIDDLE - 2.0, 2.95, FACE + 0.011));
  ctx.onPose(({ container }) => show(workspace(container).frame));
}

const LOOK = [
  ["T3 Code", C.bone, C.dark], ["Automation", C.mustard, C.dark], ["Setup", C.oxide, C.bone],
  ["Toolchain", C.teal, C.bone], ["Projects", C.slate, C.bone, "kept"], ["Repos", C.brass, C.dark, "kept"],
];
/** Where the T3 Code rack's model lead leaves it, in the rack's axes. */
export const exchangePort = V(-0.79, 0.76, FACE + 0.085);
const exchangeAt = socketY(3);

// The leads that are a rack's own run, drawn once the rack is in its place.
const leads = {
  "t3-code"(node) {
    const violet = WIRE["model-exchanges"], z = FACE + 0.085, x = exchangePort.x, wire = "model-exchanges", end = SOCKET_X - bay(0);
    const tap = (u, v) => box(node, 0.07, 0.085, 0.05, C.dark, u, v, FACE + 0.035);
    // Behind the post at the socket's height, and into it from inside.
    lead(node, [[x, 1.40, z], [x, 1.10, z], [x, exchangeAt + 0.12, z], [x - 0.06, exchangeAt, z], [x - 0.13, exchangeAt, z + 0.01], [end + 0.03, exchangeAt, z + 0.04], [end, exchangeAt, z + 0.12], [end, exchangeAt, STRIP.front - 0.18], [end, exchangeAt, STRIP.front - 0.09]], 0.024, violet, wire);
    lead(node, [[x, 1.36, z], [x + 0.01, 1.41, z], [x + 0.05, 1.42, FACE + 0.06]], 0.024, violet, wire);
    lead(node, [[x, 0.86, z], [x + 0.01, 0.91, z], [x + 0.05, 0.92, FACE + 0.06]], 0.024, violet, wire);
    lead(node, [[x, 1.10, z], [x + 0.04, 1.165, z], [x + 0.20, 1.17, FACE + 0.05], [-0.10, 1.17, FACE + 0.05], [-0.01, 1.20, FACE + 0.05], [0.0, 1.36, FACE + 0.05], [0.05, 1.42, FACE + 0.05]], 0.024, violet, wire);
    for (const [u, v] of [[-0.735, 1.42], [-0.735, 0.92], [0.065, 1.42]]) tap(u, v);
    box(node, 0.09, 0.09, 0.07, C.dark, x, exchangePort.y, z - 0.008).name = "junction";
  },
  "group-automation"(node) {
    // Out of Vector, round the bottom card and along the sill to the post.
    const amber = WIRE.telemetry, z = FACE + 0.055, along = SILL + 0.031, left = BAY_START - bay(1), end = SOCKET_X - bay(1);
    lead(node, [[0.62, 0.99, z], [0.77, 0.90, z + 0.03], [0.78, 0.55, z + 0.04], [0.74, along + 0.05, z + 0.02], [0.60, along, z], [0, along, z], [left, along, z], [left - 0.08, along, z], [end + 0.03, along, z + 0.04], [end, socketY(4), z + 0.14], [end, socketY(4), STRIP.front - 0.09]], 0.020, amber, "telemetry");
  },
};

/** `card(slug, node)` makes a node's paint open another part's plate. */
export function buildRack(slug) {
  const i = racks.indexOf(slug), [name, paint, ink, kept] = LOOK[i];
  return ctx => {
    const { root, ghost, bands: [base, lower, upper, top], show } = arriving(ctx, "rack");
    root.position.x = bay(i);
    const w = RACK_WIDE / 2, z = FACE - 0.62, deep = 1.20;
    // It crosses the side on a skid as thick as the sill it comes to stand on.
    const skid = group(root);
    ctx.joint("skid", skid);
    box(skid, RACK_WIDE - 0.2, SILL - FLOOR, 1.05, C.dark, 0, (SILL + FLOOR) / 2, z);
    outline(ghost, -w, w, SILL + 0.01, 2.74, FACE - 1.2, FACE);
    const cheek = (node, low, high) => { for (const s of [-1, 1]) box(node, 0.05, high - low, deep, paint, s * (w - 0.025), (low + high) / 2, z); };
    box(base, RACK_WIDE - 0.1, 0.05, deep, paint, 0, SILL + 0.025, z);
    cheek(base, SILL, 0.67);
    cheek(lower, 0.67, 1.545);
    cheek(upper, 1.545, 2.44);
    for (const [node, low, high] of [[base, 0.36, 0.67], [lower, 0.67, 1.545], [upper, 1.545, 2.44]]) box(node, RACK_WIDE - 0.1, high - low, 0.04, C.night, 0, (low + high) / 2, FACE - 1.19);
    box(top, RACK_WIDE, 0.30, deep, paint, 0, 2.59, z);
    for (const s of [-1, 1]) for (const u of [-0.105, 0.105]) flat(box(top, 0.03, 0.03, 0.006, C.dark, s * 0.785, 2.59 + u, FACE - 0.018));
    write(top, "syne", name, 0.20, ink, 0, 2.59, FACE - 0.014, { max: 1.40 });
    const lit = group(root);
    ctx.joint("lit", lit);
    glow(lit, RACK_WIDE - 0.10, 0.24, C.win, 0, 2.59, FACE - 0.012);
    write(lit, "syne", name, 0.20, C.dark, 0, 2.59, FACE - 0.007, { max: 1.40, lit: true });
    // The card every rack stands on. Each half opens the plate of what it names.
    const cards = [["wyrwood", "Wyrwood", -0.30, 0.96, C.leaf, C.bone, C.leaf2], ["devcontainer-frame", "S6", 0.52, 0.50, C.bone, C.dark, C.win]].map(([opens, words, x, wide, face, letters, glowing]) => {
      const cold = group(root), warm = group(root);
      for (const node of [cold, warm]) node.userData.opens = opens;
      ctx.joint("card-" + words, cold);
      ctx.joint("lit-" + words, warm);
      sheet(cold, wide, 0.225, 0.06, face, x, 0.53, FACE - 0.03);
      write(cold, "mono", words, 0.17, letters, x, 0.53, FACE + 0.016);
      glow(warm, wide - 0.05, 0.185, glowing, x, 0.53, FACE + 0.014);
      write(warm, "mono", words, 0.17, C.dark, x, 0.53, FACE + 0.020, { lit: true });
      return { cold, warm };
    });
    // Two straps over a rack that is still there when the workspace is rebuilt.
    if (kept) for (const s of [-1, 1]) for (const [node, low, high] of [[lower, 0.70, 1.545], [upper, 1.545, 2.43]]) {
      box(node, 0.045, high - low, 0.02, C.wood, s * 0.793, (low + high) / 2, FACE - 0.008);
      if (node === lower) box(node, 0.055, 0.07, 0.03, C.brass, s * 0.793, 1.52, FACE);
    }
    const run = leads[slug] && group(root);
    if (run) { ctx.joint("leads", run); leads[slug](run); }
    ctx.joint("port", run ?? base, exchangePort);
    ctx.joint("title", top, V(-0.77, 2.59, FACE + 0.001));
    ctx.onPose(({ container }) => {
      const state = workspace(container), own = state.racks[i];
      show(own);
      skid.visible = own.bands[0] && !own.home;
      lit.visible = state.powered[i];
      for (const { cold, warm } of cards) { cold.visible = own.bands[0]; warm.visible = state.powered[i]; }
      if (run) run.visible = own.home;
    });
  };
}
