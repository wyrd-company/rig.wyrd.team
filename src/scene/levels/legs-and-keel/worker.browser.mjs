import assert from "node:assert/strict";

export default async function verify({ page, parts, open, capture, draw, expectPick }) {
  const close = {
    camera: "leg02",
    set: "desk",
    focus: { parts: ["leg-02-worker"] },
  };
  const selection = await page.evaluate(async parts => {
    const { scene } = await import("/src/scene/index.js");
    const { assemble } = await import("/src/scene/assembly.js");
    const { makeBatches } = await import("/src/scene/batches.js");
    const batches = makeBatches(assemble(parts, scene));
    const focused = slug => batches.focusCopies([slug]);
    const onWorker = new Set(focused("leg-02-worker"));
    return ["feet", "arcane-agent", "wyrwood-agent"].map(slug => {
      const copies = focused(slug).filter(id => batches.index.names[id] === slug);
      return [slug, copies.length, copies.filter(id => onWorker.has(id)).length];
    });
  }, parts);
  assert.deepEqual(selection, [["feet", 5, 1], ["arcane-agent", 2, 1], ["wyrwood-agent", 5, 1]]);
  const baseline = await capture("leg02", close, 1920, 1200);
  assert.equal(baseline.fixes["fixture-pod"], undefined);
  await open("?pod");
  const added = await capture("added-pod", close, 960, 600);
  expectPick(added, "fixture-pod");
  assert.notDeepEqual(added.fixes["fixture-pod"], added.fixes.nats);
  const flight = await draw(
    {
      ...close,
      camera: { from: "leg02", to: "legs", t: 0.5 },
      stride: 0.4,
      apart: 1,
    },
    960,
    600,
  );
  assert.notDeepEqual(flight.fixes["fixture-pod"], added.fixes["fixture-pod"]);
  const repeated = await draw(close, 960, 600);
  assert.deepEqual(repeated.fixes, added.fixes);
}
