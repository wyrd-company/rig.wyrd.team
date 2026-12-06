import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { assemble, location } from "../../src/scene/assembly.js";
import { inspectRoutes } from "../../src/scene/routes.js";
import { inspectSpans } from "../../src/scene/fittings.js";
import { cabinSteps, shotPose } from "../../src/proof/shots.js";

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
  if (wp.offset) return { position };
  let socket = instance, fitting = wp.fitting;
  while (typeof socket.body.fittings[fitting]?.at === "string") {
    const alias = socket.body.fittings[fitting];
    socket = socket.primary(alias.at);
    fitting = alias.fitting;
  }
  return { position, socket };
}

// Build world bounds for this pose. The narrow phase uses both sides of the
// actual paint triangles. Proxies share geometry without changing its material.
export function obstacles(model) {
  const meshes = [];
  model.world.traverseVisible(node => {
    if (!node.isMesh) return;
    let parent = node;
    while (!model.motion.has(parent)) parent = parent.parent;
    const mesh = new Mesh(node.geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(node.matrixWorld);
    mesh.matrixWorld.copy(node.matrixWorld);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    meshes.push({ node, mesh, box, owner: model.motion.get(parent) });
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
  let entry, last = -Infinity;
  for (const hit of ray.intersectObject(mesh, false)) {
    const x = hit.distance - retreat;
    if (Math.abs(x - last) < epsilon) continue;
    last = x;
    if (hit.face.normal.dot(local) < 0) {
      if (entry !== undefined) ranges.push([entry, entry]);
      entry = x;
    } else {
      ranges.push([entry ?? x, x]);
      entry = undefined;
    }
  }
  if (entry !== undefined) ranges.push([entry, entry]);
  return ranges;
}

export function intersections(meshes, a, b, self) {
  const direction = b.position.clone().sub(a.position), length = direction.length();
  if (length < epsilon) return [];
  direction.divideScalar(length);
  const segment = new Box3().setFromPoints([a.position, b.position]);
  const occupied = new Map();
  for (const { node, mesh, box, owner } of meshes) {
    if (node === self || !segment.intersectsBox(box)) continue;
    const ranges = intervals(mesh, box, a.position, direction, length)
      .filter(([lo, hi]) => hi > epsilon && lo < length - epsilon);
    if (!ranges.length) continue;
    if (!occupied.has(owner)) occupied.set(owner, []);
    occupied.get(owner).push(...ranges);
  }
  const hits = [];
  for (const [owner, ranges] of occupied) {
    ranges.sort((a, b) => a[0] - b[0]);
    const runs = [];
    for (const [lo, hi] of ranges) {
      const last = runs.at(-1);
      if (last && lo <= last[1] + epsilon) last[1] = Math.max(last[1], hi);
      else runs.push([lo, hi]);
    }
    for (const [lo, hi] of runs) {
      // Only the contiguous material at the socket may seat the line. Once
      // it emerges, a second crossing of that same part is also a collision.
      if (owner === a.socket && lo <= epsilon) continue;
      if (owner === b.socket && hi >= length - epsilon) continue;
      hits.push(owner.part.slug);
      break;
    }
  }
  return hits;
}

export function clearance(parts, defs) {
  const model = assemble(parts, defs);
  const { ready } = inspectRoutes(defs, model.entries);
  const spans = [...inspectSpans(model.entries)].filter(span => !span.missing.size);
  const cabinPoses = [0, ...cabinSteps.map((_, i) => shotPose("cabin-step-" + (i + 1)).cabin)];
  const failures = new Map();
  for (const cabin of cabinPoses) for (const apart of [0, 0.5, 1]) {
    model.pose({ cabin, apart, stride: 0 });
    const meshes = obstacles(model);
    function check(segment, a, b, self) {
      for (const slug of intersections(meshes, a, b, self)) {
        const key = segment + " crosses " + slug;
        if (!failures.has(key)) failures.set(key, []);
        failures.get(key).push([cabin, apart]);
      }
    }
    for (const [name, route] of ready) {
      for (const [c, cable] of route.cables.entries()) {
        const points = cable.map(wp => endpoint(model, defs, wp));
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
  return { failures, parts: model.entries.size, levels: [...new Set([...model.entries.values()].map(e => e.part.level))], wires: ready.size, spans: spans.length };
}
