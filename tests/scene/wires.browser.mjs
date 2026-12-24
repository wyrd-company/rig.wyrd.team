// Capture every assembled route in its wire view. Missing levels and cameras
// are reported so a partial drawing cannot be mistaken for a finished view.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { load } from "js-yaml";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { registry } from "../../src/scene/registry.js";
import { inspectRoutes } from "../../src/scene/routes.js";

export async function captureWires(capture) {
  const defs = await sceneDefinitions();
  const entries = registry(readSceneParts(), defs);
  const { pending } = inspectRoutes(defs, entries);
  const words = load(await readFile(new URL("../../src/content/rig/wires.yml", import.meta.url), "utf8"));
  for (const [wire, { steps }] of Object.entries(words)) {
    const camera = "wire-" + wire;
    const missing = pending.get(wire) ?? [];
    if (!defs.views.has(camera)) missing.push(camera + " camera");
    if (missing.length) {
      console.log("Wire view " + wire + " awaits " + missing.join(", "));
      continue;
    }
    const pose = { camera, set: "desk", focus: { wire, step: null }, ground: "blueprint", container: { step: 11 }, pulse: null };
    const desk = await capture(camera, pose, 1280, 800);
    const phone = await capture(camera + "-phone", { ...pose, set: "phone" }, 390, 844);
    if (wire === "model-exchanges")
      await capture("model-cheek", { ...pose, camera: "model-cheek" }, 1280, 800);
    if (wire === "events" && entries.has("t3-code")) {
      const ends = [4, 5].map(n => {
        const hit = phone.read[wire + "/" + n];
        assert.equal(hit.where.seen, "seen", steps[n - 1].at);
        assert.equal(hit.picked, steps[n - 1].at);
        return hit.where;
      });
      // They are neighbours in one rack. The page moves their 30 px discs apart
      // on leaders, which the site suite measures, and needs two distinct points.
      const apart = Math.hypot(ends[0].x - ends[1].x, ends[0].y - ends[1].y);
      assert.ok(apart >= 8, "the two units are " + apart.toFixed(1) + " px apart");
    }
    for (const [set, frame] of Object.entries({ desk, phone })) {
      let seen = 0;
      for (const [i, { at }] of steps.entries()) {
        const key = wire + "/" + (i + 1);
        const hit = frame.read[key];
        // A distant light can lie outside (or behind) the wire camera.
        if (!hit && at.startsWith("horizon-")) continue;
        assert.ok(hit, key);
        if (hit.where.seen !== "off") {
          assert.equal(hit.where.seen, "seen", key);
          assert.equal(hit.picked, at, key);
          seen++;
        }
        if (at === "visitor") assert.deepEqual(hit, frame.read.visitor);
      }
      assert.ok(seen, wire + " has no pickable steps in its view");
      if (wire === "credentials") assert.equal(seen, steps.length, set + " must fit every Credentials step");
      console.log(camera + " " + set + ": " + seen + " of " + steps.length + " steps visible and picked");
    }
  }
}
