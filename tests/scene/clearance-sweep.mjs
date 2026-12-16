// Run the authored geometry paths before merging a complete assembly.
import { existsSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { Box3, Ray } from "three";
import { motionPaths } from "../../src/scene/motion-paths.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { margin, meshHits, pendingPairs, prepared, seatedIntervalClear, stalePairs } from "./clearance.js";
import { convexCasting } from "./closed-shells.js";
import { certifyInterval } from "./certify-interval.js";
import { spanProfile } from "./clearance-distance.js";
import { sharedMotion, verifyWireHosts, wireSpans, wireProbe, wireReach } from "./wire-clearance.js";
import { pathGeometry } from "./path-geometry.js";

const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (obj, key) => obj[key] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => ink }) };
const defs = await sceneDefinitions(), callbacks = [];
const scene = prepared(readSceneParts(), defs, callbacks);
const installed = wireSpans(scene.model, scene.ready);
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
  if (g.wire) {
    if (m.node === g.wire.start.carrier) return true;
    padding = wireReach(a, b, padding - margin);
  }
  box.copy(m.update().box).expandByScalar(padding + (g.radius ?? 0));
  line.setFromPoints([a, b]);
  ray.origin.copy(a);
  ray.direction.copy(b).sub(a).normalize();
  return line.intersectsBox(box) && (!ray.direction.lengthSq() || ray.intersectsBox(box));
}

function rate(g, m, coordinate, t) {
  if (sharedMotion(g, m, coordinate)) return 0;
  if (coordinate === "apart" && m.rise !== undefined && !g.self)
    return Math.max(Math.abs(g.a.rise - m.rise), Math.abs(g.b.rise - m.rise));
  const speed = g.painted ? g.painted.speed(t) : Math.max(g.a.speed(t), g.b.speed(t));
  return speed + m.speed(t);
}

