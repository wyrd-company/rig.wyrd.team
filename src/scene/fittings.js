import { Matrix4, Vector3 } from "three";

// A vector lives in the body frame. A string names a joint's origin.
// A moving fitting therefore has a single translation, on its joint.
function binding(instance, name, child) {
  const point = name == null ? instance.body.anchor : instance.body.fittings[name];
  if (point?.isVector3) return { node: instance.frame, point };
  const node = instance.joints.get(point);
  if (node) return { node, point: new Vector3() };
  throw Error((child ? child + " on " : "") + instance.part.slug + " lacks " +
    (typeof point === "string" ? "joint " + point : "fitting " + name));
}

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
