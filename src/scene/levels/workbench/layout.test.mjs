import assert from "node:assert/strict";
import test from "node:test";
import { Box3, PerspectiveCamera, Vector3 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { wholeBox } from "../../../rig/frame-fit.ts";
import { assemble, location } from "../../assembly.js";
import { makeBatches } from "../../batches.js";
import { placeCamera } from "../../camera.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

test("both bench stops see five rack fronts with a clear aisle between rows", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions();
  const model = assemble(readSceneParts(), defs);
  const racks = [...model.instances.values()].flat().filter(i => i.part.kind === "rack");
  assert.equal(racks.length, 5);
  const shelves = racks.map(({ frame }) => {
    const box = new Box3();
    for (const mesh of frame.children) if (mesh.isMesh) box.expandByObject(mesh);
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

test("the deck carries the hardware even when its plate moves to a different rack", async t => {
  withoutPixels(t);
  const defs = await sceneDefinitions(), parts = readSceneParts();
  const landmarks = ["boat", "beholder", "deck-horn", "seek-light"];
  const old = assemble(parts, defs);
  for (const name of landmarks) parts[name].on = "rack-evidence-publishing";
  const model = assemble(parts, defs), batches = makeBatches(model);
  for (const name of landmarks) {
    const [before] = old.instances.get(name), [after] = model.instances.get(name);
    assert.ok(location(before).distanceTo(location(after)) < 1e-8, name);
    assert.ok(location(before, "mount").distanceTo(location(after, "mount")) > 1, name);
    assert.deepEqual(batches.carriers(name).map(id => batches.index.names[id]), ["bench-deck"]);
  }
});
