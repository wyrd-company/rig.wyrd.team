import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { endpoint, obstacles, socketCasting } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { meets } from "../../../../tests/scene/solid-geometry.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { crane, craneShadow } from "./crane.js";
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
    // The credentials wire has two brackets on this post's face.
    if (x < 0 && z < -post - far) assert.ok([10.1, 21.8].every(at => Math.abs(y - at) > 0.2), "beside a bracket, at " + y);
  }
});

test("the rope runs in one piece from the drum to where it is made fast, and its falls hang plumb over the hook", () => {
  const { frame } = alone(), rope = frame.getObjectByName("rope");
  // Four corners at each place it bends, and four faces between one place and the next.
  const places = new Set(corners(rope).map(p => p.toArray().map(v => v.toFixed(3)).join())).size / 4;
  assert.equal(rope.geometry.attributes.position.count / 6, 4 * (places - 1), "one skin from end to end");
  const falls = corners(rope).filter(p => p.y < 27 && p.y > hook.y + 0.1);
  assert.equal(falls.length, 0, "a fall has no joint between the sheaves and the block");
  const ends = corners(rope).filter(p => Math.abs(p.y - hook.y - 0.08) < 0.03), middle = new Vector3();
  for (const p of ends) middle.add(p);
  middle.divideScalar(ends.length);
  assert.ok(Math.hypot(middle.x - hook.x, middle.z - hook.z) < 0.01, "the falls are off the hook by " + Math.hypot(middle.x - hook.x, middle.z - hook.z));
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
