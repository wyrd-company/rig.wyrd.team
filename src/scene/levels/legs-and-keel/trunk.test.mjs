import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { assemble } from "../../assembly.js";
import { readSceneParts } from "../../parts.node.js";
import { definitions } from "../../registry.js";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { bears, meets } from "../../../../tests/scene/solid-geometry.js";
import hull from "./hull.scene.js";
import trunk from "./trunk.scene.js";

test("both shoulders and the low point of every bend are braced back to the hull", () => {
  const parts = readSceneParts();
  const model = assemble({ keel: parts.keel, "nats-trunk": parts["nats-trunk"] }, definitions({ hull, trunk }));
  const { frame } = model.instances.get("keel")[0];
  const { joints } = model.instances.get("nats-trunk")[0];
  const paint = obstacles(model);
  const mesh = node => paint.filter(item => item.node === node);
  const shell = mesh(frame.getObjectByName("hull"));

  // The inventory discovers extra saddles from the built joints. Require
  // these seats independently so removing one cannot remove its own test.
  for (let hip = 1; hip <= 5; hip++) {
    for (const end of ["-in", "", "-out"]) {
      const seat = hip + end;
      const saddle = joints.get("saddle-" + seat);
      assert.ok(saddle, "missing saddle " + seat);
      const ledge = frame.getObjectByName("ledge-" + seat);
      const [pad, brace] = ledge.children;
      const foot = paint.filter(item => item.node.parent === saddle);
      assert.equal(bears(foot, mesh(pad)), undefined, "saddle off ledge " + seat);

      // The beam's local Z axis runs from the pad into the hull.
      for (const [sign, support] of [[-1, mesh(pad)], [1, shell]]) {
        const at = brace.localToWorld(new Vector3(0, 0, sign * brace.geometry.parameters.depth / 2));
        const direction = new Vector3(0, 0, sign).transformDirection(brace.matrixWorld);
        const gap = meets(mesh(brace), support, { at, direction });
        assert.equal(gap, undefined, "brace " + seat + " at " + (sign < 0 ? "pad" : "hull") + ": " + gap?.reason);
      }
    }
  }
});
