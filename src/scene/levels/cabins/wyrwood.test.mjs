import assert from "node:assert/strict";
import test from "node:test";
import { Group, Raycaster, Vector3 } from "three";
import { lamps, masses } from "./crown.js";
import { hookAt, TURN } from "./measures.js";
import { bankFittings } from "./rack.js";
import { rootCollars } from "./roots.js";
import { tree } from "./wyrwood.js";

const frame = new Group(), joints = new Map();
tree({ frame, joint: (name, node) => joints.set(name, node) });
frame.updateMatrixWorld(true);
/** From a point in the tree's frame straight in to the trunk's middle: how far off the bark it is. */
function offBark(point) {
  const { geometry } = joints.get("trunk"), at = geometry.attributes.position, sides = 30, middles = [];
  for (let row = 0; row < at.count / sides; row++) {
    const middle = new Vector3();
    for (let i = 0; i < sides; i++) middle.add(new Vector3().fromBufferAttribute(at, row * sides + i));
    middles.push(middle.divideScalar(sides));
  }
  const next = middles.findIndex(p => p.y > point.y), a = middles[next - 1], b = middles[next];
  const middle = a.clone().lerp(b, (point.y - a.y) / (b.y - a.y)), out = point.clone().sub(middle), far = 3;
  const ray = new Raycaster(middle.clone().addScaledVector(out.clone().normalize(), far), out.clone().normalize().negate());
  const [hit] = ray.intersectObject(joints.get("trunk"), false);
  return out.length() - (far - hit.distance);
}

test("the bark is where the credentials wire and the two root collars meet it", () => {
  const collars = rootCollars.map(({ at: [x, y, z] }) => {
    const p = new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), TURN).add(new Vector3(...hookAt));
    return p.sub(new Vector3(1, 10.6, 0));
  });
  for (const point of [new Vector3(-5.437, 21.102, 0.102), ...collars])
    assert.ok(Math.abs(offBark(point)) < 0.1, point.toArray() + " is " + offBark(point) + " m off the bark");
});

test("a lamp hangs for each cabin on the rack and for the workspace on the hook", () => {
  const cabins = Object.keys(bankFittings).filter(name => /^roof-\d+$/.test(name)).length;
  assert.equal(lamps.length, cabins + 1);
});

test("no leaf mass is larger than the ball the lines were laid out round", () => {
  for (const [i, { at, size }] of masses.entries()) {
    const { position } = frame.getObjectByName("leaves-" + (i + 1)).geometry.attributes;
    for (let k = 0; k < position.count; k++) {
      const p = new Vector3().fromBufferAttribute(position, k).sub(at);
      assert.ok(Math.hypot(p.x, p.y / 0.72, p.z) < size + 1e-4, "leaf mass " + (i + 1));
    }
  }
});
