import assert from "node:assert/strict";
import test from "node:test";
import { Color, CurvePath, LessEqualDepth, LineCurve3, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { colors } from "../../proof/tokens.js";
import { edgeSide, fit, fixFrom, wholeBox } from "../../rig/frame-fit.ts";
import { placeMarkers } from "../../rig/marker-layout.ts";
import { makeCables, pulseClock } from "../cables.js";
import { centreline } from "./span.js";
import { withoutPixels } from "../../../tests/scene/paintless.js";
import { rest } from "../motion-paths.js";
import { placeCamera } from "../camera.js";
import { inspectScene } from "../checkpoint.js";
import { endpoint, obstacles, prepared, waypointShown } from "../../../tests/scene/clearance.js";
import { screenSegment } from "../../../tests/scene/wire-crossings.js";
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

test("a run behind the eye takes no time and the clock describes its measured picture", () => {
  const camera = new PerspectiveCamera(90, 1, 0.5, 100);
  const run = (start, z) => ({ start, points: [new Vector3(-1, 0, z), new Vector3(1, 0, z)] });
  const clock = pulseClock([run(0, -4), run(2, 4), run(4, -4)], 6, camera);
  camera.rotateY(Math.PI);
  camera.updateMatrixWorld();
  assert.ok(Math.abs(clock(0.3) - 1 / 6) < 1e-8);
  assert.ok(Math.abs(clock(0.9) - 5 / 6) < 1e-8);
  assert.equal(clock(1.2), 1);
});

test("resuming a short run spends only its remaining picture time and skips hidden cable ahead", () => {
  const camera = new PerspectiveCamera(90, 1, 0.5, 100);
  const run = (start, z) => ({ start, points: [new Vector3(-1, 0, z), new Vector3(1, 0, z)] });
  const paths = [run(0, -4), run(2, 4), run(4, -4), run(6, 4)];
  const resume = position => pulseClock(paths, 8, camera, position);
  // Halfway along the first 0.6 s run, 0.3 s remain before the third starts.
  const halfway = resume(1 / 8);
  assert.equal(halfway(0), 1 / 8);
  assert.ok(Math.abs(halfway(0.15) - 1.5 / 8) < 1e-8);
  assert.equal(halfway(0.3), 4 / 8);
  assert.equal(resume(3 / 8)(0), 4 / 8);
  assert.equal(resume(7 / 8)(0), 1);
});

// Build an independent ruler in picture widths from the crossing test's clipped strokes.
function pictureRun(run, at, camera, picture) {
  const path = new CurvePath();
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i], points = centreline(at(a), at(b), a, b);
    for (let j = 1; j < points.length; j++) {
      const ends = screenSegment(points[j - 1], points[j], camera);
      if (ends) path.add(new LineCurve3(...ends.map(picture)));
    }
  }
  return path;
}

