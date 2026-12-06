import assert from "node:assert/strict";

export default async function verify({ parts, capture, draw, expectPick }) {
  const slugs = Object.keys(parts).filter(slug => parts[slug].level === "03");
  for (const [set, width, height] of [["desk", 1920, 1200], ["phone", 780, 1688]]) {
    const pose = { camera: "bench", set, focus: { level: "workbench" } };
    const result = await capture("workbench-" + set, pose, width, height);
    for (const slug of slugs) assert.ok(result.read[slug]?.where, set + " Workbench fix for " + slug);

    const remaining = new Set(slugs);
    function readPicks(result) {
      for (const slug of remaining) {
        if (result.read[slug]?.picked === slug) {
          expectPick(result, slug);
          remaining.delete(slug);
        }
      }
    }
    readPicks(result);
    for (const yaw of [Math.PI, Math.PI / 2, -Math.PI / 2, 0.5, -0.5]) {
      if (!remaining.size) break;
      readPicks(await draw({ ...pose, yaw }, width, height));
    }
    // Face the planning rack squarely to resolve gh's five separate contacts.
    if (remaining.size) readPicks(await draw({ ...pose, camera: "rack" }, width, height));
    assert.deepEqual([...remaining], [], set + " Workbench parts hidden at every tested angle");
  }
}
