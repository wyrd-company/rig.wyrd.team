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
    const held = wire === "model-exchanges" || wire === "events";
    const pose = { camera, set: "desk", focus: { wire, step: held ? null : defs.routes.get(wire).cabin },
      ground: "blueprint", pulse: held ? null : 1 };
    const frame = await capture(camera, pose, 1280, 800);
    if (wire === "model-exchanges") {
      await capture(camera + "-phone", { ...pose, set: "phone" }, 390, 844);
      await capture("model-cheek", { ...pose, camera: "model-cheek" }, 1280, 800);
    }
    // The preview fittings use different positions until the cabin is installed.
    if (wire === "events" && entries.has("cabin-shell")) {
      const phone = await capture(camera + "-phone", { ...pose, set: "phone" }, 390, 844);
      const ends = [4, 5].map(n => {
        const hit = phone.read[wire + "/" + n];
        assert.equal(hit.where.seen, "seen", steps[n - 1].at);
        assert.equal(hit.picked, steps[n - 1].at);
        return hit.where;
      });
      // Stock step markers are 30 px across. Keep both clickable discs distinct.
      assert.ok(Math.hypot(ends[0].x - ends[1].x, ends[0].y - ends[1].y) >= 30);
    }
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
    console.log(camera + ": " + seen + " of " + steps.length + " steps visible and picked");
  }
}
