import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { assemble, location } from "../../src/scene/assembly.js";
import { inspectRoutes } from "../../src/scene/routes.js";
import { inspectSpans } from "../../src/scene/fittings.js";
import { modelCrossings } from "./model-runs.js";
import { spanProfile, surfaceIntervals } from "./clearance-distance.js";
import { readFileSync } from "node:fs";
import { load } from "js-yaml";

import { cabinSteps, shotPose } from "../../src/proof/shots.js";

export const margin = 0.02;

// World-space roundoff when a line touches a triangle, in metres.
const epsilon = 0.00001;
const material = new MeshBasicMaterial({ side: DoubleSide });

export function endpoint(model, defs, wp) {
  const instance = model.instances.get(wp.at ?? wp.open ?? wp.ground)?.[0];
  if (!instance) {
    const point = wp.through ?? defs.points.get(wp.ground ?? wp.open);
    return { position: point.isVector3 ? point.clone() : new Vector3(...point) };
  }
  const position = location(instance, wp.fitting, wp.offset);
  let socket = instance, fitting = wp.fitting;
  while (typeof socket.body.fittings[fitting]?.at === "string") {
    const alias = socket.body.fittings[fitting];
    socket = socket.primary(alias.at);
    fitting = alias.fitting;
  }
  const pin = fitting == null ? socket.body.anchor : socket.body.fittings[fitting];
  const node = pin?.isVector3 ? socket.frame : socket.joints.get(pin) ?? socket.frame;
  const local = pin?.isVector3 ? pin.clone() : new Vector3();
  if (wp.offset) local.add(new Vector3(...wp.offset));
  return { position, node, local, ...(wp.offset ? {} : { socket }) };
}

