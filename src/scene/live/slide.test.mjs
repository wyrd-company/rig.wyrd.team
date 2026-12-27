// A part that its plate would cut off: the picture slides to keep it in sight,
// and eases there. The bodies and the views are the real ones.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { fit, wholeBox } from "../../rig/frame-fit.ts";
import { site } from "../../rig/routes.ts";
import { MARGIN, slideFor } from "../../rig/slide.ts";
import { assemble } from "../assembly.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { createLiveStage } from "./live-stage.js";

const ink = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 1 }) : () => {}, set: () => true });
before(() => { globalThis.document = { createElement: () => ({ getContext: () => ink }) }; });
after(() => { delete globalThis.document; });

const scene = await sceneDefinitions(), parts = readSceneParts();
const at = address => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"));
// In this window the planning rack has two tools past the plate's edges.
const whole = wholeBox({ width: 1024, height: 768 }), beside = { ...whole, clear: { ...whole.clear, right: 430 } };

function live(t) {
  let now = 0, box;
  t.mock.method(performance, "now", () => now);
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, style: {} });
  const stage = createLiveStage(canvas, parts, {
    scene, inPage: true, viewOf: place => place.at === "manifest" ? "manifest" : "rack",
    kept: place => place.at === "part" ? { part: place.part, round: [] } : null,
    createScene(_, list, defs) {
      const model = assemble(list, defs);
      return {
        resize(value) { box = value; }, frame(value) { box = value; }, drawPose(pose) { model.pose({ apart: 0, stride: 0, ...pose }); return {}; },
        async sampleIndex() {}, where: () => null, partAt: () => null, fixAll: () => ({}), dispose() {},
      };
    },
  });
  let state = { place: at("/levels/workbench/"), yaw: 0, walking: false, reducedMotion: false };
  return {
    stage, get box() { return box; },
    show(change = {}) {
      now += 1000 / 60;
      return stage.show(state = { ...state, ...change }, 1 / 60);
    },
  };
}
/** Where the rack's picture stands for a box, from its left edge. */
const stands = box => fit({ width: 1920, height: 1200, focal: scene.views.get("rack").desk.focal }, box).x;

test("a picture moves by no more than its marker needs, and never past its own edge", () => {
  const placed = { x: -200, y: -100, w: 1280, h: 900, left: 0, right: 850, top: 0, bottom: 700 };
  const by = (x, y = 300, round) => Object.values(slideFor({ x, y }, placed, round));
  assert.deepEqual(by(400), [0, 0]);
  assert.deepEqual(by(840), [850 - MARGIN - 840, 0]);
  assert.deepEqual(by(-50), [MARGIN + 50, 0]);
  // It has 200 pixels to its left edge, and 230 to its right.
  assert.deepEqual(by(-300), [200, 0]);
  assert.deepEqual(by(1200), [-230, 0]);
  assert.deepEqual(by(400, 690), [0, 700 - MARGIN - 690]);
  assert.deepEqual(by(400, -90), [0, 100]);
});

test("it is clear of what stands at the left of the picture too, where the picture's edge lets it", () => {
  const placed = { x: -200, y: 0, w: 1280, h: 800, left: 0, right: 850, top: 0, bottom: 800 };
  const altimeter = { left: 40, top: 90, right: 180, bottom: 245 };
  const by = (x, y) => slideFor({ x, y }, placed, [altimeter]).x;
  assert.equal(by(100, 150), 192 - 100);
  assert.equal(by(100, 300), 0);
  assert.equal(by(-60, 150), 200, "its own edge comes first");
});

test("a part of the view that is there: the picture eases over beside the plate, and is there after 0.4 seconds", t => {
  const rig = live(t), { stage, show } = rig, chosen = { place: at("/parts/pipx/") };
  stage.resize(whole);
  for (let i = 0; i < 90; i++) show();
  const from = stands(rig.box), xs = [];
  assert.equal(from, stands(whole));
  // The page opens the plate in the same moment as the place changes.
  stage.take({ ...chosen, yaw: 0, walking: false, reducedMotion: false });
  stage.resize(beside);
  assert.equal(stands(rig.box), from, "the last picture stays where it is");
  for (let arrived = false; !arrived && xs.length < 60; xs.push(stands(rig.box))) ({ arrived } = show(chosen));
  assert.ok(xs.length / 60 > 0.35 && xs.length / 60 < 0.45, `${xs.length} pictures`);
  const step = Math.max(...xs.map((x, i) => Math.abs(x - (xs[i - 1] ?? from))));
  assert.ok(step < Math.abs(xs.at(-1) - from) / 8, "no jump");
  assert.ok(stands(rig.box) < stands(beside) - 20, "it goes further than the plate alone would have it");
  // Back at the stop the slide is gone.
  const back = { place: at("/levels/workbench/") };
  stage.take({ ...back, yaw: 0, walking: false, reducedMotion: false });
  stage.resize(whole);
  for (let i = 0; i < 40; i++) show(back);
  assert.equal(stands(rig.box), from);
});

test("under reduced motion it is there at once", t => {
  const rig = live(t), { stage, show } = rig;
  stage.resize(whole);
  for (let i = 0; i < 90; i++) show({ reducedMotion: true });
  show({ place: at("/parts/pipx/") });
  stage.resize(beside);
  const { arrived } = show();
  const there = stands(rig.box);
  assert.ok(arrived);
  for (let i = 0; i < 40; i++) show();
  assert.equal(stands(rig.box), there);
});

test("from the manifest, whose levels are apart, one picture under reduced motion has it where it is to be", t => {
  const rig = live(t), { stage, show } = rig, chosen = { place: at("/parts/pipx/"), yaw: 0, walking: false, reducedMotion: true };
  stage.resize(beside);
  show(chosen);
  const there = stands(rig.box);
  assert.notEqual(there, stands(beside));
  show({ place: at("/manifest/") });
  show({ ...chosen, place: at("/parts/pipx/") });
  assert.equal(stands(rig.box), there);
});

test("another window has its picture in place at once, also just after the page has opened", t => {
  const rig = live(t), { stage, show } = rig, part = () => ({ place: at("/parts/key-operator/") });
  stage.resize(beside);
  show(part());
  // The Rig goes from the page's own picture to the place itself, which is the same
  // view, and needs no more than a picture or two for that.
  show(part());
  const smaller = wholeBox({ width: 819, height: 560 }), box = { ...smaller, clear: { ...smaller.clear, right: 409.5 } };
  stage.resize(box);
  const at0 = stands(rig.box);
  const { arrived } = show();
  assert.ok(arrived);
  for (let i = 0; i < 40; i++) show();
  assert.equal(at0, stands(rig.box));
});
