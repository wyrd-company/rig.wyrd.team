import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import yaml from "js-yaml";
import { assemble } from "../assembly.js";
import { makeBatches } from "../batches.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { shotPose } from "../shot-pose.js";

// The landing brief names these parts before the tour copy has callout text.
const subjects = {
  Frame: ["kaizen-locker", "lantern-designing"],
  Own: ["lantern-task-authoring", "lantern-task-ownership", "lantern-epic-planning", "lantern-epic-orchestration"],
  Prove: ["lantern-executing", "lantern-boat", "lantern-public-assets", "lantern-reporting"],
  Review: ["plumb-line", "lantern-review", "lantern-standards"],
  Merge: ["skills-repository", "instruction-pennants", "pennant-core", "pennant-harness", "pennant-workspace", "pennant-repository"],
};

test("each landing paints its callouts and exactly the figure on that landing", async t => {
  // The batcher needs a canvas for the label atlas. Only paint IDs matter here.
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const definitions = await sceneDefinitions();
  const parts = readSceneParts();
  const model = assemble(parts, definitions);
  const batches = makeBatches(model);
  const places = yaml.load(readFileSync(new URL("../../content/rig/places.yml", import.meta.url), "utf8"));
  for (const [key, required] of Object.entries(subjects)) {
    const place = places[key.toLowerCase()];
    const focus = shotPose(key, key, "desk", null, definitions, parts).focus;
    const ids = batches.focusCopies(focus.parts);
    const painted = ids.map(id => batches.index.names[id]);
    for (const part of [...required, ...place.callouts.map(callout => callout.part)]) {
      assert.ok(painted.includes(part), key + " should paint " + part);
    }
    const actor = model.instances.get("operators-and-agents").find(copy => copy.carrier?.part.slug === place.part);
    const actors = ids.filter(id => batches.index.names[id] === "operators-and-agents");
    assert.equal(actors.length, 1, key);
    assert.ok(batches.covers(actor, actors[0]), key + " should paint its own figure");
  }
});
