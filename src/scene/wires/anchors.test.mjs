import assert from "node:assert/strict";
import test from "node:test";
import { Color, LessEqualDepth, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { colors } from "../../proof/tokens.js";
import { edgeSide, fit, fixFrom, wholeBox } from "../../rig/frame-fit.ts";
import { placeMarkers } from "../../rig/marker-layout.ts";
import { makeCables } from "../cables.js";
import { centreline } from "./span.js";
import { withoutPixels } from "../../../tests/scene/paintless.js";
import { rest } from "../motion-paths.js";
import { placeCamera } from "../camera.js";
import { inspectScene } from "../checkpoint.js";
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

test("the Ingress brackets have blueprint arms and brass retaining rings", async t => {
  const { model, ready, defs } = await assembly(t);
  model.pose({ ...rest, container: { step: 11 } });
  const cables = makeCables(model, defs);
  t.after(() => cables.dispose());
  cables.draw({ focus: { wire: "ingress" } }, new PerspectiveCamera(), 844);
  const [lead] = ready.get("ingress").cables;
  const count = token => cables.scene.children.find(mesh =>
    mesh.visible && mesh.isInstancedMesh && mesh.material.color?.equals(new Color(colors[token])))?.count;
  assert.equal(count("blueprint-line"), lead.filter(pin => pin.foot).length);
  assert.equal(count("rig-brass"), 2 * (lead.length - 1));
});

test("the phone sheet marks each Credentials step and keeps the close exchange fittings in view", async t => {
  const { model, ready, defs } = await assembly(t);
  model.pose({ ...rest, container: { step: 11 } });
  // The open panel may cover an unnumbered end. Every numbered step must
  // remain in view or have an edge marker, including each numbered end.
  const box = { width: 390, height: 844, clear: { left: 16, right: 16, top: 56, bottom: 591 } };
  const camera = new PerspectiveCamera(32, 1, 0.5, 2400);
  const cables = makeCables(model, defs);
  t.after(() => cables.dispose());
  const view = wire => {
    const focal = placeCamera(camera, defs.views, { camera: "wire-" + wire, set: "phone", yaw: 0 }, wholeBox(box));
    cables.draw({ focus: { wire } }, camera, box.height);
    return fit({ ...box, focal }, box);
  };
  function entry(pin) {
    const p = endpoint(model, defs, pin).position.project(camera);
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1, "full view loses " + pin.at);
    return [(1 + p.x) / 2, (1 - p.y) / 2, 1];
  }

  const placed = view("credentials");
  const edgeSteps = { "credentials/1": "bottom", "credentials/3": "top" };
  const marks = ready.get("credentials").steps.map((_, i) => {
    const name = "credentials/" + (i + 1), step = cables.steps.get(name);
    assert.ok(step?.marker.visible, name);
    const fix = fixFrom([...entry(step.wp), step.projectRoute(camera)], placed);
    if (fix.seen === "off") {
      assert.ok(fix.edge, name);
      assert.equal(edgeSide(fix, placed), edgeSteps[name], name);
    }
    const [x, y] = fix.edge ?? [fix.x, fix.y];
    return { x, y, pin: { width: 30, height: 30 } };
  });
  assert.equal(placeMarkers(marks, placed).length, marks.length);

  // The unnumbered host agent at the foot must be visible in the whole frame.
  const branch = ready.get("credentials").cables[0].at(-1);
  entry(branch);
  const toFoot = endpoint(model, defs, branch).position.sub(camera.position);
  const ray = new Raycaster(camera.position, toFoot.clone().normalize(), 0, toFoot.length() - 0.08);
  for (const { box, mesh } of obstacles(model)) {
    if (ray.ray.intersectsBox(box)) assert.equal(ray.intersectObject(mesh, false).length, 0, "the unmarked foot is hidden");
  }

  const exchange = view("model-exchanges");
  const [request, voice, record] = ready.get("model-exchanges").cables;
  for (const pin of [request.at(-1), voice[0], record[1], record.at(-1)]) {
    assert.equal(fixFrom(entry(pin), exchange).seen, "seen", pin.at);
  }
});

function runLength(run, at) {
  let metres = 0;
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i], points = centreline(at(a), at(b), a, b);
    for (let j = 1; j < points.length; j++) metres += points[j - 1].distanceTo(points[j]);
  }
  return metres;
}

