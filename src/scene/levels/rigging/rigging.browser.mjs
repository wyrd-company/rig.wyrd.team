import assert from "node:assert/strict";

export default async function verify({ parts, draw, capture, expectPick }) {
  const level = Object.keys(parts).filter(slug => parts[slug].level === "04");
  for (const set of ["desk", "phone"]) {
    const [width, height] = set === "desk" ? [1920, 1200] : [780, 1688];
    const pose = { set, camera: "mast", focus: { level: "rigging" } };
    const overview = await capture("rigging-" + set, pose, width, height);
    const waiting = new Set(level);
    for (const slug of level) assert.ok(overview.read[slug]?.where, "Missing mast fix for " + slug);
    function read(result) {
      for (const slug of waiting) {
        if (result.read[slug]?.picked !== slug || result.read[slug].where.seen !== "seen") continue;
        expectPick(result, slug);
        waiting.delete(slug);
      }
    }
    read(overview);
    // Neighbouring lanterns and the far side of the ladder cover one another.
    for (const yaw of [0.8, -0.8, 1.6, -1.6, Math.PI]) {
      if (!waiting.size) break;
      read(await draw({ ...pose, yaw }, width, height));
    }
    for (const camera of ["Merge", "Prove", "Review", "Own", "Frame"]) {
      if (!waiting.size) break;
      read(await draw({ ...pose, camera }, width, height));
    }
    assert.deepEqual([...waiting], [], "Unpickable rigging in " + set);
  }
}
