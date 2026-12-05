import assert from "node:assert/strict";

export default async function verify({ parts, capture, draw, expectPick }) {
  const slugs = Object.keys(parts).filter(s => parts[s].level === "02");
  const inside = ["new-cabin", ...slugs.filter(s => parts[s].on === "cabin")];
  for (const set of ["desk", "phone"]) {
    const [width, height] = set === "desk" ? [1920, 1200] : [780, 1688];
    const remaining = new Set(slugs);
    function picks(result) {
      for (const slug of remaining) {
        if (result.read[slug]?.picked !== slug) continue;
        expectPick(result, slug);
        remaining.delete(slug);
      }
    }
    const level = { camera: "cabins", set, focus: { level: "cabins" } };
    const survey = await capture("cabins-" + set, level, width, height);
    for (const slug of slugs) assert.ok(survey.read[slug]?.where, "No cabin-level fix for " + slug);
    picks(survey);

    const close = { camera: "cabin-step-5", set, focus: { parts: inside } };
    let defined;
    for (let step = 1; step <= 5; step++) {
      const result = await capture("cabin-step-" + step + "." + set, { ...close, camera: "cabin-step-" + step, cabin: step / 5 }, width, height);
      if (step === 1) defined = result.fixes;
      picks(result);
    }
    // The roof, keys and rear feet cover other metal from particular angles.
    // Turn the actual view, then read the index at the projected anchor.
    for (const yaw of [0.55, -0.55, 1.6, -1.6, Math.PI]) {
      if (!remaining.size) break;
      picks(await draw({ ...close, cabin: 1, yaw }, width, height));
      picks(await draw({ ...level, yaw }, width, height));
    }
    assert.deepEqual([...remaining], [], "Unpickable cabin parts in " + set);
    const rewind = await draw({ ...close, camera: "cabin-step-1", cabin: 0.2 }, width, height);
    assert.deepEqual(rewind.fixes, defined);
  }
}