async function inspection(t, width, height, reduced = false) {
  const { model, ready, defs } = await assembly(t);
  const cables = makeCables(model, defs), camera = new PerspectiveCamera(32, 1, 0.5, 2400);
  t.after(() => cables.dispose());

  // Run the inspection page's own select handler and animation loop. Replace
  // only the clock, controls and WebGL submission, keeping the assembled wires.
  let now = 0, frame, progress, start, yaw;
  t.mock.method(performance, "now", () => now);
  document.fonts = { load() {} };
  const globals = {
    window: new EventTarget(), location: { search: "" },
    matchMedia: () => ({ matches: reduced }), Option: class { remove() {} },
    requestAnimationFrame: callback => { frame = callback; },
  };
  Object.assign(globalThis, globals);
  t.after(() => { for (const name of Object.keys(globals)) delete globalThis[name]; });
  const view = Object.assign(new EventTarget(), { replaceChildren() {}, add() {} });
  const controls = {
    canvas: Object.assign(new EventTarget(), { clientWidth: width, clientHeight: height, style: {}, setPointerCapture() {} }),
    "[data-view]": view, "[name=curve]": { add() {} }, "[name=shortest]": {}, "[name=longest]": {},
    "[data-line]": {}, "[data-next]": {}, "[data-prev]": {},
  };
  const root = { querySelector: key => controls[key], dataset: {} };
  const stage = {
    resize(box) { ({ width, height } = box); }, sampleIndex() {},
    drawPose(pose, seconds, measurePulse) {
      model.pose(pose);
      placeCamera(camera, defs.views, pose, wholeBox({ width, height }));
      if (measurePulse) start ??= now;
      cables.draw(pose, camera, height, false, measurePulse);
      progress = pose.pulse;
      yaw = pose.yaw;
    },
  };
  await inspectScene(root, readSceneParts(), { createScene: () => stage, scene: defs });
  function tick(ms = 20) {
    const draw = frame;
    frame = null;
    draw(now += ms);
  }
  const at = pin => endpoint(model, defs, pin).position;
  const picture = p => new Vector3(p.x / 2, p.y * height / (2 * width), 0);
  const { canvas } = controls;
  function changeView(change) {
    if (change === "turn" || change === "back") {
      canvas.onpointerdown({ button: 0, isPrimary: true, pointerId: 1, clientX: 0 });
      canvas.onpointermove({ pointerId: 1, clientX: change === "turn" ? -width : width });
      canvas.onpointercancel({ pointerId: 1 });
    } else {
      canvas.clientWidth = change === "phone" ? 390 : 960;
      canvas.clientHeight = change === "phone" ? 844 : 600;
      window.dispatchEvent(new Event("resize"));
    }
  }
  return (wire, change) => {
    view.value = "wire-" + wire;
    view.dispatchEvent(new Event("change"));
    tick();
    const { cables: runs, steps } = ready.get(wire);
    const arrival = runs.find(run => run[0].lights)?.[0] ?? steps.find(step => step.reached === "inside");
    const lamp = arrival && cables.scene.children.find(o => o.renderOrder === 0 && o.position.distanceTo(at(arrival)) < 1e-8);
    if (wire === "events" || wire === "skills") assert.ok(lamp, wire);
    const bead = () => cables.scene.children.find(o => o.visible && o.renderOrder === 2);
    if (reduced) {
      assert.ok(lamp.visible && !bead(), wire);
      assert.equal(frame, null);
      return;
    }
    assert.equal(progress, 0, wire + " starts at the first fitting");
    const marker = cables.steps.get(wire + "/5")?.marker;
    if (wire === "skills") assert.notEqual(marker.material.color.getHex(), lamp.material.color.getHex());
    const samples = [];
    let beforeChange, firstStep;
    start = undefined;
    const deadline = now + 20000;
    while (frame && now < deadline) {
      const ms = samples.length === 5 && wire === "ingress" ? 160 : 20;
      tick(ms);
      const head = bead()?.position.clone().project(camera);
      if (start == null) {
        if (lamp) assert.equal(lamp.visible, false, wire);
        continue;
      }
      samples.push({ seconds: (now - start) / 1000, progress, head, lit: lamp?.visible });
      if (change && samples.length === 2) {
        beforeChange = bead().position.clone();
        changeView(change);
      } else if (change && samples.length === 3) {
        if (change === "turn") assert.ok(yaw > 0);
        else assert.equal(width, 390);
        // Compare both bead positions under the new camera.
        firstStep = picture(beforeChange.project(camera)).distanceTo(picture(head)) * width;
      }
    }
    assert.equal(progress, 1, wire + " reaches the last fitting");
    assert.equal(frame, null, wire + " stops requesting frames");
    if (lamp) assert.ok(lamp.visible && !bead(), wire);
    if (wire === "skills") assert.equal(marker.material.color.getHex(), lamp.material.color.getHex());
    if (wire === "telemetry") assert.ok(bead().position.distanceTo(at(runs.at(-1).at(-1))) < 1e-8);
    const paths = runs.map(run => pictureRun(run, at, camera, picture));
    const metres = runs.map(run => runLength(run, at));
    const total = metres.reduce((a, b) => a + b);
    let distance = 0;
    const ends = metres.map(length => (distance += length) / total);
    const times = ends.map(end => samples.find(s => s.progress >= end - 1e-9).seconds);
    t.diagnostic(wire + " finishes at " + times.join(", ") + " seconds");
    if (change) {
      changeView(change === "turn" ? "back" : "desk");
      tick();
      assert.equal(progress, 1, "a finished pulse stays finished");
      assert.equal(frame, null);
    }
    return { wire, samples, picture, paths, times, firstStep };
  };
}

