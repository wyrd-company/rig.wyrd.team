import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { assemble, location, shown } from "../../src/scene/assembly.js";
import { motionPaths, pathPose, rest } from "../../src/scene/motion-paths.js";
import { inspectRoutes } from "../../src/scene/routes.js";
import { inspectSpans } from "../../src/scene/fittings.js";
import { closedShells, finiteAffine, fullRank, containmentCaps, containmentGeometry, weldable } from "./closed-shells.js";
import { drawnGeometry, fullyDrawn, posedSeatTopology, localSeatCasting } from "./seat-castings.js";
import { registeredGeometry } from "./registered-geometry.js";
import { expectedSpans } from "./span-inventory.js";
import { wireSpans, wireHits } from "./wire-clearance.js";
import { wireFolds, worldShape } from "./wire-turns.js";
import { excessiveBends } from "./wire-crossings.js";
import { localFrame, interiorVote, touchesSocketFace, spanProfile, surfaceIntervals } from "./clearance-distance.js";
import { readFileSync } from "node:fs";
import { load } from "js-yaml";

export const margin = 0.02;

// World-space roundoff when a line touches a triangle, in metres.
const epsilon = 0.00001;
const material = new MeshBasicMaterial({ side: DoubleSide });
const rayMesh = new Mesh(undefined, material);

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

export function waypointShown(model, wp) {
  const instance = model.instances.get(wp.at ?? wp.open)?.[0];
  return !instance || shown(instance, wp.fitting);
}

export function requirePaintTransform(node, matrix = node.matrixWorld) {
  if (!finiteAffine(matrix)) throw Error(`Clearance mesh "${node.name || node.uuid}" requires a finite affine world matrix`);
}

