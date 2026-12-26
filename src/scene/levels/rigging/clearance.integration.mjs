// Run with the Cabins and Workbench installers present:
// node --test src/scene/levels/rigging/clearance.integration.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { Ray, Vector3 } from "three";
import { assemble, location } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";
import { rest } from "../../motion-paths.js";

function cutsBox(mesh, start, end) {
  const a = mesh.worldToLocal(start.clone());
  const b = mesh.worldToLocal(end.clone());
  const direction = b.clone().sub(a).normalize();
  // Disregard only numerical contact at a terminal, e.g. the roof surface.
  a.addScaledVector(direction, 1e-5);
  b.addScaledVector(direction, -1e-5);
  const box = mesh.geometry.boundingBox;
  if (box.containsPoint(a) || box.containsPoint(b)) return true;
  const hit = new Ray(a, direction).intersectBox(box, new Vector3());
  return hit && hit.distanceToSquared(a) < b.distanceToSquared(a);
}

test("every bank line clears the assembled bench deck and thirteen cabin boxes up to its roof socket", async t => {
  const carriers = ["overlay-deck", "cabin-rack", "cabin", "bench-deck"];
  const parts = Object.fromEntries(Object.entries(readSceneParts()).filter(([slug, p]) =>
    carriers.includes(slug) || p.level === "04"));
  const model = assemble(parts, await sceneDefinitions());
  const bank = model.instances.get("cabin")?.[0];
  const deck = model.instances.get("bench-deck")?.[0];
  assert.ok(bank && deck, "Install both the Cabins and Workbench levels for the clearance test");
  const lines = model.instances.get("lantern-lines")[0];
  const fairleads = new Set(Array.from({ length: 13 }, (_, i) => lines.joints.get("roof-" + (i + 1) + "-arrive").parent));
  const solids = [], lengths = [];
  function visit(node, owner) {
    owner = model.motion.get(node) ?? owner;
    if (node.isMesh) {
      node.geometry.computeBoundingBox();
      if (owner === bank || owner === deck) solids.push({ node, slug: owner.part.slug });
      if (owner === lines && !fairleads.has(node)) lengths.push(node);
    }
    for (const child of node.children) visit(child, owner);
  }
  visit(model.world);
  assert.ok(solids.some(({ slug }) => slug === "bench-deck"));
  // Each cabin by its own name, so that none can drop out of the check.
  for (let n = 1; n <= 13; n++) {
    const cabin = bank.frame.getObjectByName("cabin-" + n);
    assert.ok(cabin && solids.some(({ node }) => { for (let at = node; at; at = at.parent) if (at === cabin) return true; }), "cabin-" + n);
  }
  const names = new Map([...lines.joints].map(([name, node]) => [node, name]));
  const failures = [];
  for (const apart of [0, 0.5, 1]) {
    model.pose({ ...rest, apart });
    for (const segment of lengths.filter(mesh => mesh.visible)) {
      const label = names.get(segment) ?? "upper line";
      const { min, max } = segment.geometry.boundingBox;
      const start = segment.localToWorld(new Vector3(0, 0, min.z));
      const end = segment.localToWorld(new Vector3(0, 0, max.z));
      for (const { node, slug } of solids) {
        if (cutsBox(node, start, end)) failures.push(`apart ${apart}, ${label} cuts ${slug}`);
      }
    }
    for (let i = 1; i <= 13; i++) {
      const name = "roof-" + i;
      const tail = lines.joints.get(name);
      assert.ok(tail?.visible, name);
      assert.ok(tail.localToWorld(new Vector3(0, 0, 0.5)).distanceTo(location(bank, name)) < 1e-8);
    }
  }
  t.diagnostic(`${lengths.filter(mesh => mesh.visible).length} lengths against ${solids.length} deck and cabin mesh boxes at three poses`);
  assert.deepEqual([...new Set(failures)], []);
  assert.equal(Object.keys(lines.body.spans).filter(name => lines.joints.get(name).visible).length, 26);
});