// Build world bounds for this pose. The narrow phase uses both sides of the
// actual paint triangles. Proxies share geometry without changing its material.
export function obstacles(model, hiddenSpans = new Set()) {
  const meshes = [];
  let order = 0;
  model.world.traverse(node => {
    if (!node.isMesh) return;
    const index = order++;
    for (let n = node; n; n = n.parent) {
      if (!n.visible && !(n === node && hiddenSpans.has(node))) return;
    }
    let parent = node;
    while (!model.motion.has(parent)) parent = parent.parent;
    const mesh = new Mesh(node.geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(node.matrixWorld);
    mesh.matrixWorld.copy(node.matrixWorld);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    meshes.push({ node, mesh, box, order: index, owner: model.motion.get(parent) });
  });
  return meshes;
}

// Intersect the entire line through each candidate mesh. Pair front/back
// surfaces, preserving unpaired faces as sheets. This also detects a segment
// entirely inside a closed casting, even when neither end crosses a face.
function intervals(mesh, box, start, direction, length) {
  const retreat = box.getSize(new Vector3()).length() + epsilon;
  const ray = new Raycaster(start.clone().addScaledVector(direction, -retreat), direction, 0, length + 2 * retreat);
  const local = mesh.worldToLocal(start.clone().add(direction)).sub(mesh.worldToLocal(start.clone()));
  const ranges = [];
  const entries = [];
  let last = -Infinity;
  for (const hit of ray.intersectObject(mesh, false)) {
    const x = hit.distance - retreat;
    if (Math.abs(x - last) < epsilon) continue;
    last = x;
    if (hit.face.normal.dot(local) < 0) {
      entries.push(x);
    } else {
      ranges.push([entries.pop() ?? x, x]);
    }
  }
  for (const x of entries) ranges.push([x, x]);
  return ranges;
}

// A fixed probe makes the socket's seat independent of cable direction.
const probe = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
export function socketCasting(meshes, end, self) {
  if (!end.socket) return;
  let best, bestRank = 0;
  for (const candidate of meshes) {
    const { owner, node, mesh, box } = candidate;
    if (owner !== end.socket || node === self || box.distanceToPoint(end.position) > epsilon) continue;
    for (const [lo, hi] of intervals(mesh, box, end.position, probe, 0)) {
      if (lo > epsilon || hi < -epsilon) continue;
      // Prefer a solid interior over a touching face. For an equal seat,
      // the first mesh in the body's build order owns the fitting.
      const rank = lo < -epsilon && hi > epsilon ? 2 : 1;
      if (rank > bestRank || (rank === bestRank && candidate.order < best.order)) {
        best = candidate;
        bestRank = rank;
      }
    }
  }
  return best?.node;
}

export const pendingPairs = [{
  wire: "credentials",
  label: "Credentials cable 1 final segment → wyrwood-agent front pane (owned by piece 10, pending the agent’s leg mounts)",
  matches(segment, final, candidate) {
    return segment === final && candidate.owner.part.slug === "wyrwood-agent" &&
      candidate.node === candidate.owner.frame.children[5] && candidate.mesh.geometry.type === "PlaneGeometry";
  },
}];

export function stalePairs(ready, observed) {
  return pendingPairs.filter(pair => ready.has(pair.wire) && !observed.has(pair));
}

export function meshHits(meshes, a, b, self, seated, section) {
  const direction = b.position.clone().sub(a.position), length = direction.length();
  if (length === 0) return [];
  direction.divideScalar(length);
  const profile = section ?? spanProfile(self);
  const reach = margin + Math.max(0, ...profile.map(p => p.length()));
  const segment = new Box3().setFromPoints([a.position, b.position]).expandByScalar(reach);
  const startCasting = seated ? seated[0] : socketCasting(meshes, a, self);
  const endCasting = seated ? seated[1] : socketCasting(meshes, b, self);
  const hits = new Set();
  for (const candidate of meshes) {
    const { node, mesh, box } = candidate;
    if (node === self || !segment.intersectsBox(box)) continue;
    const occupied = intervals(mesh, box, a.position, direction, length);
    occupied.push(...surfaceIntervals(mesh, a.position, b.position, direction, profile, margin, reach));
    const ranges = [];
    for (const [lo, hi] of occupied.sort((a, b) => a[0] - b[0])) {
      if (hi < 0 || lo > length) continue;
      const previous = ranges.at(-1);
      if (previous && lo <= previous[1] + 1e-8) previous[1] = Math.max(previous[1], hi);
      else ranges.push([lo, hi]);
    }
    for (const [lo, hi] of ranges) {
      // Only the solid interval containing the socket seats the line. A
      // different mesh of this part, or re-entry into the same mesh after
      // open air, is an obstruction even on this endpoint's segment.
      if (node === startCasting && lo <= 1e-8) continue;
      if (node === endCasting && hi >= length - 1e-8) continue;
      hits.add(candidate);
      break;
    }
  }
  return [...hits];
}

export function intersections(meshes, a, b, self) {
  return [...new Set(meshHits(meshes, a, b, self).map(m => m.owner.part.slug))];
}

export function coverage(parts, defs, entries, expectedWires, strict = false) {
  const { ready, pending } = inspectRoutes(defs, entries);
  const missingParts = Object.keys(parts).filter(slug => !entries.has(slug));
  const omissions = expectedWires.filter(w => !ready.has(w)).map(w =>
    w + " needs " + (pending.get(w)?.join(", ") ?? "a route"));
  const spans = [];
  for (const span of inspectSpans(entries)) {
    if (span.missing.size) omissions.push(span.slug + "." + span.name + " needs " + [...span.missing].join(", "));
    else spans.push(span);
  }
  if (missingParts.length) omissions.push("unregistered parts: " + missingParts.join(", "));
  if ((strict || !missingParts.length) && omissions.length) throw Error(omissions.join("\n"));
  return { ready, spans, omissions };
}

export function prepared(parts, defs, callbacks) {
  // The sweep replays the installed pose callbacks on their actual joints.
  // Capture them at build time, including callbacks on default bodies.
  function observe(table) {
    return new Map([...table].map(([key, body]) => [key, { ...body, build(ctx) {
      return body.build({ ...ctx, onPose(apply) {
        callbacks.push({ frame: ctx.frame, apply });
        ctx.onPose(apply);
      } });
    } }]));
  }
  const model = assemble(parts, callbacks ? { ...defs, bodies: observe(defs.bodies), defaults: observe(defs.defaults) } : defs);
  const words = load(readFileSync(new URL("../../src/content/rig/wires.yml", import.meta.url), "utf8"));
  const { ready, spans, omissions } = coverage(parts, defs, model.entries, Object.keys(words), process.env.SCENE_CLEARANCE_STRICT === "1");
  const final = ready.get("credentials")?.cables[0].length - 1;
  return { model, ready, spans, omissions, final: "credentials cable 1 segment " + final };
}

export function clearance(parts, defs) {
  const { model, ready, spans, omissions, final } = prepared(parts, defs);
  const observed = new Set();
  const cabinPoses = [0, ...cabinSteps.map((_, i) => shotPose("cabin-step-" + (i + 1)).cabin)];
  const failures = new Map();
  const poses = cabinPoses.flatMap(cabin => [0, 0.5, 1].map(apart => [cabin, apart, 0]));
  // Named regressions: the deck at partial separation, the shutter halfway
  // open, and the worker thigh as the foot advances.
  poses.push([0, 0.125, 0], [0.5, 0, 0], [0, 0, 0.625]);
  for (const [cabin, apart, stride] of poses) {
    model.pose({ cabin, apart, stride });
    const meshes = obstacles(model);
    function record(key) {
      if (!failures.has(key)) failures.set(key, []);
      failures.get(key).push([cabin, apart, stride]);
    }
    function check(segment, a, b, self) {
      const slugs = new Set();
      for (const m of meshHits(meshes, a, b, self)) {
        const pending = pendingPairs.find(pair => pair.matches(segment, final, m));
        if (pending) observed.add(pending);
        else slugs.add(m.owner.part.slug);
      }
      for (const slug of slugs) record(segment + " crosses " + slug);
    }
    for (const [name, route] of ready) {
      const cables = route.cables.map(cable => cable.map(wp => endpoint(model, defs, wp)));
      if (name === "model-exchanges") {
        const runs = cables.map(cable => cable.map(end => end.position));
        for (const crossing of modelCrossings(runs)) record(name + " " + crossing);
      }
      for (const [c, points] of cables.entries()) {
        for (let i = 1; i < points.length; ++i)
          check(`${name} cable ${c + 1} segment ${i}`, points[i - 1], points[i]);
      }
    }
    for (const { slug, name, from, to } of spans) {
      for (const instance of model.instances.get(slug)) {
        check(slug + "." + name, endpoint(model, defs, from), endpoint(model, defs, to), instance.joints.get(name));
      }
    }
  }
  for (const pair of stalePairs(ready, observed)) failures.set("Remove stale pending pair: " + pair.label, []);
  return { failures, omissions, parts: model.entries.size, levels: [...new Set([...model.entries.values()].map(e => e.part.level))], wires: ready.size, spans: spans.length };
}