// Build world bounds for this pose. The narrow phase uses both sides of the
// actual paint triangles. Proxies share geometry without changing its material.
export function obstacles(model, hiddenSpans = new Set()) {
  const meshes = [];
  const spans = new Set();
  for (const copies of model.instances?.values() ?? []) for (const owner of copies)
    for (const name of Object.keys(owner.body.spans ?? {})) spans.add(owner.joints.get(name));
  let order = 0;
  model.world.traverse(node => {
    if (!node.isMesh) return;
    requirePaintTransform(node);
    // Validate even hidden paint: a later pose may expose it. The proxy
    // represents one rigid transform of the geometry's stored vertices.
    const unsupported = node.isSkinnedMesh ? "SkinnedMesh" : node.isInstancedMesh ? "InstancedMesh" :
      Object.getPrototypeOf(node) !== Mesh.prototype ? node.constructor.name :
      Object.keys(node.geometry.morphAttributes).length ? "morph attributes" : undefined;
    if (unsupported) throw Error(`Clearance mesh "${node.name || node.uuid}" uses unsupported ${unsupported}`);
    const index = order++;
    for (let n = node; n; n = n.parent) {
      if (!n.visible && !(n === node && hiddenSpans.has(node))) return;
    }
    let parent = node;
    while (!model.motion.has(parent)) parent = parent.parent;
    const complete = fullyDrawn(node);
    const source = registeredGeometry(node.geometry);
    const geometry = complete ? source.geometry : drawnGeometry(node, source.geometry);
    if (!complete && !geometry.index.count) return;
    const mesh = new Mesh(geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(node.matrixWorld);
    mesh.matrixWorld.copy(node.matrixWorld);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    // A lead is the cable a wire runs in, and never the socket that holds it.
    const localTopology = complete && source.storage && !spans.has(node) && !node.userData.lead ? localSeatCasting(geometry) : undefined;
    const topology = posedSeatTopology(localTopology, node.matrixWorld);
    meshes.push({ node, mesh, box, localTopology, topology, isSpan: spans.has(node), order: index, owner: model.motion.get(parent) });
  });
  return meshes;
}

// A thin but still three-dimensional body can contain a foreign segment.
// Trace its triangles in world space when the inverse cannot be trusted.
function worldHits(ray, mesh) {
  const { index, attributes: { position } } = mesh.geometry;
  const vertices = Array.from({ length: position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
  const hits = [], point = new Vector3();
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => vertices[index ? index.getX(i + k) : i + k]);
    if (!ray.ray.intersectTriangle(a, b, c, false, point)) continue;
    const distance = ray.ray.origin.distanceTo(point);
    if (distance <= ray.far) hits.push({ distance, faceIndex: i / 3,
      face: { normal: b.clone().sub(a).cross(c.clone().sub(a)) } });
  }
  return hits.sort((a, b) => a.distance - b.distance);
}

// Intersect the entire line through each candidate mesh. Pair front/back
// surfaces, preserving unpaired faces as sheets. This also detects a segment
// entirely inside a closed casting, even when neither end crosses a face.
function intervals(mesh, box, start, direction, length, topology) {
  // Seating requires a reliable inverse. Foreign obstruction still counts.
  const reliableInverse = fullRank(mesh.matrixWorld);
  const retreat = box.getSize(new Vector3()).length() + epsilon;
  const frame = localFrame(mesh.matrixWorld);
  const ray = new Raycaster(start.clone().sub(frame.origin).addScaledVector(direction, -retreat), direction, 0, length + 2 * retreat);
  const local = reliableInverse ? direction.clone().applyMatrix3(frame.inverse) : direction;
  const ranges = [], events = new Map();
  // Authored solid castings can be uncapped tubes or turned profiles.
  // Valid radial end loops close their volume for containment only. Margin
  // and painted-width tests still use the original triangles. Open sheets
  // and other fitted spans cannot seat an incident cable or span.
  const weld = weldable(mesh);
  const geometry = topology?.geometry ?? containmentGeometry(mesh.geometry, weld);
  const shells = topology?.shells ?? closedShells(geometry, weld);
  // Keep Three's internal ray inversion in the translated frame too.
  rayMesh.geometry = geometry;
  rayMesh.matrixWorld.setFromMatrix3(frame.linear);
  for (const hit of reliableInverse ? ray.intersectObject(rayMesh, false) : worldHits(ray, rayMesh)) {
    const x = hit.distance - retreat, shell = shells[hit.faceIndex];
    ranges.push([x, x]);
    if (shell < 0) continue;
    if (!events.has(shell)) events.set(shell, []);
    const crossings = events.get(shell);
    const side = hit.face.normal.dot(local) < 0 ? 1 : 2;
    const last = crossings.at(-1);
    // Two triangles along one tessellation edge give one shell crossing.
    // Two different shells sharing this plane each keep their own crossing.
    if (last && Math.abs(x - last.x) < 1e-9) last.sides |= side;
    else crossings.push({ x, sides: side });
  }
  if (topology) {
    // Preserve voids between the walls of an oriented solid. Group hits
    // on a tessellation edge within each shell before summing shells.
    const changes = [];
    for (const crossings of events.values()) for (const { x, sides } of crossings)
      if (sides !== 3) changes.push({ x, delta: sides === 1 ? 1 : -1 });
    let winding = 0, previous;
    for (const { x, delta } of changes.sort((a, b) => a.x - b.x)) {
      if (winding !== 0) ranges.push([previous, x]);
      previous = x;
      winding += delta;
    }
    return ranges;
  }
  // Unvalidated geometry never grants an allowance. Preserve its painted
  // surfaces and the conservative obstruction from individually closed shells.
  for (const crossings of events.values()) {
    let start;
    for (const { x, sides } of crossings) {
      if (sides === 3) continue; // grazing an edge, with no change of side
      if (start === undefined) start = x;
      else { ranges.push([start, x]); start = undefined; }
    }
  }
  return ranges;
}

export function socketCasting(meshes, end, self) {
  if (!end.socket) return;
  let best, bestRank = 0;
  for (const candidate of meshes) {
    const { owner, node, mesh, box } = candidate;
    if (!candidate.topology || candidate.isSpan || owner !== end.socket || node === self || box.distanceToPoint(end.position) > epsilon) continue;
    const point = end.position, topology = candidate.topology;
    const inside = interiorVote(mesh, topology, point) === "inside";
    if (!inside && !touchesSocketFace(mesh, topology.faces, topology.shells, point)) continue;
    const rank = inside ? 2 : 1;
    if (rank > bestRank || (rank === bestRank && candidate.order < best.order)) {
      best = candidate;
      bestRank = rank;
    }
  }
  return best?.node;
}

export const pendingPairs = [];

export function stalePairs(ready, observed) {
  return pendingPairs.filter(pair => ready.has(pair.wire) && !observed.has(pair));
}

// Cap triangles are a boundary of the solid, never additional visible paint.
// At a single pose only penetration matters. Across an interval, the cap
// can move by drift even if the real side wall remains far from the cable.
function capRanges(mesh, a, b, direction, section, drift, inspect, topology) {
  const cap = topology ? topology.cap : containmentCaps.get(containmentGeometry(mesh.geometry, weldable(mesh)));
  if (!cap) return [];
  const proxy = new Mesh(cap, material);
  proxy.matrixWorld.copy(mesh.matrixWorld);
  const radius = Math.max(0, ...section.map(p => p.length()));
  return surfaceIntervals(proxy, a, b, direction, section, drift, radius + drift, inspect);
}

export function meshHits(meshes, a, b, self, seated, section, distance = margin) {
  const direction = b.position.clone().sub(a.position), length = direction.length();
  if (length === 0) return [];
  direction.divideScalar(length);
  const profile = section ?? spanProfile(self);
  const reach = distance + Math.max(0, ...profile.map(p => p.length()));
  const segment = new Box3().setFromPoints([a.position, b.position]).expandByScalar(reach);
  const startCasting = seated ? seated[0] : socketCasting(meshes, a, self);
  const endCasting = seated ? seated[1] : socketCasting(meshes, b, self);
  const hits = new Set();
  for (const candidate of meshes) {
    const { node, mesh, box } = candidate;
    if (node === self || !segment.intersectsBox(box)) continue;
    const occupied = intervals(mesh, box, a.position, direction, length, candidate.topology);
    if (profile.length || distance > margin)
      occupied.push(...capRanges(mesh, a.position, b.position, direction, profile, Math.max(0, distance - margin), undefined, candidate.topology));
    occupied.push(...surfaceIntervals(mesh, a.position, b.position, direction, profile, distance, reach));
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

export function coverage(parts, defs, entries, expectedWires, strict = false, inventory = expectedSpans) {
  const { ready, pending } = inspectRoutes(defs, entries);
  const missingParts = Object.keys(parts).filter(slug => !entries.has(slug));
  const omissions = expectedWires.filter(w => !ready.has(w)).map(w =>
    w + " needs " + (pending.get(w)?.join(", ") ?? "a route"));
  const spans = [];
  for (const span of inspectSpans(entries)) {
    if (span.missing.size) omissions.push(span.slug + "." + span.name + " needs " + [...span.missing].join(", "));
    else spans.push(span);
  }
  for (const [slug, names] of inventory) {
    if (!Object.hasOwn(parts, slug)) continue;
    const installed = entries.get(slug)?.body.spans ?? {};
    for (const name of names) if (!Object.hasOwn(installed, name)) omissions.push(slug + "." + name + " needs a span declaration");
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
  const installed = wireSpans(model, ready);
  const observed = new Set();
  const failures = new Map();
  // Every step of the container on the assembled Rig. The manifest only pulls
  // the levels apart from rest.
  const poses = motionPaths.container.stops.map(step => [step, 0, 0]);
  const closed = rest.container.step;
  // Named regressions: the deck at partial separation, the side halfway down
  // and halfway up again, and the worker thigh as the foot advances.
  poses.push([closed, 0.5, 0], [closed, 1, 0], [closed, 0.125, 0], [1.5, 0, 0], [11.4, 0, 0], [closed, 0, 0.625]);
  for (const [step, apart, stride] of poses) {
    model.pose({ ...pathPose(motionPaths.container, step), apart, stride });
    const meshes = obstacles(model);
    function record(key) {
      if (!failures.has(key)) failures.set(key, []);
      failures.get(key).push([step, apart, stride]);
    }
    function check(segment, a, b, self, wire) {
      const slugs = new Set();
      const cable = installed.get(segment);
      for (const m of cable ? wireHits(cable, meshes.filter(m => m.node.userData.lead !== wire), a, b) : meshHits(meshes, a, b, self)) {
        const pending = pendingPairs.find(pair => pair.matches(segment, final, m));
        if (pending) observed.add(pending);
        else slugs.add(m.owner.part.slug);
      }
      for (const slug of slugs) record(segment + " crosses " + slug);
    }
    for (const [name, route] of ready) {
      const cables = route.cables.map(cable => cable.map(wp => endpoint(model, defs, wp)));
      const runs = cables.map(cable => cable.map(end => end.position));
      const drawn = route.cables.map(cable => cable.every(wp => waypointShown(model, wp)));
      const only = list => list.filter((_, c) => drawn[c]);
      for (const issue of worldShape(name, only(runs), only(route.cables))) record(issue);
      if (!apart && step === closed && !stride) {
        for (const issue of excessiveBends(route)) record(name + " " + issue);
        for (const issue of wireFolds(name, runs, defs.views, route.cables)) record(issue);
      }
      for (const [c, points] of cables.entries()) {
        // A run whose rack or root is not in its place yet is not drawn.
        if (!drawn[c]) continue;
        for (let i = 1; i < points.length; ++i)
          check(`${name} cable ${c + 1} segment ${i}`, points[i - 1], points[i], undefined, name);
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


// A changing segment at a nonconvex seat must stay connected to the socket.
// At the midpoint the contracted margin gives a guaranteed occupied prefix.
// Each triangle plus a convex span section has one convex contact interval.
// Its possible interval must lie inside this prefix, or its guaranteed
// interval must touch the prefix, to certify the whole time interval.
export function seatedIntervalClear(m, a, b, seats, profile, drift) {
  const d = b.position.clone().sub(a.position), length = d.length();
  if (!length || drift >= margin) return false;
  d.divideScalar(length);
  const radius = Math.max(0, ...profile.map(p => p.length()));
  const low = margin - drift, high = margin + drift;
  let core = intervals(m.mesh, m.box, a.position, d, length, m.topology);
  // Across a virtual end cap a point can leave the solid without ever
  // touching visible paint. Trim its motion neighbourhood out of the core.
  let orientation = 0;
  const caps = capRanges(m.mesh, a.position, b.position, d, profile, drift, ([lo, hi], _at, vertices) => {
    if (lo > length || hi < 0 || Number.isNaN(orientation)) return;
    // Bound changes in the signed triple product of the ray and the two
    // triangle edges. Each difference of positions can change by 2*drift.
    const [p, q, r] = vertices;
    const u = q.clone().sub(p), v = r.clone().sub(p), normal = u.clone().cross(v);
    const delta = 2 * drift, areaChange = delta * (u.length() + v.length() + delta);
    const error = delta * normal.length() + (length + delta) * areaChange;
    const signed = length * d.dot(normal);
    if (Math.abs(signed) <= error || (orientation && orientation !== Math.sign(signed))) orientation = NaN;
    else orientation = Math.sign(signed);
  }, m.topology);
  // A straight cable ending outside every possible casting box can leave a
  // radial cap at its socket. If all possible boundary crossings face the
  // same way and the painted wall is clear, the occupied interval can only
  // be a prefix at the socket. This also covers a pin exactly on the cap.
  const other = seats[0] === m.node ? b : a;
  if (!profile.length && orientation && m.box.distanceToPoint(other.position) > drift &&
      !surfaceIntervals(m.mesh, a.position, b.position, d, [], high, high)
        .some(([lo, hi]) => hi >= 0 && lo <= length)) return true;
  for (const [lo, hi] of caps) {
    const trimmed = [];
    for (const [u, v] of core) {
      if (v < lo || u > hi) trimmed.push([u, v]);
      else {
        if (u < lo) trimmed.push([u, lo]);
        if (v > hi) trimmed.push([hi, v]);
      }
    }
    core = trimmed;
  }
  core.push(...surfaceIntervals(m.mesh, a.position, b.position, d, profile, low, radius + low));
  const joined = [];
  for (const [lo, hi] of core.sort((a, b) => a[0] - b[0])) {
    if (hi < 0 || lo > length) continue;
    if (joined.length && joined.at(-1)[1] >= lo) joined.at(-1)[1] = Math.max(joined.at(-1)[1], hi);
    else joined.push([lo, hi]);
  }
  const socketIntervals = joined.filter(([lo, hi]) =>
    (lo <= 0 && seats[0] === m.node) || (hi >= length && seats[1] === m.node));
  if (!socketIntervals.length) return false;
  // An exposed virtual cap could admit a new, disconnected solid interval.
  if (caps.some(([lo, hi]) => hi >= 0 && lo <= length && !socketIntervals.some(([u, v]) =>
    u <= Math.max(0, lo) && v >= Math.min(length, hi)))) return false;
  let clear = true;
  surfaceIntervals(m.mesh, a.position, b.position, d, profile, high, radius + high, ([lo, hi], at) => {
    if (!clear || hi < 0 || lo > length) return;
    lo = Math.max(0, lo); hi = Math.min(length, hi);
    if (socketIntervals.some(([start, end]) => start <= lo && end >= hi)) return;
    const [innerLo, innerHi] = at(low);
    clear = socketIntervals.some(([start, end]) =>
      Math.max(0, start, innerLo) <= Math.min(length, end, innerHi));
  });
  return clear;
}
