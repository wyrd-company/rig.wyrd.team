import assert from "node:assert/strict";

export default async function verify({ open, capture, draw, expectPick }) {
  const close = {
    camera: "leg02",
    set: "desk",
    focus: { parts: ["leg-02-worker"] },
  };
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