function sweep(name, path) {
  const start = performance.now(), { set, meshes, segments, cuts, deformedCarrier } = pathGeometry(scene, defs, callbacks, path.coordinate, shutter);
  for (const g of segments) g.wire = installed.get(g.name);
  const knots = [...new Set([...path.stops, ...cuts, ...Array.from({ length: 65 }, (_, i) => i / 64)])].sort((a, b) => a - b);
  const done = new Map(segments.map(g => [g, new Set()]));
  let exact = 0, samples = 0;
  let current;
  function pose(t) {
    if (current === t) return;
    set(t); current = t; samples++;
    const carrier = deformedCarrier();
    if (!carrier) return;
    // Report the actual contacts before rejecting an unsupported interval.
    // Use all current rows, independent of any block's seat-candidate cache.
    const rows = meshes.map(m => m.update()).filter(m => m.visible), hits = [];
    for (const g of segments) {
      if (g.painted && !g.painted.visible) continue;
      const section = g.painted ? spanProfile(g.painted.mesh) : [];
      for (const hit of meshHits(rows, g.a.update(), g.b.update(), g.self, undefined, section))
        hits.push(g.name + " crosses " + hit.owner.part.slug);
    }
    throw Error(name + " at " + t + " needs a deformation bound for " + (carrier.name || carrier.uuid) + "\n" + hits.join("\n"));
  }
  function probe(g, m, t, drift, halfWidth) {
    pose(t);
    if ((g.painted && !g.painted.update().visible) || !m.update().visible || !near(g, m, margin + drift)) return "clear";
    const seats = [g.a.seat(g.self), g.b.seat(g.self)];
    const stable = halfWidth && seats.includes(m.node) ? [g.a.stableSeat(g.self, t, halfWidth), g.b.stableSeat(g.self, t, halfWidth)] : seats;
    if (g.wire) {
      exact++;
      return wireProbe(g.wire, m, g.a.update().position, g.b.update().position, seats, stable, drift, g);
    }
    if (stable.includes(m.node) && convexCasting(m.mesh)) return "clear";
    exact++;
    const section = g.painted ? spanProfile(g.painted.mesh) : [];
    const a = g.a.update(), b = g.b.update();
    if (!halfWidth) return meshHits([m], a, b, g.self, seats, section).length ? "hit" : "clear";
    if (!drift && !meshHits([m], a, b, g.self, stable, section).length) return "clear";
    if (!meshHits([m], a, b, g.self, [null, null], section, margin + drift).length) return "clear";
    if (stable.includes(m.node) && seatedIntervalClear(m, a, b, stable, section, drift)) return "clear";
    return meshHits([m], a, b, g.self, seats, section).length ? "hit" : "refine";
  }
  function report(g, m, result) {
    if (!result) return;
    const pending = pendingPairs.find(pair => pair.matches(g.name, scene.final, m));
    if (pending && result.state === "hit") observed.add(pending);
    else {
      const key = g.name + (result.state === "hit" ? " crosses " : " uncertified against ") + m.owner.part.slug;
      if (!failures.has(key)) {
        failures.set(key, { path: name, value: result.value });
        console.log(key, name, result.value);
      }
    }
    done.get(g).add(m);
  }
  function held(g, m, t) {
    if (probe(g, m, t, 0, 0) === "hit") report(g, m, { value: t, state: "hit" });
  }
  for (let k = 1; k < knots.length; k++) {
    const left = knots[k - 1], right = knots[k], width = right - left;
    const midpoint = (left + right) / 2;
    // Maintain the planted state separately from the positive-phase limit.
    const first = name === "walk" && left === 0 ? Number.EPSILON : left;
    pose(first);
    const candidates = [];
    const seatSpeeds = new Map();
    function seatSpeed(point) {
      if (!seatSpeeds.has(point)) seatSpeeds.set(point, point.prepareSeat(first, midpoint, width));
      return seatSpeeds.get(point);
    }
    for (const g of segments) {
      for (const m of meshes) {
        if (m.node === g.self || done.get(g).has(m)) continue;
        const relative = rate(g, m, path.coordinate, midpoint);
        if (!near(g, m, margin + relative * width)) continue;
        const speed = Math.max(relative, seatSpeed(g.a), seatSpeed(g.b));
        if (speed === 0) {
          held(g, m, first);
          if (sharedMotion(g, m, path.coordinate) && !g.a.seatChanges && !g.b.seatChanges) done.get(g).add(m);
        } else candidates.push({ g, m, relative, speed });
      }
    }
    for (const { g, m, relative, speed } of candidates) {
      // A whole block can clear on the swept boxes or the expanded narrow
      // phase. Subdivide ambiguous blocks using that same bound at each
      // midpoint. Seat changes affect eligibility, not geometric distance.
      report(g, m, certifyInterval(first, right, speed, (t, displacement) => {
        const halfWidth = displacement / speed;
        return probe(g, m, t, relative * halfWidth, halfWidth);
      }));
    }
    // At a visibility transition the two representable endpoints can be
    // adjacent floats. Check the newly deployed cap in its actual pose.
    if (right - left < 1e-14) {
      for (const t of [first, right]) for (const g of segments) for (const m of meshes)
        if (m.node !== g.self) held(g, m, t);
    }
    pose(right); // Include the final stop even when every remaining pair was held.
    if (name === "walk" && left === 0) {
      for (const g of segments) for (const m of meshes) if (m.node !== g.self) held(g, m, 0);
    }
  }
  console.log(name, samples, "joint evaluations,", exact, "narrow-phase tests,", ((performance.now() - start) / 1000).toFixed(2), "s");
}

for (const [name, path] of Object.entries(motionPaths)) sweep(name, path);
verifyWireHosts(installed);
for (const pair of stalePairs(scene.ready, observed)) throw Error("Remove stale pending pair: " + pair.label);
console.log(failures.size, "unexpected pairs in", ((performance.now() - started) / 1000).toFixed(2), "s");
process.exitCode = Number(failures.size > 0);
