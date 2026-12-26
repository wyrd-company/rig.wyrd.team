// Independent expansion of the-scene.yml, bodies-apart-and-joints-that-meet.
// Rest is the closed pose, step zero. One entry per thing at each required pose.
export const byEye = [
  "03 L2 post orientation, L6 rail gaps, L7 Prove lantern",
  "04 B6 eye ring, rack plates and bench view",
  "05a K5 trunk clearance through a stride",
  "06 W1 Credentials turn, W2 six wire views",
];
export const designWaiting = [];

export function solidInventory(model) {
  const inventory = [];
  function add(id, kind, options = {}) {
    inventory.push({ id, kind, step: 0, ...options });
  }

  for (const landing of ["frame", "own", "prove", "review", "merge"]) {
    const joints = model.instances.get("landing-" + landing)[0].joints;
    const posts = [...joints.keys()].filter(name => name.startsWith("post-"));
    // The original rail has nine unlabelled posts. A rebuilt rail names each one.
    if (!posts.length) for (let n = 1; n <= 9; n++) posts.push("post-" + n);
    for (const post of posts) add(`L1 ${landing} ${post}`, "bears");
    add("L3 " + landing, "apart");
    add("L4 " + landing + " on", "clear");
    if (landing !== "merge") add("L4 " + landing + " off", "clear");
    add("L5 " + landing, "clear");
    add("L8 " + landing, "meets");
    add("L14 " + landing, "apart", { gap: 0.1 });
  }
  for (const side of ["left", "right"]) add("L9 " + side, "bears");
  add("L10 project ring", "apart", { gap: 0.2 });
  add("L10 lantern line", "apart", { gap: 0.15 });
  add("L11", "apart", { gap: 0.2 });
  add("L12", "apart", { gap: 0.07 });
  add("L13 project ring", "apart", { gap: 0.15 });
  add("L13 landing", "apart", { gap: 0.25 });
  for (const slug of model.instances.keys()) if (slug.startsWith("lantern-") && slug !== "lantern-lines") {
    add("L15 " + slug, "apart");
    add("L16 " + slug, "meets");
  }
  add("L17", "apart");
  for (let foot = 1; foot <= 4; foot++) add("L18 foot-" + foot, "bears");
  for (let roof = 1; roof <= 13; roof++) add("L19 roof-" + roof, "apart", { gap: 0.03 });
  for (let saddle = 1; saddle <= 19; saddle++) add("L20 saddle-" + saddle, "meets");
  add("L21", "apart", { gap: 0.03 });
  for (const tier of ["workspace", "project"]) add("L22 " + tier, "apart", { gap: 0.03 });
  for (const end of ["light", "mast"]) add("L23 " + end, "meets");
  for (const piece of ["pole", "cap"]) add("L24 " + piece, "apart", { gap: 0.03 });
  for (const pennant of ["harness", "workspace", "repository"]) add("L25 pennant-" + pennant, "apart", { gap: 0.1 });
  add("L26", "apart", { gap: 0.05 });
  for (const roof of [4, 5, 8, 9, 10, 13]) add("L27 roof-" + roof, "apart", { gap: 0.05 });
  add("L28 pole", "apart", { gap: 0.05 });
  add("L28 pennant-core", "apart", { gap: 0.05 });
  add("L28 landing-merge", "apart", { gap: 0.03 });
  add("L29", "apart", { gap: 0.05 });
  add("L30", "apart", { gap: 0.15 });
  for (const pennant of ["core", "harness", "workspace", "repository"]) add("L31 pennant-" + pennant, "apart", { gap: 0.1 });
  add("L32", "apart", { gap: 0.04 });
  add("L33", "apart", { gap: 0.1 });
  add("L34 light", "meets");
  for (const foot of ["locker", "mast"]) add("L34 " + foot, "bears");
  for (let roof = 1; roof <= 13; roof++) add("L35 roof-" + roof, "meets");
  add("L36", "meets");
  add("L38", "clear");
  for (const pennant of ["core", "harness", "workspace", "repository"])
    for (const ring of ["upper-ring", "lower-ring"]) add(`L37 pennant-${pennant} ${ring}`, "meets");

  for (const rack of ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"]) {
    add("B1 " + rack, "apart", { gap: 0.3 });
    add("B2 " + rack, "apart", { gap: 0.3 });
  }
  add("B3", "apart");
  add("B4", "bears", { future: "beholder.platform" });
  add("B5", "meets", { future: "beholder.bracket" });
  add("B7", "apart", { gap: 0.1 });
  add("B8 shelf", "apart", { gap: 0.05 });
  add("B8 left-post", "apart", { gap: 0.05 });
  add("B9 vendor-script", "apart", { gap: 0.04 });
  for (const hoist of ["homebrew", "npm", "uv"]) add("B10 " + hoist, "apart", { gap: 0.04 });
  add("B11", "apart", { gap: 0.2 });
  for (const rack of ["shell-data-infra", "workspace-commands"])
    add("B12 " + rack, "apart", { gap: 0.15 });
  add("B13", "apart", { gap: 0.15 });
  for (const hatch of ["hatch-1", "hatch-2"]) add("B14 " + hatch, "clear");
  add("B15 boat", "apart", { gap: 0.04 });
  add("B15 deck-horn", "apart", { gap: 0.15 });

  for (let n = 1; n <= 4; n++) {
    add("K1 support-" + n, "bears");
    add("K2 support-" + n, "meets");
    add("K3 support-" + n, "apart");
  }
  // Additional bends require their own saddles, beyond the five leg seats.
  const saddles = new Set(["saddle-1", "saddle-2", "saddle-3", "saddle-4", "saddle-5"]);
  for (const joint of model.instances.get("nats-trunk")[0].joints.keys())
    if (joint.startsWith("saddle-")) saddles.add(joint);
  for (const part of ["trunk", ...saddles]) {
    const future = part === "trunk" ? undefined : "nats-trunk." + part;
    if (future) add("K4 " + part, "bears", { future });
    for (const leg of ["infra", "worker", "postgres", "menagerie", "workstation"])
      add(`K5 ${part} ${leg}`, "apart", { gap: 0.2, future });
  }

  for (const saddle of saddles)
    add("C11 " + saddle, "apart");

  // The tank on leg 03, and the host agent on each foot.
  for (const side of ["-x", "+x"]) add("K6 " + side, "meets");
  add("K7", "apart", { gap: 0.05 });
  for (const leg of ["infra", "worker", "postgres", "menagerie", "workstation"]) {
    add("K8 " + leg, "meets");
    for (const side of ["-x", "+x"]) add(`K9 ${leg} ${side}`, "meets");
    add("K10 " + leg, "apart", { gap: 0.04 });
    add("K11 " + leg, "apart", { gap: 0.1 });
    // What each leg hangs from, and what it stands in.
    for (const id of ["K12", "K13", "K14"]) add(id + " " + leg, "meets");
  }
  // Pods and signs that stand near what is beside them.
  add("K15", "apart", { gap: 0.1 });
  for (const id of ["K16", "K17"]) add(id, "apart", { gap: 0.2 });
  // What a pod stands on, and what holds a lamp.
  for (const leg of ["worker", "menagerie"]) add("K18 " + leg, "meets");
  for (const side of ["-x", "+x"]) add("K19 " + side, "meets");

  // The workspace container. Its poses are its steps, and rest is the twelfth.
  const racks = ["t3-code", "group-automation", "group-setup", "group-toolchain", "group-projects", "group-repos"];
  const inside = [
    "devcontainer-frame", ...racks,
    "kiroshi", "claude-code-cli", "codex-cli", "antigravity-cli", "pi",
    "nats-unit", "trowel-unit", "dagu", "vector", "otel-collector",
    "features", "ansible-feature", "chezmoi", "caddy-header-auth", "local-build-feature",
    "docker", "docker-in-docker", "docker-outside-of-docker", "homebrew-feature", "node-feature", "optional-toolchains",
    "tasks", "memory", "references", "skills-unit", "clones", "worktrees", "state", "backup",
  ];
  const round = ["cabin-rack", "cabins", "tower", "wyrwood", "rail", "bench-deck",
    "swarm-manager", "caddy-gate", "pocket-id", "wyrwood-controller", "actions-runner", "nats", "trowel-pod", "deck-pod", "seek-pod",
    "clickhouse", "otel-gateway", "grafana", "postgresql", "arcane-agent", "docker-socket-proxy", "wyrwood-agent", "menagerie-pod", "docker-agent-project"];
  for (let at = 1; at <= 12; at++) {
    const step = at % 12;
    if (at >= 3) add("C1 frame", "bears", { step });
    for (const [i, rack] of racks.entries()) if (at >= 4 + i) add("C1 " + rack, "bears", { step });
    if (at >= 10) for (const root of ["vault", "ssh"]) add("C2 " + root, "meets", { step });
    for (const piece of ["container", "side", "strip", "loose end"])
      for (const neighbour of round) add(`C4 ${piece} ${neighbour}`, "apart", { step, gap: 1 });
    add("C12", "apart", { step });
  }
  add("C3 toha-template", "apart", { step: 1 });
  for (const slug of inside) add("C3 " + slug, "apart");
  for (let rod = 0; rod < 4; rod++) for (const end of ["casting", "bar"]) add(`C5 rod-${rod} ${end}`, "meets");
  add("C5 registry-line", "meets");
  for (const side of ["left", "right"]) {
    add("C6 " + side, "bears");
    add("C7 " + side, "bears");
  }
  add("C8", "meets");
  add("C9", "apart");
  add("C10", "apart");
  for (const id of ["C13", "C14", "C15"]) add(id, "apart", { gap: 0.2 });
  for (const id of ["C16", "C17", "C18"]) add(id, "apart", { gap: 0.1 });
  for (let cabin = 1; cabin <= 13; cabin++)
    for (const end of ["outer", "aisle"]) add(`C19 foot-${cabin}-${end}`, "bears");
  for (let n = 1; n <= 4; n++) {
    add("C20 root-" + n, "meets");
    add("C21 support-" + n, "apart", { gap: 0.3 });
  }
  for (const deck of ["overlay", "bench"]) add("C22 " + deck, "bears");
  add("C23", "apart", { gap: 0.1 });
  for (const casting of ["sill", "head"]) add("C24 " + casting, "meets");
  for (const n of [1, 2]) {
    add("C25 seat-" + n, "bears");
    add("C26 jib seat-" + n, "meets");
    add(`C26 saddle-${n} chords`, "meets");
  }
  for (const side of ["left", "right"]) {
    add("C27 winch-" + side, "bears");
    add("C28 " + side, "apart", { gap: 0.05 });
  }
  for (let n = 1; n <= 15; n++) add("C29 foot-" + n, "bears");
  for (const n of [1, 2]) add("C30 stair-" + n, "apart", { gap: 0.1 });
  for (const beside of ["cabins", "bench-deck"]) add("C31 " + beside, "apart", { gap: 0.05 });
  for (const n of [1, 2]) add("C32 shelf-" + n, "meets");
  for (const n of [1, 4, 5, 6, 7, 8, 10, 12, 13]) for (const casting of ["sill", "head"]) add(`C33 cabin-${n} ${casting}`, "meets");
  for (const side of ["left", "right"]) {
    add(`C34 flange-${side} journal-${side}`, "meets");
    add(`C34 journal-${side} winch-${side}`, "meets");
  }
  add("C34 rope-end saddle-1", "meets");
  for (const bearer of [1, 2]) for (const slab of [1, 2, 3]) add(`C35 slab-${slab} bearer-${bearer}`, "meets");
  for (const bearer of [1, 2]) for (const strap of [1, 2]) add(`C35 bearer-${bearer} strap-${strap}`, "meets");
  for (const strap of [1, 2]) for (const chord of ["left", "right"]) add(`C35 back-arm-${chord} strap-${strap}`, "meets");
  for (const beside of ["cabins", "rack"]) add("C36 " + beside, "apart");
  add("C37 shelf-1 plinth", "apart", { gap: 0.1 });
  for (const pair of ["plates cabins", "feet cabins"]) add("C37 " + pair, "apart", { gap: 0.2 });
  for (const pair of ["plates keel", "feet keel", "stair-1 keel"]) add("C37 " + pair, "apart", { gap: 0.05 });
  for (const pair of ["fittings deck-horn", "fittings workspace-overlay", "ladder keel", "chords registry-line"]) add("C38 " + pair, "apart", { gap: 0.05 });
  return inventory;
}
