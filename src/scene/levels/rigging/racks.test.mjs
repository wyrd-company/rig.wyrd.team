import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Matrix4 } from "three";
import { OBB } from "three/addons/math/OBB.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";
import { rest } from "../../motion-paths.js";

test("lantern falls and overlay rings leave the front of every tool rack clear", async t => {
  // Only the textures on the tool faces require a canvas under Node.
  const ink = {
    fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, moveTo() {},
    lineTo() {}, arc() {}, stroke() {}, fill() {}, save() {}, restore() {}, translate() {}, scale() {}, measureText() { return { width: 1 }; },
  };
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const instances = [...model.instances.values()].flat();
  const racks = instances.filter(({ part }) => part.kind === "rack");
  assert.equal(racks.length, 5);
  const falls = new Set(["lantern-lines", "project-overlays", "workspace-overlay"]);
  const clashes = new Set();
  for (const apart of [0, 0.5, 1]) {
    model.pose({ ...rest, apart });
    const lines = [];
    model.world.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      let parent = mesh;
      while (!model.motion.has(parent)) parent = parent.parent;
      const slug = model.motion.get(parent).part.slug;
      if (falls.has(slug)) lines.push({ mesh, slug });
    });
    assert.ok(lines.length);
    for (const rack of racks) {
      const intoRack = rack.frame.matrixWorld.clone().invert();
      const transform = new Matrix4();
      const front = new Box3();
      for (const item of instances.filter(item => item.carrier === rack)) {
        // A landmark has both a plate on the rack and a separate machine.
        const plate = item.joints.get("peg") ?? item.frame;
        plate.traverseVisible(mesh => {
          if (!mesh.isMesh) return;
          mesh.geometry.computeBoundingBox();
          transform.multiplyMatrices(intoRack, mesh.matrixWorld);
          front.union(mesh.geometry.boundingBox.clone().applyMatrix4(transform));
        });
      }
      assert.ok(!front.isEmpty(), rack.part.slug);
      // Face both rails along rack-local +Z. Cover the full plate and tag
      // surfaces, including the space between them and a front-on viewer.
      for (const { mesh, slug } of lines) {
        mesh.geometry.computeBoundingBox();
        transform.multiplyMatrices(intoRack, mesh.matrixWorld);
        const bound = new OBB().fromBox3(mesh.geometry.boundingBox).applyMatrix4(transform);
        mesh.geometry.boundingBox.getCenter(bound.center).applyMatrix4(transform);
        front.max.z = Math.max(front.max.z, bound.center.z + bound.halfSize.length());
        if (bound.intersectsBox3(front)) clashes.add(slug + " in front of " + rack.part.slug + " at apart " + apart);
      }
    }
  }
  assert.deepEqual([...clashes], []);
});
