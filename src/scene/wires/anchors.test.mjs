import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { endpoint, obstacles, prepared } from "../../../tests/scene/clearance.js";
import { surfaceIntervals } from "../../../tests/scene/clearance-distance.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";

test("the same casting holds each fairlead as the Rig walks, opens and separates", async t => {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (obj, key) => obj[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const defs = await sceneDefinitions();
  const { model, ready } = prepared(readSceneParts(), defs);
  const mounts = new Map(), distance = 0.001;
  for (const [stride, cabin, apart] of [[0, 0, 0], [0.95, 0.52, 0.5], [0.2, 1, 1]]) {
    model.pose({ stride, cabin, apart });
    const meshes = obstacles(model);
    for (const [name, route] of ready) for (const wp of route.cables.flat()) {
      if (!wp.offset) continue;
      assert.ok(wp.foot, name + " has an unsupported bend at " + wp.at);
      const p = endpoint(model, defs, { ...wp, offset: wp.foot }).position;
      const direction = new Vector3(1, 0, 0), q = p.clone().addScaledVector(direction, distance);
      const candidates = meshes.filter(m => (!mounts.has(wp) || mounts.get(wp).includes(m.node)) &&
        m.box.distanceToPoint(p) <= distance && surfaceIntervals(m.mesh, p, q, direction, [], distance, distance)
          .some(([lo, hi]) => lo <= 0 && hi >= 0));
      assert.ok(candidates.length, name + " fairlead detached at " + wp.at + " " + wp.offset);
      mounts.set(wp, candidates.map(m => m.node));
    }
  }
});
