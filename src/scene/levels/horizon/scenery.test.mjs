import assert from "node:assert/strict";
import test from "node:test";
import { Color, Scene } from "three";
import { scenery } from "../../scenery.js";

test("a stone goes to 36% of its paint as it is shown, and comes back to its day", () => {
  const world = new Scene(), plain = scenery(world, { instances: new Map() });
  const { color } = world.children[0].geometry.attributes, day = color.array.slice();
  const shown = night => {
    plain.pose({ ground: "night" }, night);
    return new Set(Array.from({ length: color.count }, (_, i) => "#" + new Color().fromBufferAttribute(color, i).getHexString()));
  };
  assert.deepEqual(shown(0), new Set(["#c28e69", "#986d58", "#785245"]));
  assert.deepEqual(shown(1), new Set(["#463326", "#372720", "#2b1e19"]));
  assert.deepEqual(shown(0.5), new Set(["#846147", "#674a3c", "#52382f"]));
  shown(0);
  assert.deepEqual(color.array, day);
  plain.dispose();
});
