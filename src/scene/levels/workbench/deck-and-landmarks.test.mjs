import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Color, Euler, Quaternion, Vector3 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { C } from "../../../proof/primitives.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

const landmarks = ["beholder", "boat", "deck-horn", "seek-light"];
async function rest(t) {
  withoutPixels(t);
  return assemble(readSceneParts(), await sceneDefinitions());
}
const meshes = root => {
  const found = [];
  root.traverse(node => { if (node.isMesh) found.push(node); });
  return found;
};
const triangles = root => meshes(root).reduce((sum, { geometry }) => sum + (geometry.index ?? geometry.attributes.position).count / 3, 0);
const machine = (model, slug) => model.instances.get(slug)[0].joints.get("hardware").parent;

test("each landmark casts a simple shadow from just inside its own outline", async t => {
  const model = await rest(t);
  for (const slug of landmarks) {
    const [{ frame }] = model.instances.get(slug), shadow = model.shadows.get(frame);
    assert.ok(triangles(shadow) < triangles(frame) / 2, slug);
    shadow.updateMatrixWorld(true);
    // The proxy is in the body's own frame. The last thing in it is the machine.
    const cast = new Box3().setFromObject(shadow.children.at(-1), true).applyMatrix4(frame.matrixWorld);
    const body = new Box3().setFromObject(machine(model, slug), true);
    // Past its body it would shade the body itself.
    for (const axis of ["x", "y", "z"]) for (const gap of [cast.min[axis] - body.min[axis], body.max[axis] - cast.max[axis]])
      assert.ok(gap > -0.001 && gap < 0.3, `${slug} ${axis}: ${gap} m inside`);
  }
});

test("the horn and the lamp are turned the way they always were", async t => {
  const model = await rest(t);
  // The widest thing on each is the round front, whose middle the axis goes through.
  for (const [slug, paint, turn, from] of [
    ["deck-horn", "oxide", new Quaternion().setFromEuler(new Euler(0, -0.5, 1.15)), new Vector3(0, 1, 0)],
    ["seek-light", "win", new Quaternion().setFromEuler(new Euler(0.25, 0.45, 0)), new Vector3(0, 0, 1)],
  ]) {
    const front = meshes(machine(model, slug)).find(mesh => mesh.material.color.equals(new Color(C[paint])));
    // The bell is turned about y and laid forward, and the lens faces +z. Both are along the mesh's own z.
    const along = new Vector3(0, 0, 1).applyQuaternion(front.getWorldQuaternion(new Quaternion()));
    const was = from.applyQuaternion(turn).applyQuaternion(machine(model, slug).getWorldQuaternion(new Quaternion()));
    assert.ok(along.distanceTo(was) < 1e-6, slug);
  }
});

test("the rail's feet and caps stand out from its posts by 2 cm, and its bar is held at every cap", async t => {
  const model = await rest(t), [deck] = model.instances.get("bench-deck"), rail = deck.joints.get("rail");
  const boxes = meshes(rail).filter(mesh => mesh.geometry.type === "BoxGeometry").map(({ geometry, position, parent }) => ({ ...geometry.parameters, position, parent }));
  const posts = boxes.filter(({ width, height }) => width === 0.1 && height > 0.5), fittings = boxes.filter(({ width }) => width === 0.14);
  assert.equal(posts.length, 28);
  assert.equal(fittings.length, 2 * posts.length);
  for (const { position, parent } of posts) {
    const own = fittings.filter(fitting => fitting.parent === parent && Math.abs(fitting.position.z - position.z) < 1e-9);
    assert.deepEqual(own.map(({ depth }) => depth), [0.14, 0.14]);
    assert.ok(own.some(cap => Math.abs(cap.position.y - 1) < 1e-9));
  }
});
