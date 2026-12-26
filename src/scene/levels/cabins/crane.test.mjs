import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Line3, Vector3 } from "three";
import { endpoint, obstacles, socketCasting } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { meets } from "../../../../tests/scene/solid-geometry.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { crane, craneShadow, ropePath, wheels } from "./crane.js";
import { hook } from "./landmarks.js";

test("the deck carries the crane and the shelf extends past both outboard feet", async t => {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });

  const model = assemble(readSceneParts(), await sceneDefinitions());
  const { part, body, joints } = model.instances.get("menagerie-crane")[0];
  assert.equal(part.on, "leg-04-menagerie");
  assert.equal(body.fixedTo, "overlay-deck");

  const bounds = node => new Box3().setFromObject(node, true);
  const deck = bounds(model.instances.get("overlay-deck")[0].joints.get("deck"));
  const shelf = bounds(joints.get("shelf"));
  const bracket = bounds(joints.get("bracket"));
  const epsilon = 1e-6;
  assert.ok(Math.abs(shelf.max.y - deck.max.y) < epsilon, "shelf flush with deck");
  assert.ok(shelf.max.y - shelf.min.y >= 0.1 - epsilon, "shelf thickness");
  assert.ok(Math.abs(bracket.max.y - shelf.min.y) < epsilon, "bracket top level with shelf underside");

  // Follow the bracket if it slides along the cut while staying at the same height.
  const paint = obstacles(model);
  const mesh = name => paint.filter(item => item.node === joints.get(name));
  const at = bracket.getCenter(new Vector3()).setY(bracket.max.y);
  const gap = meets(mesh("bracket"), mesh("shelf"), { at, direction: new Vector3(0, 1, 0) });
  assert.equal(gap, undefined, "bracket top meets shelf underside: " + gap?.reason);

  for (const side of ["left", "right"]) {
    const foot = bounds(joints.get("outboard-" + side));
    assert.ok(foot.min.x - shelf.min.x >= 0.1 - epsilon, side + " foot at left edge");
    assert.ok(shelf.max.x - foot.max.x >= 0.1 - epsilon, side + " foot at right edge");
    assert.ok(foot.min.z - shelf.min.z >= 0.1 - epsilon, side + " foot at outer edge");
  }
});

const alone = () => {
  const frame = new Group(), joints = new Map();
  crane({ frame, joint: (name, node) => joints.set(name, node) });
  frame.updateMatrixWorld(true);
  return { frame, joints };
};
const corners = root => {
  const list = [];
  root.traverse(node => {
    const at = node.geometry?.attributes.position;
    for (let i = 0; i < at?.count; i++) list.push(new Vector3().fromBufferAttribute(at, i).applyMatrix4(node.matrixWorld));
  });
  return list;
};

test("nothing on the tower stands more than 3 cm out of its posts, and nothing at all toward the rack", () => {
  const points = corners(alone().joints.get("tower")), post = 0.95, far = 1e-4;
  for (const { x, y, z } of points) {
    assert.ok(x > -post - far && x < post + far, "at x " + x);
    assert.ok(Math.abs(z) < post + 0.03 + far, "at z " + z);
    // The credentials wire climbs this post's face, at x -0.8, and asks for 8 cm.
    if (x < -0.72 && z < -post - far) assert.fail("in the wire's way, at " + y);
  }
});

/** How near a run of the rope comes to an axle, where it is beside the wheel. */
function nearest(from, to, { at, axle }) {
  let least = Infinity;
  for (let i = 0; i <= 50; i++) {
    const p = from.clone().lerp(to, i / 50).sub(at);
    // A wheel is 9 cm thick or 10, and the rope 5.
    if (Math.abs(p[axle]) < 0.07) least = Math.min(least, axle === "z" ? Math.hypot(p.x, p.y) : Math.hypot(p.y, p.z));
  }
  return least;
}

test("the rope lies on its wheels and goes through none, leaves the last at a tangent and ends in its iron", () => {
  const { frame } = alone(), jib = frame.getObjectByName("rope-run").parent, rope = ["rope-run", "rope-falls"].map(name => frame.getObjectByName(name)), half = 0.025;
  // The skin follows the path: each corner of it is half the rope's thickness off, both ways.
  const skin = rope.flatMap(({ geometry: { attributes: { position } } }) => Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i)));
  for (const p of skin) assert.ok(ropePath.some((at, i) => i && new Line3(ropePath[i - 1], at).closestPointToPoint(p, true, new Vector3()).distanceTo(p) < 0.04), "the skin leaves the path at " + p.toArray());
  assert.equal(skin.length, 6 * 4 * (ropePath.length - 1), "a stretch of the path has no rope");
  for (const wheel of wheels) {
    const drawn = jib.getObjectByName(wheel.name);
    assert.ok(Math.abs(drawn.geometry.parameters.radiusTop - wheel.rim) < 1e-9 && drawn.position.distanceTo(wheel.at) < 1e-9, wheel.name);
    const runs = ropePath.slice(1).map((to, i) => nearest(ropePath[i], to, wheel)), least = Math.min(...runs);
    // A run between two corners on the wheel is a chord, and cuts in by 7 mm at most.
    assert.ok(least > wheel.rim + half - 0.008, `the rope is ${least} from the middle of ${wheel.name}, whose rim is at ${wheel.rim}`);
    assert.ok(runs.filter(d => d < wheel.rim + half + 0.001).length >= 4, "the rope lies on " + wheel.name);
  }
  const [last, end] = ropePath.slice(-2), out = last.clone().sub(wheels[1].at).setZ(0), way = end.clone().sub(last);
  assert.ok(Math.abs(out.dot(way)) < 1e-6 && Math.abs(way.z) < 1e-9, "it leaves the wheel at a tangent");
  const iron = new Box3().setFromBufferAttribute(jib.getObjectByName("rope-end").geometry.attributes.position);
  assert.ok(iron.containsPoint(end) && !iron.containsPoint(last), "it ends in its iron");
  assert.ok(Math.abs(ropePath[6].x - ropePath[7].x) < 1e-9 && Math.abs(ropePath[6].z - ropePath[7].z) < 1e-9, "the fall hangs plumb");
  const over = jib.localToWorld(wheels[2].at.clone());
  assert.ok(Math.hypot(over.x - hook.x, over.z - hook.z) < 0.01, "the block is over the hook");
});

test("the crane's shadow has its outline in few faces", () => {
  const { frame } = alone(), shadow = new Group();
  craneShadow({ frame: shadow });
  shadow.updateMatrixWorld(true);
  const [a, b] = [frame, shadow].map(root => new Box3().setFromObject(root, true));
  for (const end of ["min", "max"]) assert.ok(a[end].distanceTo(b[end]) < 1.2, end + " " + a[end].distanceTo(b[end]));
  assert.ok(corners(shadow).length < corners(frame).length / 3);
});

test("the registry line is held at both ends inside the jib's closed box", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), model = assemble(readSceneParts(), defs), box = model.instances.get("menagerie-crane")[0].frame.getObjectByName("jib");
  model.pose(rest);
  const meshes = obstacles(model);
  for (const fitting of ["fairlead-in", "fairlead-out"])
    assert.equal(socketCasting(meshes, endpoint(model, defs, { at: "menagerie-crane", fitting })), box, fitting);
});
