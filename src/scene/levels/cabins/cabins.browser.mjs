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

    const close = { set, focus: { parts: inside } };
    const pose = step => ({ ...close, camera: "container-step-" + step, container: { step } });
    let first;
    for (let step = 1; step <= 12; step++) {
      const result = await capture("container-step-" + step + "." + set, pose(step), width, height);
      if (step === 1) first = result.fixes;
      picks(result);
      // The racks still to come have no place in the picture.
      if (step < 9) assert.equal(result.read["group-repos"]?.where ?? null, null, "Repos at step " + step);
    }
    // What stands in a rack can be too small from the front, or behind a lead.
    for (const yaw of [0.55, -0.55, 1.6, -1.6, Math.PI]) {
      if (!remaining.size) break;
      picks(await draw({ ...pose(11), yaw }, width, height));
      picks(await draw({ ...level, yaw }, width, height));
    }
    assert.deepEqual([...remaining], [], "Unpickable cabin parts in " + set);
    assert.deepEqual((await draw(pose(1), width, height)).fixes, first, "a return to step 1");
  }
}
