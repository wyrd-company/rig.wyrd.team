import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { rest } from "../motion-paths.js";
import { placeCamera } from "../camera.js";
import { endpoint, obstacles, prepared, waypointShown } from "../../../tests/scene/clearance.js";
import { surfaceIntervals } from "../../../tests/scene/clearance-distance.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";

async function assembly(t) {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (obj, key) => obj[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const defs = await sceneDefinitions();
  const { model, ready } = prepared(readSceneParts(), defs);
  return { model, ready, defs };
}

test("the same casting holds each fairlead as the Rig walks, opens and separates", async t => {
  const { model, ready, defs } = await assembly(t);
  const mounts = new Map(), distance = 0.001;
  for (const pose of [rest, { stride: 0.95 }, { apart: 1 }, { container: { step: 11 } }, { container: { step: 5 } }]) {
    model.pose({ ...rest, ...pose });
    const meshes = obstacles(model);
    for (const [name, route] of ready) for (const wp of route.cables.filter(run => run.every(pin => waypointShown(model, pin))).flat()) {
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

test("the phone sheet leaves the Credentials ends and the close exchange fittings in view", async t => {
  const { model, ready, defs } = await assembly(t);
  model.pose({ ...rest, container: { step: 11 } });
  // The open wire panel takes up to 70% of the phone viewport.
  const box = { width: 390, height: 844, clear: { left: 16, right: 16, top: 56, bottom: 591 } };
  const camera = new PerspectiveCamera(32, 1, 0.5, 2400);
  function check(wire, pins) {
    placeCamera(camera, defs.views, { camera: "wire-" + wire, set: "phone", yaw: 0 }, box);
    for (const pin of pins) {
      const p = endpoint(model, defs, pin).position.project(camera);
      const x = (1 + p.x) * box.width / 2, y = (1 - p.y) * box.height / 2;
      assert.ok(Math.abs(p.z) <= 1 && x >= box.clear.left && x <= box.width - box.clear.right &&
        y >= box.clear.top && y <= box.height - box.clear.bottom, wire + " loses " + pin.at + "." + pin.fitting);
    }
  }
  check("credentials", ready.get("credentials").cables.flatMap(run => [run[0], run.at(-1)]));
  const [request, voice, record] = ready.get("model-exchanges").cables;
  check("model-exchanges", [request.at(-1), voice[0], record[1], record.at(-1)]);
});
