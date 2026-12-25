// The inspection page: the list of the scene's views, the controls for the
// pace of a flight, and the benchmark. What the visitor sees move is the live
// stage's, in live/. The normal site continues to ship its baked frames.
import { bufferCap } from "./buffer-cap.js";
import { pace } from "./pace.js";
import { cameraOrbit, curves } from "./camera.js";
import { shotPose } from "./shot-pose.js";
import { motionPaths, motionPlayer, pathPose } from "./motion-paths.js";
import { containerSteps, stepInAddress } from "./checkpoint-steps.js";
import { stepOf } from "./live/container.js";
import { frameLoop } from "./live/frame-loop.js";
import { createLiveStage, lettering } from "./live/live-stage.js";
import { racks } from "./levels/cabins/measures.js";
import { CLOSE_VIEWS, containerShot, INSIDE, STOPS } from "../rig/shots.ts";
import { wholeBox } from "../rig/frame-fit.ts";
import { indexPoints } from "../proof/benchmark.js";
import { runBenchmark } from "./checkpoint-benchmark.js";

export function readPace(line) {
  const fields = line?.split(",");
  if (fields?.length !== 3 || fields.some(value => !value.trim())) return pace;
  const [min, max, curve] = fields;
  if (![min, max].every(value => Number.isFinite(Number(value)))) return pace;
  const seconds = value => Math.round(Math.min(3, Math.max(0.4, Number(value))) * 20) / 20;
  const shortest = seconds(min);
  return { shortest, longest: Math.max(shortest, seconds(max)), curve: Object.hasOwn(curves, curve) ? curve : "flight" };
}

function controls(root, params) {
  const shortest = root.querySelector("[name=shortest]");
  const longest = root.querySelector("[name=longest]");
  const curve = root.querySelector("[name=curve]");
  const line = root.querySelector("[data-line]");
  for (const name of Object.keys(curves)) curve.add(new Option(name, name));
  let current;
  function show(value) {
    current = readPace(value);
    shortest.value = current.shortest.toFixed(2);
    longest.value = current.longest.toFixed(2);
    curve.value = current.curve;
    line.value = `?pace=${shortest.value},${longest.value},${curve.value}`;
  }
  show(params.get("pace"));
  line.onclick = () => line.select();
  for (const input of [shortest, longest, curve])
    input.onchange = () => show([shortest.value, longest.value, curve.value].join(","));
  return () => current;
}

export function inspectionViews(scene, set) {
  const subjects = new Map(Object.entries(CLOSE_VIEWS[set]).map(([slug, key]) => [key, slug]));
  const close = new Set(Object.values(CLOSE_VIEWS).flatMap(Object.values));
  const views = new Map();
  for (const [key, view] of scene.views) {
    if (!view[set] || (close.has(key) && !subjects.has(key))) continue;
    if (scene.routes.has(key) && scene.views.has("wire-" + key)) continue;
    views.set(key, subjects.get(key));
  }
  return views;
}

function label(key, subject, parts) {
  if (key.startsWith("container-step-")) return "Container step " + key.slice(15);
  if (subject) return parts[subject].name;
  const stops = { legs: "Legs and keel", bench: "Workbench", mast: "Rigging" };
  return stops[key] ?? key[0].toUpperCase() + key.slice(1).replaceAll("-", " ");
}

// The page shows a phone's pictures in a window of a phone's width.
const setFor = box => box.width <= 700 ? "phone" : "desk";
const sizeOf = canvas => wholeBox({ width: canvas.clientWidth, height: canvas.clientHeight });

function benchmarkCamera(from, goal, elapsed) {
  const t = elapsed / 0.75;
  return !from || t >= 1 ? goal : { from, to: goal, t: t * t * (3 - 2 * t) };
}

// With the index off there is no asynchronous readback to wait on. Poll
// a fence on the renderer's own WebGL2 context without blocking paint.
async function waitForPicture(canvas) {
  const gl = canvas.getContext("webgl2");
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  try {
    let status;
    do {
      await new Promise(resolve => requestAnimationFrame(resolve));
      status = gl.clientWaitSync(fence, 0, 0);
    } while (status === gl.TIMEOUT_EXPIRED);
    if (status === gl.WAIT_FAILED) throw Error("Could not finish drawing the opening picture");
  } finally {
    gl.deleteSync(fence);
  }
}

/** The fixed run. It draws the scene at a pace and at buffer caps of its own,
 * which no change to the live stage's may move, so that readings compare. */
