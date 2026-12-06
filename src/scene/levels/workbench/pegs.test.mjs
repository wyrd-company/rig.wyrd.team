import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { assemble, location } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

const parts = Object.fromEntries(Object.entries(readSceneParts()).filter(([, p]) => p.level === "03"));
const evidence = "rack-evidence-publishing";

// The survey builds the real meshes and fittings. Only painting the tag and
// engraving textures needs a canvas when it runs under Node.
const ink = {
  fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {},
  lineTo() {}, arc() {}, stroke() {}, measureText() { return { width: 1 }; },
};

test("each rack instance gives every tool and landmark plate a distinct peg", async () => {
  const defs = await sceneDefinitions();
  // This fixture contains only the bench and its inventory.
  defs.fallbacks.set("bench-deck", ({ frame }) => frame.position.set(0, 34.6, 0));
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  try {
    for (const [scenario, inventory] of Object.entries({
      catalog: parts,
      moved: { ...parts, beholder: { ...parts.beholder, on: evidence } },
      repeated: Object.fromEntries(Object.entries(parts).map(([slug, part]) => [
        slug, part.kind === "landmark" ? { ...part, also_on: [evidence] } : part,
      ]).reverse()),
    })) {
      const model = assemble(inventory, defs);
      const pegs = new Map();
      for (const instances of model.instances.values()) {
        for (const instance of instances) {
          const { carrier, part } = instance;
          if (carrier?.part.kind !== "rack") continue;
          const peg = part.kind === "landmark" ? location(instance, "mount") : instance.frame.getWorldPosition(new Vector3());
          const key = [carrier.part.slug, ...peg.toArray().map(n => n.toFixed(6))].join(" ");
          assert.ok(!pegs.has(key), scenario + ": " + part.slug + " shares " + key + " with " + pegs.get(key));
          pegs.set(key, part.slug);
        }
      }
      const expected = Object.values(inventory).filter(p => p.kind === "tool" || p.kind === "landmark")
        .reduce((total, p) => total + 1 + (p.also_on?.length ?? 0), 0);
      assert.equal(pegs.size, expected, scenario);
    }
  } finally {
    delete globalThis.document;
  }
});
