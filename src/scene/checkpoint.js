// The inspection page uses the same cameras, focus, renderer and motion
// paths as the catalog. The normal site continues to ship its baked frames.
import { createScene, scene } from "./index.js";
import { cameraOrbit } from "./camera.js";
import { shotPose } from "./shot-pose.js";
import { motionPlayer, motionPaths, pathPose } from "./motion-paths.js";
import { STOPS } from "../rig/shots.ts";
import { wholeBox } from "../rig/frame-fit.ts";
import { runBenchmark } from "./checkpoint-benchmark.js";

export async function inspectScene(root, parts) {
  const canvas = root.querySelector("canvas"), select = root.querySelector("select");
  await Promise.all(['800 24px Syne', '700 14px "Martian Mono"'].map(font => document.fonts.load(font)));
  const stage = createScene(canvas, parts);
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bench = ["1", "matrix"].includes(params.get("bench"));
  let advance = motionPlayer();
  let camera = "ground", goal = "ground", flight = 1, from = null, elapsed = 0, yaw = 0;
  let resizes = 0;
  let set, cap = 6, moving = false, scheduled = false, last = 0;
  function resize(limit = cap) {
    cap = limit;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    set = width <= 700 ? "phone" : "desk";
    return stage.resize(wholeBox({ width, height }), cap);
  }
  resize();
  window.addEventListener("resize", () => { resizes++; resize(); if (!bench) wake(); });
  function go(key) {
    if (goal === key) return;
    from = cameraOrbit(scene.views, set, camera);
    goal = select.value = key;
    flight = elapsed = 0;
    if (!bench) wake();
  }
  function reset() {
    goal = camera = select.value = "ground";
    from = null;
    flight = 1;
    elapsed = yaw = 0;
    advance = motionPlayer();
  }
  function draw(key, dt, track) {
    go(key);
    elapsed += dt;
    flight = reduced ? 1 : Math.min(1, flight + dt / 0.75);
    camera = track ?? (flight < 1 ? { from, to: goal, t: flight * flight * (3 - 2 * flight) } : goal);
    const pose = shotPose(goal, camera, set, goal === "part-xolotl" ? "xolotl" : null, scene, parts);
    const target = goal === "ground" && !reduced ? pathPose(motionPaths.walk, Math.min(1, elapsed / 3)) : pose;
    const geometry = advance(target, dt, reduced);
    moving = flight < 1 || Object.keys(geometry).some(key => Math.abs(geometry[key] - target[key]) > 1e-7)
      || (goal === "ground" && !reduced && elapsed < 3);
    return stage.drawPose({ ...pose, ...geometry, yaw });
  }
  if (bench) {
    root.querySelector("nav").hidden = true;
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
  function tick(now) {
    draw(goal, Math.max(0, Math.min(0.1, (now - last) / 1000)));
    last = now;
    if (moving) requestAnimationFrame(tick);
    else scheduled = false;
  }
  wake();
}
