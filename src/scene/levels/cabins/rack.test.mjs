import assert from "node:assert/strict";
import test from "node:test";
import { checkSolids } from "../../../../tests/scene/solid-cases.js";
import { solidInventory } from "../../../../tests/scene/solid-inventory.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";
import * as rack from "./rack.solids.js";

test("C19 holds both feet flush with each sill and rejects a sill sunk 5 cm", async t => {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });

  const model = assemble(readSceneParts(), await sceneDefinitions());
  const { joints } = model.instances.get("cabin")[0];
  const inventory = solidInventory(model).filter(row => /^C(1[3-9]|29|3[0-2])\b/.test(row.id));
  const check = () => checkSolids(model, [rack], inventory, [12]);
  const seated = check();
  assert.deepEqual(seated.failures, []);
  assert.equal(seated.passed.filter(key => key.startsWith("C19 ")).length, 26);

  for (let n = 1; n <= 13; n++) {
    const outer = joints.get(`foot-${n}-outer`), aisle = joints.get(`foot-${n}-aisle`);
    const sill = outer.parent;
    assert.equal(aisle.parent, sill);
    const { width, height } = sill.geometry.parameters;
    for (const foot of [outer, aisle]) {
      const bottom = foot.position.y - foot.geometry.parameters.height / 2;
      assert.ok(Math.abs(bottom + height / 2) < 1e-6, "flush foot on cabin " + n);
      const reach = width / 2 - Math.abs(foot.position.x);
      assert.ok(reach >= foot.geometry.parameters.width / 2 && reach <= 1.1, "overhang on cabin " + n);
    }
  }

  // Lower the actual sill at the cut corner, taking both feet with it.
  joints.get("foot-5-outer").parent.position.y -= 0.05;
  const { failures } = check();
  assert.equal(failures.length, 2);
  for (const end of ["outer", "aisle"])
    assert.ok(failures.some(message => message.startsWith("C19 foot-5-" + end + " closed") && message.includes("over 1 cm")), failures.join("\n"));
});
