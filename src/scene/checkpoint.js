// The inspection page uses the same cameras, focus, renderer and motion
// paths as the catalog. The normal site continues to ship its baked frames.
import { pace } from "./pace.js";
import { advanceFlight, cameraOrbit, curves, startFlight } from "./camera.js";
import { shotPose } from "./shot-pose.js";
import { motionPlayer, motionPaths, pathPose } from "./motion-paths.js";
import { CLOSE_VIEWS, INSIDE, STOPS } from "../rig/shots.ts";
import { wholeBox } from "../rig/frame-fit.ts";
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

function benchmarkCamera(from, goal, elapsed) {
  const t = elapsed / 0.75;
  return !from || t >= 1 ? goal : { from, to: goal, t: t * t * (3 - 2 * t) };
}

// Keep raw intervals so a sustained change in rendering speed can become
// the new cadence. The first draw after a choice may be a partial frame.
function flightClock() {
  const recent = [];
  return (interval, first, sinceInput) => {
    const sorted = recent.toSorted((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const ms = interval ?? sinceInput;
    // Before a complete interval exists, start with the available step.
    // A stall on the very next draw still needs a recovery step.
    const median = !sorted.length ? (first ? ms : 100)
      : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    if (interval > 0) recent.push(interval);
    if (recent.length > 8) recent.shift();
    return first || (ms > 100 && ms > 4 * median) ? median : ms;
  };
}

export async function inspectScene(root, parts, { createScene, scene }) {
  const canvas = root.querySelector("canvas"), select = root.querySelector("[data-view]");
  await Promise.all(['800 24px Syne', '700 14px "Martian Mono"'].map(font => document.fonts.load(font)));
  const stage = createScene(canvas, parts);
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bench = ["1", "matrix"].includes(params.get("bench"));
  const settings = bench ? null : controls(root, params);
  let choices;
  let advance = motionPlayer();
  let camera = "ground", goal = "ground", flight = null, from = null, elapsed = 0, yaw = 0;
  let resizes = 0;
  let set, cap = 6, moving = false, scheduled = false, last = 0;
  function resize(limit = cap) {
    cap = limit;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const next = width <= 700 ? "phone" : "desk";
    if (set !== next) {
      set = next;
      choices = inspectionViews(scene, set);
      select.replaceChildren(...Array.from(choices, ([key, subject]) => new Option(label(key, subject, parts), key)));
      if (!choices.has(goal)) goal = "ground";
      select.value = camera = goal;
      flight = null;
    }
    return stage.resize(wholeBox({ width, height }), cap);
  }
  resize();
  window.addEventListener("resize", () => { resizes++; resize(); if (!bench) wake(); });
  function go(key) {
    if (goal === key) return;
    if (bench) from = cameraOrbit(scene.views, set, camera);
    else if (!reduced) flight = startFlight(scene.views, set, camera, key, settings(), flight);
    goal = select.value = key;
    elapsed = 0;
    if (!bench) {
      last = performance.now();
      if (reduced && document.startViewTransition) {
        // A newer cut can supersede a fade before its first frame.
        const transition = document.startViewTransition(() => draw(goal, 0));
        transition.ready.catch(error => {
          if (error.name !== "AbortError") throw error;
        });
      } else wake();
    }
  }
  function reset() {
    goal = camera = select.value = "ground";
    from = null;
    flight = null;
    elapsed = yaw = 0;
    advance = motionPlayer();
  }
  function draw(key, seconds, track, cameraSeconds = seconds) {
    go(key);
    const dt = bench ? seconds : Math.min(0.1, seconds);
    elapsed += dt;
    if (bench) camera = track ?? (reduced ? goal : benchmarkCamera(from, goal, elapsed));
    else camera = flight ? advanceFlight(flight, cameraSeconds) : goal;
    if (camera === goal) flight = null;
    const pose = shotPose(goal, camera, set, choices.get(goal), scene, parts);
    const target = goal === "ground" && !reduced ? pathPose(motionPaths.walk, Math.min(1, elapsed / 3)) : pose;
    const geometry = advance(target, dt, reduced);
    moving = !!flight || ["stride", "apart"].some(key => Math.abs(geometry[key] - target[key]) > 1e-7)
      || Math.abs(geometry.container.step - Math.max(INSIDE, target.container.step)) > 1e-7
      || (goal === "ground" && !reduced && elapsed < 3);
    const stats = stage.drawPose({ ...pose, ...geometry, yaw });
    if (!bench && !flight && root.dataset.place !== goal) root.dataset.place = goal;
    return stats;
  }
  if (bench) {
    root.querySelector("[data-controls]").hidden = true;
    const output = root.querySelector("pre");
    output.hidden = false;
    const result = await runBenchmark({ params, stage, resize, resizeCount: () => resizes, draw, reset, reduced, revision: root.dataset.revision, show: value => { output.textContent = value; } });
    root.dataset.benchmark = "complete";
    window.rigBenchmark = result;
    return;
  }
  function move(direction) {
    const i = Math.max(0, STOPS.indexOf(goal));
    go(STOPS[Math.min(STOPS.length - 1, Math.max(0, i + direction))]);
  }
  select.addEventListener("change", () => go(select.value));
  root.querySelector("[data-next]").onclick = () => move(1);
  root.querySelector("[data-prev]").onclick = () => move(-1);
  canvas.addEventListener("keydown", event => {
    if (["PageUp", "PageDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      if (event.key.startsWith("Page")) move(event.key === "PageDown" ? 1 : -1);
      else { yaw += (event.key === "ArrowLeft" ? -1 : 1) * 0.12; wake(); }
    }
  });
  canvas.onpointerdown = event => canvas.setPointerCapture(event.pointerId);
  canvas.onpointermove = event => {
    if (canvas.hasPointerCapture(event.pointerId)) { yaw -= event.movementX * 0.006; wake(); }
  };
  function wake() {
    if (scheduled) return;
    scheduled = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  const flightStep = flightClock();
  // Only a tick requesting its successor starts a draw-to-draw interval.
  // Input resets last for the scene, but cannot shorten that interval.
  let lastDraw = null;
  function tick(now) {
    const ms = Math.max(0, now - last);
    const interval = lastDraw === null ? null : now - lastDraw;
    const cameraMs = flightStep(interval, flight?.elapsed === 0, ms);
    draw(goal, ms / 1000, undefined, cameraMs / 1000);
    last = now;
    lastDraw = moving ? now : null;
    if (moving) requestAnimationFrame(tick);
    else scheduled = false;
  }
  wake();
}
