import assert from "node:assert/strict";
import test from "node:test";
import { apart } from "../../../../tests/scene/solid-geometry.js";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

// Two pieces hold each other where they are within 2 cm, or one is in the other.
// What is laid on as paint, such as a pane or a bolt, is 1 cm off its surface.
const HELD = 0.02;

test("no piece of a pod, a foot or the vault stands off the rest of it", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  model.pose(rest);
  const items = obstacles(model), loose = [];
  for (const owner of [...model.instances.values()].flat()) {
    const { part } = owner;
    if (part.level !== "01" || !(part.kind === "pod" || ["feet", "openbao-vault", "owner-marks"].includes(part.slug))) continue;
    // The light that fills the gate's opening is not a thing that is held. Any other
    // pane of light lies on what it lights.
    const light = ({ node }) => part.slug === "caddy-gate" && node.material.isMeshBasicMaterial && node.geometry.type === "PlaneGeometry";
    const left = new Set(items.filter(item => item.owner === owner && !light(item))), groups = [];
    while (left.size) {
      const group = [left.values().next().value];
      left.delete(group[0]);
      for (const piece of group) for (const other of [...left]) {
        if (!apart([piece], [other], HELD)) continue;
        left.delete(other);
        group.push(other);
      }
      groups.push(group);
    }
    groups.sort((a, b) => b.length - a.length);
    for (const group of groups.slice(1)) {
      const { box: { min, max } } = group[0];
      loose.push(`${part.slug} on ${owner.carrier?.part.slug}: ${group.length} of its pieces, one at ${[min, max].map(p => p.toArray().map(x => x.toFixed(2))).join(" to ")}, ${group[0].node.geometry.type} ${group[0].node.material.color.getHexString()}`);
    }
  }
  assert.deepEqual(loose, []);
});
