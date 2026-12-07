import { buildCabin } from "./cabin.js";
import { V, C, box, plate, beam } from "./primitives.js";

export const otherRacks = {
  rackAgent: [
    "Deck horn",
    "ntfy",
    "opencode",
    "Seek light",
    "skate",
    "agent-browser",
    "mnemonic MCP",
    "t3c",
    "discli",
  ],
  rackEvidence: [
    "agent-svgtools",
    "awscli",
    "freeze",
    "gifsicle",
    "glow",
    "imagemagick",
    "vhs",
    "postplan",
  ],
  rackShell: [
    "dotenvx",
    "envconsul",
    "gum",
    "jq",
    "bao",
    "otel-cli",
    "ripgrep",
    "usql",
    "yq",
    "zellij",
  ],
  rackCommands: ["git shim", "gh shim", "ledger", "skills sync"],
};
export function tag(g, text, w, h, x, y, z, ry = 0) {
  const m = plate(text, w, h, {
    bg: C.bone,
    fg: C.dark,
    font: '700 100px "Martian Mono"',
  });
  m.position.set(x, y, z);
  m.rotation.y = ry;
  g.add(m);
}
export function cabinet(R, anchor) {
  buildCabin(R, anchor);
  for (const [i, leg] of R.legs.entries()) {
    const owner = i === 3 ? "MENAGERIE" : "ANSIBLE";
    tag(leg.foot, owner, 2.1, 0.5, 0, 0.56, 3.52);
  }
  for (const [i, cabin] of R.cabins.entries())
    tag(cabin.g, "MENAGERIE", 1.54, 0.42, 2.4, 0.46, 1.94);
  const proxy = R.parts.arcaneA;
  box(proxy, 0.5, 0.44, 0.47, C.dark, 0.5, 1.69, 0.1);

  const mast = R.parts.mast;
  for (const [i, name] of [
    "Frame",
    "Own",
    "Prove",
    "Review",
    "Merge",
  ].entries()) {
    const g = mast.children.find(
      (o) =>
        o.isGroup && Math.abs(o.position.y - [37, 42, 47, 53, 61][i]) < 0.01,
    );
    if (!g) continue;
    tag(g, name.toUpperCase(), 1.26, 0.37, 0, 0.61, 1.66);
    if (i === 1) tag(g, "kanban-md", 0.92, 0.22, 0.61, 1.01, 0.56);
    if (i === 4) beam(g, V(0.63, 0, 0), V(0.63, 2.5, 0), 0.09, 0.09, C.brass);
  }
}
