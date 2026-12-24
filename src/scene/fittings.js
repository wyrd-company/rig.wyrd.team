import { Matrix4, Vector3 } from "three";

// Check the declared endpoint without constructing its geometry. An alias
// has the same availability as the fitting on the part it refers to.
export function missingFitting(entries, { at, fitting }, path = new Set()) {
  const entry = entries.get(at);
  if (!entry) return at;
  const key = at + "." + fitting;
  if (!Object.hasOwn(entry.body.fittings, fitting)) return key;
  const point = entry.body.fittings[fitting];
  if (typeof point.at !== "string") return;
  if (path.has(key)) throw Error("Fitting alias cycle at " + key);
  path.add(key);
  return missingFitting(entries, point, path);
}

export function* inspectSpans(entries) {
  for (const [slug, { body }] of entries) {
    for (const [name, [from, to]] of Object.entries(body.spans ?? {})) {
      const missing = new Set([missingFitting(entries, from), missingFitting(entries, to)].filter(Boolean));
      yield { slug, name, from, to, missing };
    }
  }
}

// A vector lives in the body frame. A string names a joint's origin.
// A moving fitting therefore has a single translation, on its joint.
function binding(instance, name, child, visited = new Set()) {
  const point = name == null ? instance.body.anchor : instance.body.fittings[name];
  if (typeof point?.at === "string") {
    const target = instance.primary(point.at);
    if (!target) throw Error(instance.part.slug + "." + name + " needs " + point.at);
    if (visited.has(point)) throw Error("Fitting alias cycle at " + instance.part.slug + "." + name);
    visited.add(point);
    return binding(target, point.fitting, child, visited);
  }
  if (point?.isVector3) return { node: instance.frame, point };
  const node = instance.joints.get(point);
  if (node) return { node, point: new Vector3() };
  throw Error((child ? child + " on " : "") + instance.part.slug + " lacks " +
    (typeof point === "string" ? "joint " + point : "fitting " + name));
}

const drawn = node => {
  for (let n = node; n; n = n.parent) if (!n.visible) return false;
  return true;
};
/** Whether what holds a fitting, or the anchor, is drawn in this pose. */
export const shown = (instance, name) => drawn(binding(instance, name).node);

export function location(instance, name, offset) {
  const { node, point } = binding(instance, name);
  const local = point.clone();
  if (offset) local.add(new Vector3(...offset));
  return node.localToWorld(local);
}

export function mountAt(frame, carrier, fitting, child) {
  const { node, point } = binding(carrier, fitting, child);
  node.add(frame);
  frame.position.copy(point);
}

// Place an origin in the standing world, then carry it in its parent's frame.
export function surveyed(x, y, z) {
  return ({ frame }) => {
    frame.parent.updateWorldMatrix(true, false);
    new Matrix4().copy(frame.parent.matrixWorld).invert()
      .multiply(new Matrix4().makeTranslation(x, y, z))
      .decompose(frame.position, frame.quaternion, frame.scale);
  };
}
