import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { wholeBox } from "../../../rig/frame-fit.ts";
import { assemble } from "../../assembly.js";
import { makeBatches } from "../../batches.js";
import { placeCamera } from "../../camera.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { shotPose } from "../../shot-pose.js";
import { meshHits, obstacles } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";

// docs/features/joints-and-fittings.yml, "Nothing about the container floats".
test("a root lead never ends in open air where the tree is not painted", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), parts = readSceneParts(), model = assemble(parts, defs), batches = makeBatches(model);
  const [roots] = model.instances.get("wyrwood-roots"), leads = parts => batches.focusCopies(parts).filter(id => batches.index.names[id] === "wyrwood-roots").length;
  assert.equal(leads(["wyrwood"]), 0, "nothing of a lead is painted beside the tree alone");
  assert.equal(leads(["wyrwood", "wyrwood-roots"]), 3, "both stretches are painted where the tree and its roots are");

  for (const [shot, subject] of [["container-step-10"], ["container-step-11"], ["container-step-12"], ["part-crane", "menagerie-crane"]])
    for (const set of ["desk", "phone"]) await t.test(shot + ", " + set, () => {
      const pose = { ...rest, yaw: 0, ...shotPose(shot, shot, set, subject, defs, parts) };
      assert.equal(leads(pose.focus.parts), 1, "only the container's stretch is painted");
      model.pose(pose);
      const camera = new PerspectiveCamera();
      placeCamera(camera, defs.views, pose, wholeBox(set === "desk" ? { width: 1920, height: 1200 } : { width: 780, height: 1688 }));
      camera.updateMatrixWorld();
      const painted = obstacles(model).filter(item => item.owner.part.slug === "new-cabin");
      for (const i of [0, 1]) {
        // The first ring of the container's stretch is where the two meet.
        const lead = roots.joints.get("root-" + i).children.find(node => node.userData.lead), at = lead.geometry.attributes.position;
        for (let k = 0; k <= 10; k++) {
          const point = new Vector3().fromBufferAttribute(at, k).applyMatrix4(lead.matrixWorld);
          const seen = point.clone().project(camera);
          if (Math.abs(seen.x) > 1 || Math.abs(seen.y) > 1) continue;
          const near = camera.position.clone().lerp(point, 0.998);
          const hidden = meshHits(painted, { position: camera.position }, { position: near }, undefined, [null, null], [], 0).length;
          assert.ok(hidden, "lead " + i + " is seen where it changes to line drawing");
        }
      }
    });
});
