import assert from "node:assert/strict";
import test from "node:test";
import { assemble } from "../assembly.js";
import { makeBatches } from "../batches.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";

test("a leg paints its mounted copies but leaves the landmarks its role runs in line drawing", async t => {
  // The atlas needs a canvas even though this check reads only the selected slots.
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const parts = readSceneParts();
  const model = assemble(parts, await sceneDefinitions());
  const batches = makeBatches(model);
  const names = ids => new Set(ids.map(id => batches.index.names[id]));

  for (const [leg, part] of Object.entries(parts)) {
    if (part.kind !== "leg") continue;
    await t.test(leg, () => {
      const ids = batches.focusCopies([leg]);
      const pods = Object.keys(parts).filter(slug =>
        parts[slug].kind === "pod" && (parts[slug].on === leg || parts[slug].also_on?.includes(leg)),
      );
      assert.deepEqual(names(ids), new Set([leg, "feet", ...pods]));
      const [copy] = model.instances.get(leg);
      for (const id of ids)
        assert.ok(batches.covers(copy, id), leg + " owns this copy of " + batches.index.names[id]);
    });
  }

  // An explicit landmark still paints itself and everything hanging from it.
  assert.ok(names(batches.focusCopies(["xolotl"])).has("xolotl"));
  const crane = names(batches.focusCopies(["menagerie-crane"]));
  for (const slug of ["menagerie-crane", "toha-template", "new-cabin", "registry-line"])
    assert.ok(crane.has(slug), "the crane should paint " + slug);
});
