import assert from "node:assert/strict";
import test from "node:test";
import { Box3, PerspectiveCamera, Vector3 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { wholeBox } from "../../../rig/frame-fit.ts";
import { assemble } from "../../assembly.js";
import { placeCamera } from "../../camera.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

test("both bench stops see five rack fronts with a clear aisle between rows", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions();
  const model = assemble(readSceneParts(), defs);
  const racks = [...model.instances.values()].flat().filter(i => i.part.kind === "rack");
  assert.equal(racks.length, 5);
  const shelves = racks.map(({ frame, joints }) => {
    const box = new Box3();
    for (const node of frame.children) if (node.isMesh || node === joints.get("shelf")) box.expandByObject(node);
    return box;
  });
  for (const [i, a] of shelves.entries()) {
    for (const b of shelves.slice(i + 1)) {
      if (a.max.x < b.min.x || b.max.x < a.min.x) continue;
      const depth = Math.max(a.max.z - a.min.z, b.max.z - b.min.z);
      assert.ok(Math.max(a.min.z - b.max.z, b.min.z - a.max.z) >= depth);
    }
  }
  for (const [set, width, height] of [["desk", 1920, 1200], ["phone", 780, 1688]]) {
    const camera = new PerspectiveCamera();
    placeCamera(camera, defs.views, { camera: "bench", yaw: 0, set }, wholeBox({ width, height }));
    if (set === "desk") assert.ok(-camera.getWorldDirection(new Vector3()).y <= Math.sin(25 * Math.PI / 180));
    for (const { frame, part } of racks)
      assert.ok(frame.worldToLocal(camera.position.clone()).z > 0, set + " " + part.slug);
  }
});
