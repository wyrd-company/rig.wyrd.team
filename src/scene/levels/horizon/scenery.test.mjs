import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Color, Scene } from "three";
import { readScene, views } from "../../../../tests/scene/finish/scene.js";
import { stepWaypoint } from "../../routes.js";
import { scenery } from "../../scenery.js";

test("a stone goes to 36% of its paint as it is shown, and comes back to its day", () => {
  const world = new Scene(), plain = scenery(world, { instances: new Map() });
  const { color } = world.children[0].geometry.attributes, day = color.array.slice();
  const shown = night => {
    plain.pose({ ground: "night" }, night, null, []);
    return new Set(Array.from({ length: color.count }, (_, i) => "#" + new Color().fromBufferAttribute(color, i).getHexString()));
  };
  assert.deepEqual(shown(0), new Set(["#c28e69", "#986d58", "#785245"]));
  assert.deepEqual(shown(1), new Set(["#463326", "#372720", "#2b1e19"]));
  assert.deepEqual(shown(0.5), new Set(["#846147", "#674a3c", "#52382f"]));
  shown(0);
  assert.deepEqual(color.array, day);
  plain.dispose();
});

test("a halo is drawn only where its lamp is painted", async () => {
  const scene = await readScene(), { model, batches, definitions, parts } = scene, { names } = batches.index;
  const world = new Scene(), plain = scenery(world, model);
  const halos = world.children.filter(child => child.isSprite);
  plain.pose({}, 0, null, names);
  const lamps = halos.map(({ position }) => {
    // The lantern lines run through the lanterns, and the box round the mast's
    // ladder holds one beside it. Neither carries a lamp.
    const near = scene.bodies.filter(({ slug }) => slug !== "lantern-lines" && slug !== "mast")
      .map(body => ({ body, away: new Box3().setFromObject(body.mesh).distanceToPoint(position) }));
    return near.reduce((a, b) => b.away < a.away ? b : a).body;
  });
  assert.equal(new Set(lamps.map(({ slug }) => slug)).size, halos.length);
  const horizon = slugs => slugs.filter(slug => parts[slug].kind === "light").sort();
  assert.deepEqual(horizon(lamps.map(({ slug }) => slug)), horizon(Object.keys(parts)));
  const seen = new Set();
  for (const set of ["desk", "phone"]) for (const { key, pose: { focus }, painted } of views(scene, set)) {
    if (focus?.level) continue;
    // A wire names its parts by slug, and a part's view by slot.
    const route = definitions.routes.get(focus?.wire);
    const slots = route ? route.steps.map((_, i) => stepWaypoint(route, i + 1).at) : focus && batches.focusCopies(focus.parts);
    plain.pose({}, 0, slots, names);
    for (const [i, { visible }] of halos.entries()) {
      const { slug, batch } = lamps[i];
      assert.equal(visible, painted(batch), `${slug} in ${key} on ${set}`);
      if (focus && visible) seen.add(slug);
    }
  }
  for (const slug of ["beholder", "xolotl", "lantern-boat", "horizon-github"]) assert.ok(seen.has(slug), slug);
  plain.dispose();
});
