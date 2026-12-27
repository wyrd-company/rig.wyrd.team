// Evaluate only the installed joints and geometry a candidate pair needs.
// Local positions, scales, fittings and paint geometry come from the assembly.
import { Matrix4, Quaternion, Vector3 } from "three";
import { pathPose, rest } from "../../src/scene/motion-paths.js";
import { endpoint, obstacles, requirePaintTransform, socketCasting } from "./clearance.js";
import { originDistance, posedSeatTopology, seatOriginLimit } from "./seat-castings.js";
import { corners, footSpeed, sectionFactor, walkingJoints } from "./motion-sampling.js";

import { localFrame, interiorVote, spanProfile } from "./clearance-distance.js";

const linear = [0, 1, 2, 4, 5, 6, 8, 9, 10];
const fixed = Symbol("fixed"), zAxis = new Vector3(0, 0, 1);

function nearest(node, table) {
  for (let n = node; n; n = n.parent) if (table.has(n)) return n;
}

// A rigid mount and its descendants share the same transform. The walking
// joints rotate; apart is a pure world Y translation for every rigid mount. On
// any other path `movers` names each joint of a body that moves of its own
// accord, with a bound on its fastest point's speed. Other joints ride those.
export function pathGeometry(scene, defs, callbacks, path, movers = () => []) {
  const { model, spans, ready } = scene, { coordinate } = path;
  const from = path.stops[0], to = path.stops.at(-1);
  const authored = coordinate !== "apart" && coordinate !== "stride";
  model.pose(rest);
  const walking = walkingJoints(model);
  const moving = new Map();
  if (authored) for (const { frame } of new Map(callbacks.map(c => [c.frame, c])).values()) {
    const it = model.motion.get(frame);
    for (const [name, speed] of movers(it)) {
      const node = it.joints.get(name);
      if (!node) throw Error("Missing authored joint " + it.part.slug + "." + name);
      moving.set(node, speed);
    }
  }
  const factor = coordinate === "stride" ? 0 : sectionFactor(model, spans, path);
  // Include declared ties that are fully retracted at rest. Their painted
  // meshes become visible when the other fitting moves.
  const hiddenSpans = new Set(spans.flatMap(({ slug, name }) =>
    model.instances.get(slug).map(it => it.joints.get(name))));
  model.pose({ ...rest, apart: 1 });
  const lifted = new Map();
  model.world.traverse(n => lifted.set(n, n.matrixWorld.elements[13]));
  model.pose(rest);
  // A piece that is hidden at rest can be drawn somewhere along the path.
  const hidden = [];
  if (authored) model.world.traverse(n => { if (!n.visible) hidden.push(n); });
  for (const n of hidden) n.visible = true;
  const meshes = obstacles(model, hiddenSpans);
  for (const n of hidden) n.visible = false;
  const restY = new Map();
  model.world.traverse(n => restY.set(n, n.matrixWorld.elements[13]));
  function motion(node, points) {
    const rise = node ? lifted.get(node) - restY.get(node) : 0;
    if (coordinate === "apart") {
      const level = Math.round(rise);
      if (Math.abs(rise - level) > 1e-7) throw Error("Non-integral level lift");
      return { group: level, rise: level, speed: () => Math.abs(level) };
    }
    if (authored) {
      const group = nearest(node, moving);
      return { group: group ?? fixed, rise: 0, speed(t) {
        let bound = 0;
        for (let n = group; n; n = nearest(n.parent, moving)) bound += moving.get(n)(t);
        return bound;
      } };
    }
    const group = nearest(node, walking);
    if (!group) return { group: fixed, rise: 0, speed: () => 0 };
    const { origin, angular, linear, phase } = walking.get(group);
    const v = linear + angular * Math.max(...points.map(p => p.distanceTo(origin)));
    return { group, rise: 0, speed(t) { return v * footSpeed(t + phase); } };
  }

  const owners = new Map(), points = new Map();
  let epoch = 0, value = 0;
  // Visibility is inherited, and only the pose changes it.
  let drawnAt = -1, drawnNodes;
  function isDrawn(node) {
    if (drawnAt !== epoch) { drawnAt = epoch; drawnNodes = new Map([[null, true]]); }
    if (!drawnNodes.has(node)) drawnNodes.set(node, node.visible && isDrawn(node.parent));
    return drawnNodes.get(node);
  }
  function point(w) {
    const id = JSON.stringify(w);
    if (points.has(id)) return points.get(id);
    const base = endpoint(model, defs, w);
    const p = { ...motion(base.node, [base.position]), base, position: base.position.clone(), socket: base.socket };
    p.update = () => {
      if (p.epoch === epoch) return p;
      p.epoch = epoch;
      if (coordinate === "apart") p.position.copy(base.position).y += value * p.rise;
      else if (base.node) base.node.localToWorld(p.position.copy(base.local));
      return p;
    };
    points.set(id, p);
    return p;
  }
  const segments = [];
  for (const [wire, route] of ready) for (const [i, run] of route.cables.entries())
    for (let j = 1; j < run.length; j++) segments.push({
      name: `${wire} cable ${i + 1} segment ${j}`, a: point(run[j - 1]), b: point(run[j]), wire,
      // A run is drawn while everything that holds it is.
      drawn: () => run.every(w => isDrawn(point(w).base.node ?? null)),
    });

  const joints = new Map();
  for (const { slug, name, from, to } of spans) for (const it of model.instances.get(slug)) {
    const node = it.joints.get(name);
    const segment = { name: slug + "." + name, a: point(from), b: point(to), self: node };
    joints.set(node, segment);
    segments.push(segment);
  }
  for (const m of meshes) {
    const node = m.node, span = joints.get(node);
    const matrix = node.matrixWorld.clone(), parentMotion = motion(node.parent, [new Vector3().setFromMatrixPosition(node.parent.matrixWorld)]);
    if (!span) Object.assign(m, motion(node, corners(m.box)));
    else {
      const { a, b } = span;
      const rigid = a.group === b.group && (coordinate === "apart" || a.group === parentMotion.group);
      m.group = rigid ? a.group : node;
      m.rise = rigid ? a.rise : undefined;
      m.speed = t => rigid ? Math.max(a.speed(t), b.speed(t)) :
        Math.max(a.speed(t), b.speed(t)) + factor * (a.speed(t) + b.speed(t));
      if (coordinate === "stride" && (a.group !== fixed || b.group !== fixed))
        throw Error(span.name + " needs a walking span orientation bound");
      span.radius = Math.max(...spanProfile(node).map(v => v.length()));
      span.painted = m;
    }
    // Linear measurements survive translation; eligibility also depends on
    // which side of the physical world-origin limit this pose occupies.
    const measured = matrix.clone();
    let inRange = originDistance(matrix) <= seatOriginLimit;
    m.visible = node.visible;
    m.update = () => {
      if (m.epoch === epoch) return m;
      if (span || coordinate === "apart") {
        node.updateWorldMatrix(true, false);
        requirePaintTransform(node);
      }
      if (span) {
        const parent = node.parent.matrixWorld.clone();
        if (coordinate !== "apart") { node.parent.updateWorldMatrix(true, false); parent.copy(node.parent.matrixWorld); }
        else parent.elements[13] += value * parentMotion.rise;
        const frame = localFrame(parent);
        const a = frame.point(span.a.update().position);
        const b = frame.point(span.b.update().position);
        const d = b.clone().sub(a), length = d.length();
        m.visible = length > 0;
        const orientation = new Quaternion().setFromUnitVectors(zAxis, d.normalize());
        m.mesh.matrixWorld.multiplyMatrices(parent, new Matrix4().compose(a.lerp(b, 0.5), orientation,
          new Vector3(node.scale.x, node.scale.y, length)));
      } else if (coordinate === "apart") {
        m.mesh.matrixWorld.copy(matrix).elements[13] += value * m.rise;
      } else {
        node.updateWorldMatrix(true, false);
        m.mesh.matrixWorld.copy(node.matrixWorld);
        m.visible = isDrawn(node);
      }
      const current = m.mesh.matrixWorld;
      requirePaintTransform(node, current);
      if (m.localTopology) {
        const allowed = originDistance(current) <= seatOriginLimit;
        if (allowed !== inRange || linear.some(i => measured.elements[i] !== current.elements[i])) {
          m.topology = posedSeatTopology(m.localTopology, current);
          measured.copy(current);
          inRange = allowed;
        }
      }
      m.mesh.matrix.copy(current);
      m.box.copy(m.mesh.geometry.boundingBox).applyMatrix4(m.mesh.matrixWorld);
      m.epoch = epoch;
      return m;
    };
    if (!owners.has(m.owner)) owners.set(m.owner, []);
    owners.get(m.owner).push(m);
  }
  const active = callbacks.filter(c => coordinate === "stride" ? model.motion.get(c.frame).part.kind === "leg" :
    authored && model.motion.get(c.frame).part.kind !== "leg");
  // The velocity bounds and shared-carrier cancellations describe slides and
  // rigid rotations. A changing scale (or turning below an anisotropic scale)
  // changes the metric. Exact poses can still be inspected, but this path
  // has no continuous clearance bound for the deforming carrier.
  const monitored = new Map();
  function track(node, similarityAbove) {
    if (monitored.has(node) || joints.has(node)) return;
    monitored.set(node, { scale: node.scale.clone(),
      rotation: similarityAbove ? undefined : node.quaternion.clone(),
      linearMatrix: node.matrixAutoUpdate ? undefined : node.matrix.clone() });
    const { x, y, z } = node.scale;
    const similarity = similarityAbove && node.matrixAutoUpdate && Math.abs(x) === Math.abs(y) && Math.abs(y) === Math.abs(z);
    for (const child of node.children) track(child, similarity);
  }
  if (active.length) track(model.world, true);
  const paint = [];
  model.world.traverse(n => { if (n.isMesh) paint.push(n); });
  function deformedCarrier() {
    // An invalid matrix can move a casting outside every broad-phase query.
    // Validate the composed paint before any pair can be skipped, including
    // hidden paint and the fitted spans reconstructed from the posed pins.
    model.world.updateMatrixWorld(true);
    for (const node of paint) requirePaintTransform(node);
    for (const span of joints.values()) span.painted?.update();
    if (coordinate === "apart") {
      // A manifest lift changes just this entry of an already validated affine matrix.
      for (const m of meshes) if (!m.isSpan && !Number.isFinite(restY.get(m.node) + value * m.rise))
        m.update(); // validates the lifted matrix
    }
    for (const [node, initial] of monitored) {
      if (node.matrixAutoUpdate !== (initial.linearMatrix === undefined) ||
          !node.scale.equals(initial.scale) || initial.rotation && !node.quaternion.equals(initial.rotation) ||
          initial.linearMatrix && linear.some(i => node.matrix.elements[i] !== initial.linearMatrix.elements[i])) return node;
    }
  }
  function set(t) {
    value = t;
    epoch++;
    if (active.length) {
      const pose = pathPose(path, t);
      for (const fn of active) fn.apply(pose);
    }
  }
  const cuts = [from, to];
  if (coordinate === "stride") for (const { phase } of walking.values())
    for (const x of [0.78, 1, 1.78]) if (x - phase > 0 && x - phase < 1) cuts.push(x - phase);
  // Cancelling a shared rigid motion preserves the cable gap, but can
  // carry its casting across the absolute seat limit. Integrate the origin's
  // own piecewise speed bound over the path to rule that out where possible.
  const stops = [...new Set(cuts)].sort((a, b) => a - b);
  for (const m of meshes) {
    if (!m.localTopology) continue;
    const origin = new Vector3().setFromMatrixPosition(m.update().mesh.matrixWorld);
    const { speed } = motion(m.node, [origin]);
    let travel = 0;
    for (let i = 1; i < stops.length; i++)
      travel += (stops[i] - stops[i - 1]) * speed((stops[i] + stops[i - 1]) / 2);
    if (travel && Math.abs(origin.length() - seatOriginLimit) <= travel + 1e-8) m.rangeSpeed = speed;
  }
  // The casting selected for an embedded socket is independent of the cable
  // approach. Re-evaluate whenever its own part has independently moving joints.
  for (const p of points.values()) {
    const castings = (owners.get(p.socket) ?? []).filter(m => m.localTopology);
    const invariant = castings.every(m => m.group === p.group && !m.rangeSpeed);
    let candidates = castings, fixedSeat = invariant;
    const seats = new Map();
    p.prepareSeat = (_left, t, width) => {
      if (invariant) return 0;
      seats.clear();
      const position = p.update().position;
      let speed = 0;
      candidates = castings.filter(m => {
        const relative = m.group === p.group ? 0 : m.speed(t) + p.speed(t);
        if (m.update().box.distanceToPoint(position) > relative * width + 0.00001) return false;
        speed = Math.max(speed, relative, m.rangeSpeed?.(t) ?? 0);
        return true;
      });
      fixedSeat = candidates.every(m => m.group === p.group && !m.rangeSpeed);
      return speed;
    };
    p.seat = self => {
      if (!p.socket) return;
      const previous = seats.get(self);
      if (previous?.epoch === epoch) return previous.node;
      const node = socketCasting(candidates.map(m => m.update()).filter(m => m.visible), p.update(), self);
      seats.set(self, { epoch, node });
      return node;
    };
    p.stableSeat = (self, t, halfWidth) => {
      const seat = p.seat(self);
      if (!seat || fixedSeat) return seat;
      // All candidate ranks must stay fixed. A swept box can exclude the
      // socket; otherwise repeat the three votes for its entire drift ball.
      return candidates.every(m => {
        const travel = (m.rangeSpeed?.(t) ?? 0) * halfWidth;
        if (travel && Math.abs(originDistance(m.update().mesh.matrixWorld) - seatOriginLimit) <= travel + 1e-8) return false;
        if (m.group === p.group) return true;
        const drift = (m.speed(t) + p.speed(t)) * halfWidth;
        const point = p.update().position;
        if (!drift || m.update().box.distanceToPoint(point) > drift + 0.00001) return true;
        return !m.topology || interiorVote(m.mesh, m.topology, point, drift) !== undefined;
      }) ? seat : undefined;
    };
    p.seatChanges = !invariant;
  }
  return { set, meshes, segments, cuts, deformedCarrier };
}
