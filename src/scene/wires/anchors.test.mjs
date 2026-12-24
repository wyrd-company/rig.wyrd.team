import assert from "node:assert/strict";
import test from "node:test";
import { LessEqualDepth, PerspectiveCamera, Vector3 } from "three";
import { makeCables } from "../cables.js";
import { centreline } from "./span.js";
import { withoutPixels } from "../../../tests/scene/paintless.js";
import { rest } from "../motion-paths.js";
import { placeCamera } from "../camera.js";
import { endpoint, obstacles, prepared, waypointShown } from "../../../tests/scene/clearance.js";
import { surfaceIntervals } from "../../../tests/scene/clearance-distance.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";

async function assembly(t) {
  withoutPixels(t);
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

test("Events changes runs at NATS and Skills lights the rack without crossing the gap", async t => {
  const { model, ready, defs } = await assembly(t);
  model.pose({ ...rest, container: { step: 11 } });
  const camera = new PerspectiveCamera(), cables = makeCables(model, defs);
  t.after(() => cables.dispose());
  const at = wp => endpoint(model, defs, wp).position;
  function length(run) {
    let metres = 0;
    for (let i = 1; i < run.length; i++) {
      const a = run[i - 1], b = run[i], points = centreline(at(a), at(b), a, b);
      for (let j = 1; j < points.length; j++) metres += points[j - 1].distanceTo(points[j]);
    }
    return metres;
  }
  for (const wire of ["events", "skills"]) {
    const route = ready.get(wire), [outside, inside] = route.cables;
    const arrival = at(inside?.[0] ?? route.steps.at(-1));
    const threshold = length(outside) / route.cables.map(length).reduce((a, b) => a + b);
    const draw = pulse => cables.draw({ focus: { wire }, pulse }, camera, 844);
    draw(threshold - 0.0001);
    const lamp = cables.scene.children.find(o => o.position.distanceTo(arrival) < 1e-8 && o.renderOrder === 0);
    assert.equal(lamp.visible, false, wire);
    draw(threshold - 1e-9);
    const head = cables.scene.children.find(o => o.visible && o.renderOrder === 2);
    assert.ok(head.position.distanceTo(at(outside.at(-1))) < 1e-6, wire);
    draw(threshold);
    assert.equal(lamp.visible, true, wire);
    if (inside) {
      draw(threshold + 1e-8);
      assert.ok(head.position.distanceTo(arrival) < 1e-5);
    } else {
      const step = cables.steps.get("skills/5");
      assert.deepEqual(step.projectRoute(camera), []);
      assert.ok(step.marker.position.distanceTo(arrival) < 1e-8);
    }
  }
});

test("the strip takes a traced cable only once its socket is ready, except for the loose lead", async t => {
  const { model, defs } = await assembly(t);
  const camera = new PerspectiveCamera(), cables = makeCables(model, defs);
  t.after(() => cables.dispose());
  for (const step of [10, 11, 1]) {
    model.pose({ ...rest, container: { step } });
    for (const wire of ["ingress", "telemetry", "model-exchanges"]) {
      cables.draw({ focus: { wire }, pulse: null }, camera, 844);
      const jacket = cables.scene.children.find(o => o.isInstancedMesh && o.visible && o.material.depthFunc === LessEqualDepth && o.material.isShaderMaterial);
      const expected = cables.ready.get(wire).cables.filter((_, i) => step === 11 || wire === "telemetry" || i > 0);
      let count = 0;
      for (const run of expected) for (let i = 1; i < run.length; i++) {
        const a = run[i - 1], b = run[i];
        count += centreline(endpoint(model, defs, a).position, endpoint(model, defs, b).position, a, b).length - 1;
      }
      assert.equal(jacket.count, count, wire + " at " + step);
    }
  }
});
