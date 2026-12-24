// Independent expansion of the-scene.yml, bodies-apart-and-joints-that-meet.
// Rest is the closed pose. One entry per thing at each required pose.
export const byEye = [
  "03 L2 post orientation, L6 rail gaps, L7 Prove lantern",
  "04 B6 eye ring, rack plates and bench view",
  "05a K5 trunk clearance through a stride",
  "05b C2 hanging leads",
  "06 W1 Credentials turn, W2 six wire views",
];
export const designWaiting = ["C5 cabin end"];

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
  }

  for (const rack of ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"]) {
    add("B1 " + rack, "apart", { gap: 0.3 });
    add("B2 " + rack, "apart", { gap: 0.3 });
  }
  add("B3", "apart");
  add("B4", "bears", { future: "beholder.platform" });
  add("B5", "meets", { future: "beholder.bracket" });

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
    add("C11 " + saddle, "apart", { future: "menagerie-crane.plinth" });

  for (let step = 0; step <= 5; step++) {
    add("C1", "meets", { step });
    for (const root of ["vault", "ssh"]) {
      const future = step < 2 ? "wyrwood-roots.cradle-" + root : undefined;
      add("C2 " + root, future ? "bears" : "meets", { step, future });
    }
    add("C3", "apart", { step });
    add("C4", "apart", { step });
  }
  for (const side of ["left", "right"]) {
    add("C6 " + side, "bears");
    add("C7 " + side, "bears");
  }
  add("C8", "meets");
  add("C9", "apart");
  add("C10", "apart");
  return inventory;
}
