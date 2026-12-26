import assert from "node:assert/strict";
import test from "node:test";
import { Line3, Vector3 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

test("no two lantern lines meet between the upper yard and their hems", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  model.pose(rest);
  const { frame } = model.instances.get("lantern-lines")[0];
  // They come out from under the light side by side, so begin at the upper yard.
  const yard = model.instances.get("mast")[0].joints.get("upper-yard").getWorldPosition(new Vector3()).y;
  const lengths = frame.children.filter(node => node.userData.line).map(node => {
    const half = node.geometry.parameters.depth / 2;
    const [low, high] = [-half, half].map(z => node.localToWorld(new Vector3(0, 0, z))).sort((a, b) => a.y - b.y);
    if (high.y > yard) high.lerp(low, (high.y - yard) / (high.y - low.y));
    return { line: node.userData.line, low, high, run: new Line3(low, high) };
  }).filter(({ low }) => low.y < yard - 0.01);
  assert.equal(new Set(lengths.map(({ line }) => line)).size, 13);
  let nearest = Infinity;
  for (const [i, a] of lengths.entries()) for (const b of lengths.slice(i + 1)) {
    if (a.line === b.line) continue;
    // The corners of two square ropes 85 mm wide touch at 0.12 m.
    const gap = Math.sqrt(a.run.distanceSqToLine3(b.run));
    nearest = Math.min(nearest, gap);
    assert.ok(gap > 0.14, `${a.line} and ${b.line} are ${gap.toFixed(3)} m apart`);
  }
  t.diagnostic("the nearest two are " + nearest.toFixed(3) + " m apart");
});
