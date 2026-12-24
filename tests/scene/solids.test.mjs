import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, CylinderGeometry, Group, Mesh, Vector3 } from "three";
import { assemble } from "../../src/scene/assembly.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import landings from "../../src/scene/levels/rigging/landing.solids.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { byEye, designWaiting, solidInventory } from "./solid-inventory.js";
import { checkSolids, solidLevels } from "./solid-cases.js";

test("the assembled Rig holds its declared separations, spaces and joints", async t => {
  const start = performance.now();
  // Only the texture pixels need a canvas. Build all the painted meshes.
  const ink = { measureText: () => ({ width: 0 }) };
  for (const name of ["fillRect", "strokeRect", "fillText", "arc", "beginPath", "lineTo", "moveTo", "stroke", "fill", "save", "restore", "translate", "scale"])
    ink[name] = () => {};
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const inventory = solidInventory(model);
  const report = checkSolids(model, await solidLevels(), inventory);
  t.diagnostic(`${inventory.length} case/pose entries in ${Math.round(performance.now() - start)} ms: ${report.passed.length} passed, ${report.waiting.length} waiting, ${report.unbuilt.length} to be built, ${report.failures.length} failed`);
  t.diagnostic("By eye only, outside this check: " + byEye.join(" / "));
  for (const row of designWaiting) t.diagnostic("Design waiting, not counted: " + row);
  for (const message of report.waiting) t.diagnostic("Waiting " + message);
  for (const message of report.unbuilt) t.diagnostic("To be built " + message);
  assert.equal(report.failures.length, 0, report.failures.join("\n"));
  if (process.env.SCENE_SOLIDS_STRICT === "1") {
    const pending = [...report.waiting, ...report.unbuilt, ...designWaiting];
    assert.equal(pending.length, 0, "Unfinished solids: " + pending.join("\n"));
  }
});

function fixture() {
  const world = new Group();
  const owner = { body: {}, part: { slug: "landing" }, frame: world, joints: new Map() };
  const model = {
    world, instances: new Map([["landing", [owner]]]), motion: new Map([[world, owner]]),
    pose({ container }) {
      post.position.y = container.step === 3 ? 0.8 : 2;
      world.updateMatrixWorld();
    },
  };
  const floor = new Mesh(new BoxGeometry());
  const post = new Mesh(new BoxGeometry());
  world.add(floor, post);
  owner.joints.set("floor", floor);
  owner.joints.set("post", post);
  const a = { body: "landing", piece: "floor" }, b = { body: "landing", piece: "post" };
  const rule = { id: "seat", kind: "apart", a, b };
  const level = { default: () => [rule] };
  const inventory = Array.from({ length: 12 }, (_, step) => ({ id: rule.id, kind: rule.kind, step }));
  const run = stops => checkSolids(model, [level], inventory, stops);
  return { run, owner, floor, post, rule, inventory, level };
}

test("two pieces of one body clash only at step three, with a world witness", () => {
  const { run, level } = fixture();
  const report = run();
  assert.equal(report.passed.length, 11);
  assert.equal(report.failures.length, 1);
  assert.match(report.failures[0], /^seat step-3 at \(-?[\d.]+, -?[\d.]+, -?[\d.]+\) less than 0.02 m apart/);
  level.waiting = ["seat step-3"];
  assert.deepEqual(run().waiting, report.failures);
  level.waiting.push("seat step-2");
  assert.throws(() => run(), /stale waiting case: seat step-2/);
});

test("a skipped pose, a missing declaration and an empty selector all fail", () => {
  const { run, rule, level } = fixture();
  assert.throws(() => run([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), /missing case or pose: seat step-2/);
  level.default = ({ step }) => step === 4 ? [] : [rule];
  assert.throws(() => run(), /missing case or pose: seat step-4/);
  rule.a.pick = () => [];
  assert.throws(() => run(), /seat step-1 missing piece landing.floor/);
});

test("a missing space or allowed piece fails even when the case is waiting", () => {
  const { run, rule, inventory, level } = fixture();
  level.waiting = ["seat closed"];
  for (const row of inventory) row.kind = "clear";
  Object.assign(rule, { kind: "clear", body: "landing", allow: [{ body: "landing", piece: "figure" }] });
  assert.throws(() => run(), /seat step-1 missing space/);
  rule.space = () => ({ kind: "cylinder", bottom: new Vector3(), radius: 1, height: 2 });
  assert.throws(() => run(), /missing piece landing.figure/);
});

test("allowing one piece does not excuse another on the same body", () => {
  const { run, rule, inventory } = fixture();
  for (const row of inventory) row.kind = "clear";
  Object.assign(rule, { kind: "clear", body: "landing", allow: [rule.a],
    space: () => ({ kind: "box", bottom: new Vector3(), width: 1, depth: 1, height: 1, yaw: 0 }) });
  const report = run();
  assert.equal(report.passed.length, 11);
  assert.equal(report.failures.length, 1);
  assert.match(report.failures[0], /seat step-3 .*landing in clear space/);
});

test("only the inventory's future joint is excused, and only until built", () => {
  const { run, owner, rule, inventory, post } = fixture();
  for (const row of inventory) row.future = "landing.platform";
  rule.a.piece = "platform";
  assert.equal(run().unbuilt.length, 12);
  owner.joints.delete("post");
  assert.throws(() => run(), /seat step-1 missing piece landing.post/);
  owner.joints.set("post", post);
  rule.a.piece = "typo";
  assert.throws(() => run(), /missing piece landing.typo/);
  rule.a.piece = "platform";
  owner.joints.set("platform", new Group());
  assert.throws(() => run(), /missing piece landing.platform/);
  owner.joints.set("platform", owner.joints.get("floor"));
  assert.equal(run().failures.length, 1);
});

test("approach boxes start at the centres of the last level tread and the next tread", () => {
  const mast = new Group(), floor = new Group();
  floor.add(new Mesh(new CylinderGeometry(2, 2, 0.3)));
  // The first tread is flush. The second centre is below the floor top
  // but its paint extends 1 cm above it, as at Merge.
  for (const [x, y] of [[1, 0.09], [2, 0.10], [3, 0.55]]) {
    const tread = new Mesh(new BoxGeometry(0.12, 0.12, 0.88));
    tread.position.set(x, y, 0);
    mast.add(tread);
  }
  mast.updateMatrixWorld();
  const landing = { frame: floor, body: { fittings: { mount: new Vector3() } } };
  const cases = landings({ step: 0, instance: slug => slug === "mast" ? { frame: mast } : landing });
  for (const [way, x] of [["prove on", 1], ["prove off", 2], ["merge on", 1]]) {
    const { bottom, yaw, depth } = cases.find(rule => rule.id === "L4 " + way).space();
    const start = bottom.clone().addScaledVector(new Vector3(Math.sin(yaw), 0, Math.cos(yaw)), -depth / 2);
    assert.ok(start.distanceTo(new Vector3(x, 0.17, 0)) < 1e-7, way + " starts at " + start.toArray());
  }
});
