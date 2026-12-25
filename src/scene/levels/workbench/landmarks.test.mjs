import assert from "node:assert/strict";
import test from "node:test";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble, location } from "../../assembly.js";
import { makeBatches } from "../../batches.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

test("the deck carries the hardware even when its plate moves to a different rack", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), parts = readSceneParts();
  const landmarks = ["boat", "beholder", "deck-horn", "seek-light"];
  const old = assemble(parts, defs);
  for (const name of landmarks) parts[name].on = "rack-evidence-publishing";
  const model = assemble(parts, defs), batches = makeBatches(model);
  for (const name of landmarks) {
    const [before] = old.instances.get(name), [after] = model.instances.get(name);
    assert.ok(location(before).distanceTo(location(after)) < 1e-8, name);
    assert.ok(location(before, "mount").distanceTo(location(after, "mount")) > 1, name);
    assert.deepEqual(batches.carriers(name).map(id => batches.index.names[id]), ["bench-deck"]);
  }
});
