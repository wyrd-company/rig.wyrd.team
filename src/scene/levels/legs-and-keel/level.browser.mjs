import assert from "node:assert/strict";

export default async function verify({ parts, capture, draw }) {
  const level = Object.keys(parts).filter((slug) => parts[slug].level === "01");
  const callouts = level.filter(
    (slug) => parts[slug].kind === "leg" || slug === "openbao-vault" || slug === "xolotl",
  );
  const horizon = Object.keys(parts).filter(
    (slug) => parts[slug].level === "horizon",
  );
  const pose = { camera: "legs", focus: { level: "legs-and-keel" } };
  for (const [set, width, height] of [
    ["desk", 1920, 1200],
    ["phone", 780, 1688],
  ]) {
    const result = await capture(
      "level-01-" + set,
      { ...pose, set },
      width,
      height,
    );
    for (const slug of level)
      assert.ok(result.read[slug]?.where, set + " fix for " + slug);
    for (const slug of callouts)
      assert.equal(result.fixes[slug].seen, "seen", set + " callout for " + slug);
    // The Discord light needs the Deck pod and the trunk has no close view.
    if (set === "desk") {
      assert.equal(result.fixes["deck-pod"].seen, "seen");
      assert.equal(result.fixes["nats-trunk"].seen, "seen");
    }
  }

  // A turn reveals the far-side pods and brings the five lights through
  // the level view. Read the index at the reported anchor itself.
  const waiting = new Set([...level, ...horizon]);
  for (const degrees of [0, 15, 30, 45, 60, 90, 225, 285]) {
    const result = await draw(
      { ...pose, set: "desk", yaw: (degrees * Math.PI) / 180 },
      1440,
      900,
    );
    for (const slug of waiting) {
      const reading = result.read[slug];
      if (reading?.where.seen === "seen" && reading.picked === slug)
        waiting.delete(slug);
    }
  }
  assert.deepEqual(
    [...waiting],
    [],
    "could not pick these parts at their visible anchors",
  );
}
