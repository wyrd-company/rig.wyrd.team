import assert from "node:assert/strict";

export default async function verify({ page, parts }) {
  const result = await page.evaluate(async parts => {
    const { assemble } = await import("/src/scene/assembly.js");
    const { scene } = await import("/src/scene/index.js");
    // Move Codex to Toolchains, preserving its inventory order. Compare its
    // seat with that of an unsurveyed Feature in exactly the same slot.
    const moved = { ...parts, "codex-cli": { ...parts["codex-cli"], on: "group-toolchains" } };
    const ordinary = Object.fromEntries(Object.entries(moved).map(([slug, part]) =>
      [slug === "codex-cli" ? "fixture-feature" : slug, part]));
    function placement(list, slug) {
      const instance = assemble(list, scene).instances.get(slug)[0];
      return {
        carrier: instance.carrier.part.slug,
        onMount: instance.frame.parent === instance.carrier.joints.get(instance.carrier.body.fittings.mount),
        position: instance.frame.position.toArray(),
      };
    }
    return { moved: placement(moved, "codex-cli"), ordinary: placement(ordinary, "fixture-feature") };
  }, parts);
  assert.equal(result.moved.carrier, "group-toolchains");
  assert.ok(result.moved.onMount, "Moved feature must use the new group's mount");
  assert.deepEqual(result.moved.position, result.ordinary.position, "Moved feature must take its new row seat");
}