async function benchmark(root, parts, { canvas, createScene, scene, params, reduced }) {
  const stage = createScene(canvas, parts);
  let advance = motionPlayer();
  let camera = "ground", goal = "ground", from = null, elapsed = 0;
  let set, choices, cap = bufferCap, resizes = 0;
  function resize(limit = cap) {
    cap = limit;
    const box = sizeOf(canvas);
    if (set !== setFor(box)) {
      set = setFor(box);
      choices = inspectionViews(scene, set);
      camera = goal;
    }
    return stage.resize(box, cap);
  }
  resize();
  window.addEventListener("resize", () => { resizes++; resize(); });
  function reset() {
    goal = camera = "ground";
    from = null;
    elapsed = 0;
    advance = motionPlayer();
  }
  function draw(key, seconds, track) {
    if (goal !== key) {
      from = cameraOrbit(scene.views, set, camera);
      goal = key;
      elapsed = 0;
    }
    elapsed += seconds;
    camera = track ?? (reduced ? goal : benchmarkCamera(from, goal, elapsed));
    const pose = shotPose(goal, camera, set, choices.get(goal), scene, parts);
    const target = goal === "ground" && !reduced ? pathPose(motionPaths.walk, Math.min(1, elapsed / 3)) : pose;
    return stage.drawPose({ ...pose, ...advance(target, seconds, reduced), camera, yaw: 0 });
  }
  // The same opening picture as the live stage's, with or without the index.
  async function prepare(indexEnabled) {
    const stats = draw("ground", 0);
    const submitted = performance.now();
    if (indexEnabled) await stage.sampleIndex(indexPoints, stats);
    else await waitForPicture(canvas);
    return submitted;
  }
  root.querySelector("[data-controls]").hidden = true;
  const output = root.querySelector("pre");
  output.hidden = false;
  const result = await runBenchmark({ params, stage, prepare, resize, resizeCount: () => resizes, draw, reset, reduced, revision: root.dataset.revision, show: value => { output.textContent = value; } });
  root.dataset.benchmark = "complete";
  window.rigBenchmark = result;
}

export async function inspectScene(root, parts, { createScene, scene }) {
  const canvas = root.querySelector("canvas"), select = root.querySelector("[data-view]");
  await lettering();
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (["1", "matrix"].includes(params.get("bench"))) return benchmark(root, parts, { canvas, createScene, scene, params, reduced });

  // The page lists every view of the scene, some of which no address shows. So
  // a place here is a view by its name.
  const at = view => ({ at: "view", view });
  const first = stepInAddress(location.hash);
  let state = { place: at(first ? containerShot(first) : "ground"), yaw: 0, walking: false, reducedMotion: reduced };
  const stage = createLiveStage(canvas, parts, {
    createScene, scene, setFor, pace: controls(root, params),
    viewOf: ({ view }, set) => inspectionViews(scene, set).has(view) ? view : "ground",
    covers: open => steps.covers(canvas, open),
  });
  stage.take(state);
  const loop = frameLoop(stage, () => state, shown);
  const steps = containerSteps(root, { container: stage.container, go, changed: loop.wake });
  let choices, turnedOption, turnedOf;
  function list() {
    choices = inspectionViews(scene, stage.set);
    turnedOption = null;
    select.replaceChildren(...Array.from(choices, ([key, subject]) => new Option(label(key, subject, parts), key)));
    select.value = stage.view;
  }
  list();
  window.addEventListener("resize", () => {
    const { set } = stage;
    stage.resize(sizeOf(canvas));
    if (stage.set !== set) {
      const place = at(stage.view);
      // The same view for another camera, and no choice of the visitor's.
      stage.container.recorded(place);
      state = { ...state, place, yaw: 0 };
      list();
    }
    loop.wake();
  });

  // A native select only sends change for a different option. While
  // turned, leave the authored option available to choose again.
  function name() {
    const { view } = stage;
    if (turnedOption && !(stage.turned && turnedOf === view)) {
      turnedOption.remove();
      turnedOption = null;
    }
    if (!stage.turned) {
      if (select.value !== view) select.value = view;
      return;
    }
    if (!turnedOption) {
      turnedOf = view;
      turnedOption = new Option(label(view, choices.get(view), parts) + " (turned)", "");
      turnedOption.hidden = turnedOption.disabled = true;
      select.add(turnedOption);
    }
    if (!turnedOption.selected) turnedOption.selected = true;
  }
  function shown() {
    const { view } = stage;
    name();
    // What the page shows of the container, for the suite to read.
    root.dataset.container = stage.pose.container.step.toFixed(3);
    steps.show(stepOf(view));
    if (!stage.flying && root.dataset.place !== view) root.dataset.place = view;
  }
  function change(next) {
    state = { ...state, ...next };
    loop.change();
  }
  /** `picked` is a step chosen from the list, which plays. Any other way to a
   * step holds it at its end. */
  function go(view, picked = false) {
    if (stage.view === view && !picked) return;
    if (stepOf(stage.view) && !stepOf(view)) steps.leave();
    const place = at(view);
    if (picked && stepOf(view) && stepOf(stage.view)) {
      stage.container.pick(stepOf(view));
      // It plays that step now, and naming it is no other choice.
      stage.container.recorded(place);
    }
    change({ place, yaw: 0 });
    name();
  }
  function move(direction) {
    const i = Math.max(0, STOPS.indexOf(stage.view));
    go(STOPS[Math.min(STOPS.length - 1, Math.max(0, i + direction))]);
  }
  select.addEventListener("change", () => {
    if (select.value === stage.view) change({ yaw: 0 });
    else go(select.value, !!stepOf(stage.view));
  });
  root.querySelector("[data-next]").onclick = () => move(1);
  root.querySelector("[data-prev]").onclick = () => move(-1);
  canvas.addEventListener("keydown", event => {
    if (event.key !== "PageUp" && event.key !== "PageDown") return;
    event.preventDefault();
    move(event.key === "PageDown" ? 1 : -1);
  });
  stage.onturn = () => change({ yaw: stage.yaw });
  // What is inside the container opens its side, and what is on the outside
  // does not.
  stage.onpress = slug => {
    root.dataset.part = slug ?? "";
    for (let part = slug; part; part = parts[part]?.on) if (racks.includes(part)) return go(containerShot(INSIDE));
  };
  if (first || reduced) loop.wake();
  else await loop.open();
}
