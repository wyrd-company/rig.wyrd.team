import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Vector3 } from "three";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { meets } from "../../../../tests/scene/solid-geometry.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

test("the deck carries the crane and the shelf extends past both outboard feet", async t => {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });

  const model = assemble(readSceneParts(), await sceneDefinitions());
  const { part, body, joints } = model.instances.get("menagerie-crane")[0];
  assert.equal(part.on, "leg-04-menagerie");
  assert.equal(body.fixedTo, "overlay-deck");

  const bounds = node => new Box3().setFromObject(node, true);
  const deck = bounds(model.instances.get("overlay-deck")[0].joints.get("deck"));
  const shelf = bounds(joints.get("shelf"));
  const bracket = bounds(joints.get("bracket"));
  const epsilon = 1e-6;
  assert.ok(Math.abs(shelf.max.y - deck.max.y) < epsilon, "shelf flush with deck");
  assert.ok(shelf.max.y - shelf.min.y >= 0.1 - epsilon, "shelf thickness");
  assert.ok(Math.abs(bracket.max.y - shelf.min.y) < epsilon, "bracket top level with shelf underside");

  // Follow the bracket if it slides along the cut while staying at the same height.
  const paint = obstacles(model);
  const mesh = name => paint.filter(item => item.node === joints.get(name));
  const at = bracket.getCenter(new Vector3()).setY(bracket.max.y);
  const gap = meets(mesh("bracket"), mesh("shelf"), { at, direction: new Vector3(0, 1, 0) });
  assert.equal(gap, undefined, "bracket top meets shelf underside: " + gap?.reason);

  for (const side of ["left", "right"]) {
    const foot = bounds(joints.get("outboard-" + side));
    assert.ok(foot.min.x - shelf.min.x >= 0.1 - epsilon, side + " foot at left edge");
    assert.ok(shelf.max.x - foot.max.x >= 0.1 - epsilon, side + " foot at right edge");
    assert.ok(foot.min.z - shelf.min.z >= 0.1 - epsilon, side + " foot at outer edge");
  }
});
