import { WebGLRenderer } from "three";
import { makeRenderer } from "../proof/render.js";
import { makePartIndex } from "../proof/part-index.js";
import { fixFrom, wholeBox } from "../rig/frame-fit.ts";
import { assemble, location, shown } from "./assembly.js";
import { makeBatches } from "./batches.js";
import { makeCables } from "./cables.js";
import { scenery } from "./scenery.js";
import { placeCamera } from "./camera.js";
import { rest } from "./motion-paths.js";

export const standing = {
  set: "desk",
  camera: "legs",
  yaw: 0,
  focus: null,
  ground: "dusk",
  container: rest.container,
  pulse: null,
  apart: 0,
  stride: 0,
};

// focus-change in DESIGN.md. Invert the time axis of cubic-bezier(.65,0,.35,1).
function focusChange(seconds) {
  if (seconds >= 0.6) return 1;
  if (seconds <= 0) return 0;
  let low = 0, high = 1;
  for (let i = 0; i < 14; i++) {
    const t = (low + high) / 2, s = 1 - t;
    const x = 3 * s * t * (0.65 * s + 0.35 * t) + t ** 3;
    if (x < seconds / 0.6) low = t;
    else high = t;
  }
  return low * low * (3 - 2 * low);
}

export function createStage(canvas, parts, defs) {
  const model = assemble(parts, defs);
  const batches = makeBatches(model);
  const cables = makeCables(model, defs);
  const plain = scenery(cables.scene, model);
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    powerPreference: "high-performance",
  });
  const look = makeRenderer(canvas, batches, renderer, true, { hairlineContext: true });
  look.scene.onBeforeRender = batches.selectShadowMeshes;
  const index = makePartIndex(renderer, look.scene, look.cam,
    () => renderer.render(cables.pins, look.cam), batches.index.copyOf,
  );
  let box, area, current, focal;
  function resize(value, cap = 4, redraw = true) {
    frame(value);
    const size = look.resize(box.width, box.height, false, cap, 2);
    index.resize(size.width, size.height);
    if (current && redraw) drawPose(current);
    return size;
  }
  /** Where the next picture stands in a canvas of the same size. */
  function frame(value) {
    box = value;
    area = {
      x: 0,
      y: 0,
      w: box.width,
      h: box.height,
      top: box.clear.top,
      bottom: box.height - box.clear.bottom,
      left: box.clear.left,
      right: box.width - box.clear.right,
    };
  }
  const levels = {
    "legs-and-keel": "01",
    cabins: "02",
    workbench: "03",
    rigging: "04",
    horizon: "horizon",
  };
  function focusParts(focus) {
    if (!focus) return [];
    if (focus.wire) {
      if (!defs.routes.has(focus.wire)) throw Error("Unknown wire " + focus.wire);
      const route = cables.ready.get(focus.wire);
      if (!route) return [];
      return route.steps.map((_, i) => cables.steps.get(focus.wire + "/" + (i + 1)).slug);
    }
    if (focus.parts) return batches.focusCopies(focus.parts);
    return [...model.entries]
      .filter(([, e]) => e.part.level === (levels[focus.level] ?? focus.level))
      .map(([s]) => s);
  }
  let changedAt, lastFocus;
  // An explicit elapsed time is seconds since the focus changed. Otherwise
  // only live flights from an orbit ease. Named poses (including reduced
  // motion) and recorded camera paths render directly at their marks.
  function drawPose(input, elapsedSeconds, measurePulse) {
    const pose = { ...standing, ...input };
    model.pose(pose);
    batches.sync();
    focal = placeCamera(look.cam, defs.views, pose, box);
    look.weights.fill(0);
    look.weights[0] = Number(!pose.focus);
    cables.draw(pose, look.cam, box.height, pose.still, measurePulse);
    index.invalidate();
    const carriers = pose.ground === "blueprint" ? [] : batches.carriers(
      pose.focus?.parts?.[0], instance => locate(instance)?.seen === "seen",
    );
    const parts = focusParts(pose.focus);
    const key = JSON.stringify([parts, carriers, !pose.focus]);
    const live = typeof pose.camera.from === "object";
    if (key !== lastFocus) {
      changedAt = live ? performance.now() : null;
      lastFocus = key;
    }
    const elapsed = elapsedSeconds ?? (live && changedAt !== null ? (performance.now() - changedAt) / 1000 : 0.6);
    look.focusParts(parts, carriers, focusChange(elapsed));
    plain.pose(pose, Number(pose.ground === "night"), pose.focus && parts, batches.index.names);
    current = pose;
    return look.draw(
      Number(pose.ground === "blueprint"),
      Number(pose.ground === "night"),
      cables.scene,
      true,
    );
  }

  function fix(point, covers, route) {
    point.project(look.cam);
    if (point.z < -1 || point.z > 1) return null;
    const u = (1 + point.x) / 2,
      v = (1 - point.y) / 2;
    const result = fixFrom([u, v, 0, route], area);
    if (result.seen !== "off" && covers(index.at(u, v))) result.seen = "seen";
    if (route?.length) result.route = route;
    return result;
  }
  function locate(instance) {
    if (!shown(instance)) return null;
    return fix(location(instance), (id) => batches.covers(instance, id));
  }
  function where(name) {
    if (!current) return null;
    const step = cables.steps.get(name);
    if (step)
      return step.name === current.focus?.wire
        ? fix(step.marker.position.clone(), (id) => id === step.id, step.projectRoute(look.cam))
        : null;
    if (defs.points.has(name) && !model.instances.has(name)) {
      const terminal = [...cables.steps.values()].find(
        (s) => s.slug === name && s.name === current.focus?.wire,
      );
      if (terminal)
        return fix(
          terminal.marker.position.clone(),
          (id) => id === terminal.id,
          terminal.projectRoute(look.cam),
        );
    }
    const landing = name === "operators-and-agents" && current.focus?.parts?.find(part => typeof part === "string" && part.startsWith("landing-"));
    let first = null;
    for (const instance of model.instances.get(name) ?? []) {
      if (landing && instance.carrier?.part.slug !== landing) continue;
      const reading = locate(instance);
      if (reading?.seen === "seen") return reading;
      first ??= reading;
    }
    return first;
  }
  function fixAll() {
    if (!current) return {};
    index.readAll();
    return Object.fromEntries(
      [...model.ids.keys()]
        .filter(Boolean)
        .concat([...cables.steps.keys()])
        .map((key) => [key, where(key)])
        .filter(([, reading]) => reading),
    );
  }
  resize(
    wholeBox({
      width: canvas.clientWidth || canvas.width,
      height: canvas.clientHeight || canvas.height,
    }),
  );
  return {
    kind: "live",
    drawPose,
    where,
    fixAll,
    resize,
    frame,
    get focal() {
      return focal;
    },
    get samples() { return look.samples; },
    sampleIndex(points, frame) {
      const reading = index.sample(points);
      const totals = renderer.info.render;
      frame.passes.index = { calls: totals.calls - frame.calls, triangles: totals.triangles - frame.triangles };
      frame.calls = totals.calls;
      frame.triangles = totals.triangles;
      return reading;
    },
    get gpu() {
      return look.gpu;
    },
    partAt(x, y) {
      return current
        ? (batches.index.names[index.at(x / box.width, y / box.height)] ?? null)
        : null;
    },
    dispose() {
      index.dispose();
      plain.dispose();
      cables.dispose();
      look.dispose();
    },
  };
}
