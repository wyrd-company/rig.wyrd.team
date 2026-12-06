// Run the authored geometry paths before merging a complete assembly.
import { existsSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { Box3, Ray } from "three";
import { motionPaths } from "../../src/scene/motion-paths.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { margin, meshHits, pendingPairs, prepared, stalePairs } from "./clearance.js";
import { spanProfile } from "./clearance-distance.js";
import { intervalCount } from "./motion-sampling.js";
import { pathGeometry } from "./path-geometry.js";

const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (obj, key) => obj[key] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ink }) };
const defs = await sceneDefinitions(), callbacks = [];
const scene = prepared(readSceneParts(), defs, callbacks);
const shutterModule = new URL("../../src/scene/levels/cabins/shutter.js", import.meta.url);
const shutter = existsSync(shutterModule) ? (await import(shutterModule)).shutterSpeedBounds : [];
if (scene.model.entries.has("cabin-shell") && !shutter.length) throw Error("The shutter needs a motion bound");
const failures = new Map(), started = performance.now();
const observed = new Set();
for (const pair of pendingPairs) console.log(pair.label);
for (const name of scene.omissions) console.log("Pending " + name);

const box = new Box3(), line = new Box3(), ray = new Ray();
function near(g, m, padding) {
  const a = g.a.update().position, b = g.b.update().position;
  box.copy(m.update().box).expandByScalar(padding + (g.radius ?? 0));
  line.setFromPoints([a, b]);
  ray.origin.copy(a);
  ray.direction.copy(b).sub(a).normalize();
  return line.intersectsBox(box) && (!ray.direction.lengthSq() || ray.intersectsBox(box));
}

function rate(g, m, coordinate, t) {
  if (g.a.group === m.group && g.b.group === m.group) return 0;
  if (coordinate === "apart" && m.rise !== undefined && !g.self)
    return Math.max(Math.abs(g.a.rise - m.rise), Math.abs(g.b.rise - m.rise));
  const speed = g.painted ? g.painted.speed(t) : Math.max(g.a.speed(t), g.b.speed(t));
  return speed + m.speed(t);
}

function sweep(name, path) {
  const start = performance.now(), { set, meshes, segments, cuts } = pathGeometry(scene, defs, callbacks, path.coordinate, shutter);
  const knots = [...new Set([...path.stops, ...cuts, ...Array.from({ length: 65 }, (_, i) => i / 64)])].sort((a, b) => a - b);
  const done = new Map(segments.map(g => [g, new Set()]));
  let exact = 0, samples = 0;
  function check(g, m, t) {
    if ((g.painted && !g.painted.update().visible) || !m.update().visible || !near(g, m, margin)) return;
    const seats = [g.a.seat(g.self), g.b.seat(g.self)];
    // A line through a convex seat's margin neighbourhood has a single
    // interval. It cannot re-enter. This also holds for a swept convex cap.
    const shape = m.mesh.geometry.type;
    if (seats.includes(m.node) && (shape === "BoxGeometry" || shape === "CylinderGeometry" &&
      !m.mesh.geometry.parameters.openEnded && m.mesh.geometry.parameters.thetaLength === 2 * Math.PI)) return;
    exact++;
    const section = g.painted && spanProfile(g.painted.mesh);
    const hits = meshHits([m], g.a.update(), g.b.update(), g.self, seats, section);
    if (!hits.length) return;
    const pending = pendingPairs.find(pair => pair.matches(g.name, scene.final, m));
    if (pending) observed.add(pending);
    else {
      const key = g.name + " crosses " + m.owner.part.slug;
      if (!failures.has(key)) {
        failures.set(key, { path: name, value: t });
        console.log(key, name, t);
      }
    }
    done.get(g).add(m);
  }
  for (let k = 1; k < knots.length; k++) {
    const left = knots[k - 1], right = knots[k], width = right - left;
    const midpoint = (left + right) / 2;
    // Maintain the planted state separately from the positive-phase limit.
    const first = name === "walk" && left === 0 ? Number.EPSILON : left;
    set(first);
    const schedule = new Map();
    const seatSpeeds = new Map();
    function seatSpeed(point) {
      if (!seatSpeeds.has(point)) seatSpeeds.set(point, point.prepareSeat(midpoint, width));
      return seatSpeeds.get(point);
    }
    for (const g of segments) {
      for (const m of meshes) {
        if (m.node === g.self || done.get(g).has(m)) continue;
        const speed = Math.max(rate(g, m, path.coordinate, midpoint), seatSpeed(g.a), seatSpeed(g.b));
        if (!near(g, m, margin + speed * width)) continue;
        const same = m.group === g.a.group && m.group === g.b.group;
        const fixedSeat = !g.a.seatChanges && !g.b.seatChanges;
        if (speed === 0) {
          check(g, m, first);
          if (same && fixedSeat) done.get(g).add(m);
          continue;
        }
        // A dyadic grid lets several pairs reuse a joint pose without
        // forcing a slow pair to use the fastest pair's steps.
        const count = intervalCount(width, speed, margin);
        if (!schedule.has(count)) schedule.set(count, []);
        schedule.get(count).push([g, m]);
      }
    }
    const finest = Math.max(1, ...schedule.keys());
    for (let n = 0; n <= finest; n++) {
      const t = n === 0 ? first : left + width * n / finest;
      set(t); samples++;
      for (const [count, pairs] of schedule) {
        if (n % (finest / count) !== 0) continue;
        for (const [g, m] of pairs) if (!done.get(g).has(m)) check(g, m, t);
      }
    }
    if (name === "walk" && left === 0) {
      set(0);
      for (const g of segments) for (const m of meshes) if (m.node !== g.self) check(g, m, 0);
    }
  }
  console.log(name, samples, "joint evaluations,", exact, "narrow-phase tests,", ((performance.now() - start) / 1000).toFixed(2), "s");
}

for (const [name, path] of Object.entries(motionPaths)) sweep(name, path);
for (const pair of stalePairs(scene.ready, observed)) throw Error("Remove stale pending pair: " + pair.label);
console.log(failures.size, "unexpected pairs in", ((performance.now() - started) / 1000).toFixed(2), "s");
process.exitCode = Number(failures.size > 0);