test("Events changes runs at NATS and Skills lights the rack without crossing the gap", async t => {
  const { model, ready, defs } = await assembly(t);
  model.pose({ ...rest, container: { step: 11 } });
  const camera = new PerspectiveCamera(), cables = makeCables(model, defs);
  t.after(() => cables.dispose());
  const at = wp => endpoint(model, defs, wp).position;
  for (const wire of ["events", "skills"]) {
    const route = ready.get(wire), [outside, inside] = route.cables;
    const arrival = at(inside?.[0] ?? route.steps.at(-1));
    const threshold = runLength(outside, at) / route.cables.map(run => runLength(run, at)).reduce((a, b) => a + b);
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

test("selecting a wire in the inspection view plays each handoff within 100 ms", async t => {
  const { model, ready, defs } = await assembly(t);
  const cables = makeCables(model, defs), camera = new PerspectiveCamera();
  t.after(() => cables.dispose());

  // Run the inspection page's own select handler and animation loop. Replace
  // only the clock, controls and WebGL submission, keeping the assembled wires.
  let now = 0, frame, progress;
  t.mock.method(performance, "now", () => now);
  document.fonts = { load() {} };
  const globals = {
    window: new EventTarget(), location: { search: "" },
    matchMedia: () => ({ matches: false }), Option: class {},
    requestAnimationFrame: callback => { frame = callback; },
  };
  Object.assign(globalThis, globals);
  t.after(() => { for (const name of Object.keys(globals)) delete globalThis[name]; });
  const view = Object.assign(new EventTarget(), { replaceChildren() {} });
  const controls = {
    canvas: Object.assign(new EventTarget(), { clientWidth: 960, clientHeight: 600, style: {} }),
    "[data-view]": view, "[name=curve]": { add() {} }, "[name=shortest]": {}, "[name=longest]": {},
    "[data-line]": {}, "[data-next]": {}, "[data-prev]": {},
  };
  const root = { querySelector: key => controls[key], dataset: {} };
  const stage = {
    resize() {}, sampleIndex() {},
    get wireLength() { return cables.length; },
    drawPose(pose) {
      model.pose(pose);
      cables.draw(pose, camera, 600);
      progress = pose.pulse;
    },
  };
  await inspectScene(root, readSceneParts(), { createScene: () => stage, scene: defs });
  function tick(ms = 20) {
    const draw = frame;
    frame = null;
    draw(now += ms);
  }
  for (const wire of ["events", "skills"]) {
    view.value = "wire-" + wire;
    view.dispatchEvent(new Event("change"));
    tick();
    assert.equal(progress, 0, wire + " starts at the first fitting");
    const { cables: [outside, inside], steps } = ready.get(wire);
    const at = pin => endpoint(model, defs, pin).position;
    const arrival = at(inside?.[0] ?? steps.at(-1));
    const lamp = cables.scene.children.find(o => o.renderOrder === 0 && o.position.distanceTo(arrival) < 1e-8);
    assert.equal(lamp.visible, false, wire);
    const distance = runLength(outside, at);
    const marker = cables.steps.get(wire + "/5").marker;
    if (!inside) assert.notEqual(marker.material.color.getHex(), lamp.material.color.getHex());
    let first, lit, last = 0, insideSeen = false;
    const deadline = now + 20000;
    while (frame && now < deadline) {
      const ms = progress > 0.2 && progress < 0.4 ? 160 : 20;
      tick(ms);
      if (progress > 0) first ??= now - ms;
      const metres = progress * stage.wireLength;
      if (progress > 0 && progress < 1) assert.ok(Math.abs(metres - last - ms * 58 / 1000) < 1e-6, wire);
      if (lamp.visible) lit ??= now;
      if (lamp.visible && progress < 1) insideSeen = true;
      last = metres;
    }
    assert.equal(progress, 1, wire + " reaches the last fitting");
    assert.equal(frame, null, wire + " stops requesting frames");
    const delay = lit - (first + distance / 58 * 1000);
    assert.ok(delay >= -1e-6 && delay <= 100, wire + " arrival in " + delay + " ms");
    assert.equal(insideSeen, !!inside, wire);
    if (!inside) assert.equal(marker.material.color.getHex(), lamp.material.color.getHex());
    assert.ok(lamp.visible && !cables.scene.children.some(o => o.renderOrder === 2 && o.visible));
  }
});
