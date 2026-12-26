import assert from "node:assert/strict";
import test from "node:test";
import { Matrix3, Vector3 } from "three";
import { margin, meshHits, obstacles } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

test("the fixed lantern falls clear Wyrwood throughout level separation", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const [lines] = model.instances.get("lantern-lines");
  const [tree] = model.instances.get("wyrwood");
  const paint = obstacles(model);
  const wood = paint.filter(item => item.owner === tree);
  // The sweep already checks the fitted drops and returns. The fixed lengths,
  // from the masthead over the yard and past the lanterns to the hem, rise as
  // one: two to a line, one more for the six that the upper yard holds out,
  // and two more for each of the thirteen lanterns.
  const falls = paint.filter(item => item.node.parent === lines.frame && !item.isSpan && item.node.name !== "saddle");
  assert.equal(falls.length, 58);
  assert.ok(wood.length);

  // Both levels translate linearly. Keep the tree at rest and expand the
  // margin by the furthest relative travel to the nearest sampled pose.
  const offset = () => lines.frame.getWorldPosition(new Vector3()).sub(tree.frame.getWorldPosition(new Vector3()));
  const start = offset();
  model.pose({ ...rest, apart: 1 });
  const travel = offset().sub(start);
  assert.ok(travel.y > 0, "rigging rises past the cabins");
  const steps = 64;
  const gap = margin + travel.length() / (2 * steps);
  for (const { mesh, node } of falls) {
    const { min, max } = mesh.geometry.boundingBox;
    // A line's top end is cut level, so read the rope's section from its box.
    const linear = new Matrix3().setFromMatrix4(mesh.matrixWorld);
    const section = [[min.x, min.y], [max.x, min.y], [max.x, max.y], [min.x, max.y]].map(([x, y]) => new Vector3(x, y, 0).applyMatrix3(linear));
    for (let i = 0; i <= steps; i++) {
      const end = z => ({ position: new Vector3(0, 0, z).applyMatrix4(mesh.matrixWorld).addScaledVector(travel, i / steps) });
      const hits = meshHits(wood, end(min.z), end(max.z), mesh, [null, null], section, gap);
      assert.equal(hits.length, 0, "fall at " + node.position.toArray() + " near Wyrwood at apart " + i / steps);
    }
  }
});
