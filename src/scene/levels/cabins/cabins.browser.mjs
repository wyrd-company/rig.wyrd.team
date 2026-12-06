import assert from "node:assert/strict";

export default async function verify({ page, parts, capture, draw, expectPick }) {
  // The runner opens a fresh page for each level. Use the proof camera when
  // this checkout does not yet include the corresponding scene view.
  await page.evaluate(async () => {
    const { scene } = await import("/src/scene/index.js");
    const { places } = await import("/src/proof/places.js");
    const { phoneCameras } = await import("/src/proof/shots.js");
    for (const name of ["cabins", ...[1, 2, 3, 4, 5].map(step => "cabin-step-" + step)]) {
      if (scene.views.has(name)) continue;
      const shot = name === "cabins" ? "cabins" : "cabin";
      const { eye, target, fov, width, far, cx = 0.54, cy = 0.45 } = places[shot];
      const [phoneEye, phoneTarget, phoneFov] = phoneCameras[shot] ?? [eye, target, fov];
      scene.views.set(name, {
        desk: { eye, target, fov, width, far, focal: [cx, cy] },
        phone: { eye: phoneEye, target: phoneTarget, fov: phoneFov, width: phoneCameras[shot] ? 0.01 : width, far, focal: [0.5, 0.5] },
      });
    }
  });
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
