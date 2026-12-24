import { Group, Vector3 } from "three";
import { inspectSpans, location } from "./fittings.js";
import { C } from "../proof/primitives.js";
import { markPlate } from "../proof/engraving.js";
import { registry } from "./registry.js";

// A carrier is built before its children, even if the list names it later.
// Each carrier instance has its own frame. A child of a repeated part uses
// its primary instance unless the list explicitly names other carriers.
export function assemble(parts, defs) {
  const entries = registry(parts, defs);
  const world = new Group(),
    instances = new Map(),
    building = new Set();
  const motion = new Map(),
    shadows = new Map(),
    poseBodies = [];
  const names = [null, ...entries.keys()];
  for (const name of defs.points.keys())
    if (!entries.has(name)) names.push(name);
  const ids = new Map(names.map((name, id) => [name, id]));
  const levels = { "01": 0, "02": 9, "03": 20, "04": 32 };
  const lifts = [];
  const siblings = new Map();
  for (const entry of entries.values()) {
    for (const parent of entry.carriers) {
      const key = JSON.stringify([parent, entry.part.kind]);
      if (!siblings.has(key)) siblings.set(key, []);
      siblings.get(key).push(entry.part);
    }
  }

  function build(slug) {
    if (instances.has(slug)) return instances.get(slug);
    if (building.has(slug)) throw Error("Scene carrier cycle at " + slug);
    building.add(slug);
    const { part, body, id, carriers } = entries.get(slug);
    const mounted = carriers.map((parent) => {
      const carrier = entries.has(parent) ? build(parent)[0] : null;
      const peers = siblings.get(JSON.stringify([parent, part.kind]));
      const frame = new Group(),
        joints = new Map();
      const instance = { frame, joints, body, part, id, carrier,
        primary: other => entries.has(other) ? build(other)[0] : null };
      (carrier?.frame ?? world).add(frame);
      let rule = defs.placements.get(slug) ?? defs.rules.get(part.kind);
      if ((parent && !carrier) || part.on_unknown)
        rule = defs.fallbacks.get(slug) ?? defs.placements.get(slug);
      if (!rule)
        throw Error(
          slug + " needs a named placement until its carrier is present",
        );
      rule({
        frame,
        part,
        carrier,
        siblings: peers,
        index: peers.indexOf(part),
        count: peers.length,
      });
      const rise =
        (levels[part.level] ?? 0) - (levels[carrier?.part.level] ?? 0);
      if (rise) {
        const lift = new Group();
        frame.parent.add(lift);
        lift.add(frame);
        lifts.push({ lift, rise });
      }
      const ctx = {
        frame,
        part,
        siblings: peers,
        paint: C,
        markPlate,
        joint(name, node, offset) {
          if (joints.has(name)) throw Error(slug + " already has joint " + name);
          const pin = offset ? new Group() : node;
          if (offset) {
            node.add(pin);
            pin.position.copy(offset);
          }
          joints.set(name, pin);
          motion.set(node, instance);
        },
        onPose(apply) {
          poseBodies.push(apply);
        },
      };
      motion.set(frame, instance);
      for (const node of body.build(ctx) ?? []) frame.add(node);
      if (body.shadow) {
        const proxy = new Group();
        for (const mesh of body.shadow({ ...ctx, frame: proxy }) ?? [])
          proxy.add(mesh);
        shadows.set(frame, proxy);
      }
      return instance;
    });
    building.delete(slug);
    instances.set(slug, mounted);
    return mounted;
  }
  for (const slug of entries.keys()) build(slug);

  const spans = [];
  for (const { slug, name, from, to, missing } of inspectSpans(entries)) {
    for (const { joints } of instances.get(slug)) {
      const node = joints.get(name);
      if (!node) throw Error(slug + " lacks span joint " + name);
      if (missing.size) node.visible = false;
      else spans.push({ node, from, to });
    }
  }

  const zAxis = new Vector3(0, 0, 1);
  function pose(value) {
    for (const apply of poseBodies) apply(value);
    // Separate levels once at their boundary, including across carriers.
    for (const { lift, rise } of lifts) {
      const target = lift.parent.getWorldPosition(lift.position);
      target.y += rise * value.apart;
      lift.parent.worldToLocal(target);
    }
    // Fitted geometry reads the finished pose, including other parts' joints.
    for (const { node, from, to } of spans) {
      const a = instances.get(from.at)[0], b = instances.get(to.at)[0];
      const start = node.parent.worldToLocal(location(a, from.fitting));
      const end = node.parent.worldToLocal(location(b, to.fitting));
      node.position.copy(start).lerp(end, 0.5);
      const direction = end.sub(start);
      node.scale.z = direction.length();
      node.visible = node.scale.z > 0;
      if (node.visible) node.quaternion.setFromUnitVectors(zAxis, direction.normalize());
    }
    world.updateMatrixWorld(true);
  }

  function contains(slug, id) {
    return (instances.get(names[id]) ?? []).some((instance) => {
      for (let at = instance; at; at = at.carrier)
        if (at.part.slug === slug) return true;
      return false;
    });
  }
  world.updateMatrixWorld(true);
  return {
    world,
    entries,
    instances,
    names,
    ids,
    contains,
    motion,
    shadows,
    pose,
  };
}

export { location, shown } from "./fittings.js";
