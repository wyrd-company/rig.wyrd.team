import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group, Vector3 } from "three";
import { figure } from "../../figures.js";

for (const [kind, height] of [["operator", 1.695], ["agent", 1.695], ["reviewer", 1.7125], ["holder", 1.75]])
  test(`the ${kind} stands on its origin inside the space a landing keeps for it`, () => {
    const g = figure(new Group(), kind);
    g.updateMatrixWorld(true);
    const { min, max } = new Box3().setFromObject(g, true);
    assert.ok(Math.abs(min.y) < 1e-6 && Math.abs(max.y - height) < 1e-6, `from ${min.y} to ${max.y}`);
    g.traverse(mesh => {
      if (!mesh.isMesh) return;
      const { position } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const { x, z } = mesh.localToWorld(new Vector3().fromBufferAttribute(position, i));
        assert.ok(Math.hypot(x, z) < 0.4 + 1e-6, `it reaches ${Math.hypot(x, z)}`);
      }
    });
  });
