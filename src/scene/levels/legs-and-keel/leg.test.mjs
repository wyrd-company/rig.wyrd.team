import assert from "node:assert/strict";
import test from "node:test";
import { Group, Vector3 } from "three";
import { legDefs } from "../../../proof/leg.js";
import { meets } from "../../../../tests/scene/solid-geometry.js";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { buildHostLeg } from "./leg.js";

// The hip is at another distance from the hull on each leg, and one function
// builds them all.
test("every leg's bracket ends inside the drum of its own hip", t => {
  // Only the texture pixels need a canvas.
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  // From the flange's back to the end inside the drum, as the brief has them.
  const lengths = [3, 3, 2.5, 3.53, 2.52];
  for (const [i, role] of legDefs.entries()) {
    const world = new Group(), s = role.thin ? 0.78 : 1;
    buildHostLeg(role, i, world);
    world.updateMatrixWorld(true);
    const bracket = world.getObjectByName("hip-bracket"), drum = world.getObjectByName("hip-drum");
    const p = new Vector3(), corners = [];
    let back = Infinity, end = -Infinity;
    bracket.traverse(node => {
      if (!node.isMesh) return;
      const at = node.geometry.attributes.position, flange = node.name === "flange";
      for (let k = 0; k < at.count; k++) {
        p.fromBufferAttribute(at, k).applyMatrix4(node.matrixWorld);
        const along = bracket.worldToLocal(p.clone()).z;
        if (flange) back = Math.min(back, along);
        end = Math.max(end, along);
        // In the drum's own frame, whose axis is y.
        corners.push({ along, at: drum.worldToLocal(p.clone()) });
      }
    });
    assert.ok(Math.abs(end - back - lengths[i]) < 0.01, `leg ${role.n}: ${(end - back).toFixed(3)} m long`);
    for (const { along, at } of corners) if (along > end - 1e-6) {
      assert.ok(Math.hypot(at.x, at.z) < 2.1 - 0.1 && Math.abs(at.y) < 1.4 - 0.02, `leg ${role.n}: the end is not inside the drum`);
    }
    const paint = obstacles({ world, motion: new Map([[world, { part: { slug: role.id } }]]) });
    const under = root => paint.filter(({ node }) => { for (let n = node; n; n = n.parent) if (n === root) return true; return false; });
    const hip = drum.getWorldPosition(new Vector3()), way = new Vector3(0, 0, 1).transformDirection(bracket.matrixWorld);
    // Where the bracket's line enters the drum, at the height of its axis.
    const middle = bracket.getWorldPosition(new Vector3()), out = hip.clone().sub(middle).dot(way);
    const gap = meets(under(bracket), under(drum), { at: middle.addScaledVector(way, out - 2.1 * s), direction: way });
    assert.equal(gap, undefined, `leg ${role.n}: ${gap?.reason}`);
  }
});