for (const change of ["turn", "phone"]) {
  const action = change === "turn" ? "turn to the left limit" : "resize to phone";
  test("Model exchanges keeps going in the picture after a " + action, async t => {
    const play = await inspection(t, 960, 600);
    const { samples } = play("model-exchanges", change);
    const outside = samples.filter(({ progress, head }) => progress < 1 &&
      Math.max(Math.abs(head.x), Math.abs(head.y), Math.abs(head.z)) > 1 + 1e-8);
    assert.equal(outside.length, 0, outside.length + " draws outside the picture");
    for (let i = 1; i < samples.length; i++) {
      assert.ok(samples[i].progress >= samples[i - 1].progress, "the pulse cannot go back");
    }
  });
}

test("Skills keeps its place and takes the phone pace immediately after a resize", async t => {
  const play = await inspection(t, 960, 600);
  const { samples, firstStep } = play("skills", "phone");
  assert.ok(Math.abs(firstStep - 0.02 * 0.7 * 390) < 0.1, "first phone step " + firstStep + " px");
  assert.ok(samples.at(-1).seconds > 2);
});

for (const [set, width, height] of [["desk", 960, 600], ["phone", 390, 844]]) {
  test("inspection pulses on " + set, async t => {
    const play = await inspection(t, width, height);
    const traces = ["events", "skills", "telemetry", "model-exchanges", "credentials", "ingress"].map(wire => play(wire));
    await t.test("the bead travels equal picture distances in equal time within each run", () => {
      for (const { wire, samples, picture, paths } of traces) {
        let start = 0;
        for (const path of paths) {
          const duration = Math.max(0.6, path.getLength() / 0.7);
          for (const { seconds, head } of samples) {
            if (seconds < start || seconds >= start + duration - 1e-9) continue;
            const expected = path.getPoint((seconds - start) / duration);
            assert.ok(head && picture(head).distanceTo(expected) * width < 0.1, wire + " at " + seconds + " s");
          }
          start += duration;
        }
        assert.ok(Math.abs(samples.at(-1).seconds - start) < 0.021, wire);
      }
    });
    await t.test("every visible run lasts at least 0.6 seconds", () => {
      for (const { wire, times } of traces) for (const [i, end] of times.entries()) {
        assert.ok(end - (times[i - 1] ?? 0) >= 0.6 - 1e-9, wire + " run " + (i + 1));
      }
    });
    await t.test("no draw spends time on cable outside the picture", () => {
      for (const { wire, samples } of traces) for (const { seconds, head, progress } of samples) {
        if (progress === 1) continue;
        assert.ok(head && Math.max(Math.abs(head.x), Math.abs(head.y), Math.abs(head.z)) <= 1 + 1e-8, wire + " at " + seconds + " s");
      }
    });
    await t.test("handoffs light on the first draw to reach the end of the outside run", () => {
      for (const { wire, samples, paths } of traces.filter(trace => ["events", "skills"].includes(trace.wire))) {
        const arrival = Math.max(0.6, paths[0].getLength() / 0.7);
        for (const { seconds, lit } of samples) assert.equal(lit, seconds >= arrival, wire + " at " + seconds + " s");
      }
    });
  });

  test("reduced motion lights both handoffs immediately on " + set, async t => {
    const play = await inspection(t, width, height, true);
    play("events");
    play("skills");
  });
}
