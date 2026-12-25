// The live stage at the container's steps: how a step that is named, picked or
// come back to is shown. Over a drawing that keeps the poses it is handed.
import assert from "node:assert/strict";
import test from "node:test";
import { site } from "../../rig/routes.ts";
import { containerShot } from "../../rig/shots.ts";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { createLiveStage } from "./live-stage.js";

const scene = await sceneDefinitions(), parts = readSceneParts();
const at = step => site.placeFromAddress(new URL("/parts/new-cabin/" + (step ? "#step-" + step : ""), "https://rig.wyrd.team"));

function live(t) {
  let now = 0;
  t.mock.method(performance, "now", () => now);
  const poses = [], canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, style: {}, setPointerCapture() {} });
  const stage = createLiveStage(canvas, parts, { scene, viewOf: place => containerShot(place.step ?? 12), createScene: () => ({
    resize() {}, frame() {}, drawPose(pose) { poses.push(pose); return {}; }, where: () => null, partAt: () => null, fixAll() {}, dispose() {},
  }) });
  let state = { place: at(null), yaw: 0, walking: false, reducedMotion: false };
  const show = (change = {}) => {
    state = { ...state, ...change };
    now += 1000 / 60;
    return stage.show(state, 1 / 60);
  };
  return { stage, poses, show, name: place => { state = { ...state, place }; } };
}

test("a step that is opened after another has been arrived at once its picture has come", t => {
  const { show } = live(t);
  show();
  // A page that opens at step 11 stood at step 12's picture first.
  let { arrived } = show({ place: at(11) }), pictures = 1;
  for (; !arrived; pictures++) ({ arrived } = show());
  assert.ok(pictures / 60 < 0.7, `${pictures} pictures, and the cross-fade is 0.6 seconds`);
});

test("a step that is picked plays, and the place that names it is no other choice", t => {
  const { stage, poses, show } = live(t);
  show();
  stage.container.pick(5);
  show({ place: at(5) });
  assert.deepEqual([stage.container.mode, stage.container.step], ["playing", 5]);
  while (stage.container.mode === "playing") show();
  assert.equal(poses.at(-1).container.step, 5);
  // The next plays on, and one that is named again, as by Back, is held.
  stage.container.pick(6);
  show({ place: at(6) });
  assert.equal(stage.container.mode, "playing");
  show({ place: at(5) });
  assert.deepEqual([stage.container.mode, stage.container.step, poses.at(-1).container.step], ["held", 5, 5]);
  show({ place: at(6) });
  assert.deepEqual([stage.container.mode, stage.container.step], ["held", 6]);
});
