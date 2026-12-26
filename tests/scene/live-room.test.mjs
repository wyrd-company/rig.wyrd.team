// A plate that opens beside the live Rig takes 430 pixels from its clear area at
// the moment the picture sets off. The picture moves over along the flight, and
// a change of the window is taken at once.
import assert from "node:assert/strict";
import test from "node:test";
import { site } from "../../src/rig/routes.ts";
import { CLOSE_VIEWS, STOPS } from "../../src/rig/shots.ts";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { createLiveStage } from "../../src/scene/live/live-stage.js";
import { readSceneParts } from "../../src/scene/parts.node.js";

const scene = await sceneDefinitions(), parts = readSceneParts();
const viewOf = (place, set) => (place.at === "climb" ? STOPS[place.station] : CLOSE_VIEWS[set][place.part]);
const at = address => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"));
const box = (right, width = 1280) => ({ width, height: 800, clear: { top: 0, right, bottom: 0, left: 0 } });
const PLATE = 430, cabins = "/levels/cabins/", xolotl = "/parts/xolotl/";

/** A live stage at the cabins over a scene that draws nothing. `drawn` has the
 * right edge that each picture was drawn with, and what it is of. */
function live(reducedMotion = false) {
  const drawn = [];
  let right, posed = false;
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1280, clientHeight: 800, style: {} });
  const stage = createLiveStage(canvas, parts, { scene, viewOf, inPage: true, createScene: () => ({
    frame({ clear }) { right = clear.right; },
    resize({ clear }, cap, redraw) { right = clear.right; if (redraw && posed) drawn.push({ right, again: true }); },
    drawPose({ camera }) { posed = true; drawn.push({ right, camera }); return {}; },
    async sampleIndex() {}, where: () => null, partAt: () => null, dispose() {},
  }) });
  let state = { place: at(cabins), yaw: 0, walking: false, reducedMotion };
  const show = () => stage.show(state, 1 / 60);
  stage.resize(box(0));
  show();
  drawn.length = 0;
  return {
    stage, drawn, show,
    /** As the page does it: the state, and then the room the plate leaves. */
    go(address, right) {
      state = { ...state, place: at(address) };
      stage.take(state);
      stage.resize(box(right));
    },
    land() { for (let i = 0; i < 600; i++) if (show().arrived) return; assert.fail("never arrived"); },
  };
}
const rights = drawn => drawn.map(({ right }) => right);
/** That a run of figures only ever goes one way. */
const oneWay = (figures, sign) => figures.slice(1).every((x, i) => sign * (x - figures[i]) >= 0);

test("the picture moves over for a plate along the flight that opens it, and back along the one that closes it", () => {
  const { drawn, show, go, land } = live();
  go(xolotl, PLATE);
  assert.deepEqual(drawn, [], "nothing is drawn of the old place in the new room");
  show();
  assert.ok(drawn[0].right < 5, `the first picture is where the last was, and not at ${drawn[0].right}`);
  land();
  assert.equal(drawn.at(-1).right, PLATE);
  assert.ok(oneWay(rights(drawn), 1));
  const most = Math.max(...rights(drawn).slice(1).map((x, i) => x - drawn[i].right));
  assert.ok(most < 25, `it moves ${most} pixels from one picture to the next at most`);
  drawn.length = 0;
  go(cabins, 0);
  land();
  assert.ok(drawn[0].right > PLATE - 5);
  assert.equal(drawn.at(-1).right, 0);
  assert.ok(oneWay(rights(drawn), -1));
});

test("a flight that is redirected moves on from the room it had come to", () => {
  const { drawn, show, go, land } = live();
  go(xolotl, PLATE);
  for (let i = 0; i < 40; i++) show();
  const { right } = drawn.at(-1);
  assert.ok(right > 50 && right < PLATE - 50, `it is part of the way, at ${right}`);
  go(cabins, 0);
  show();
  assert.ok(Math.abs(drawn.at(-1).right - right) < 5);
  land();
  assert.equal(drawn.at(-1).right, 0);
});

test("a window that changes is fitted at once, at rest and on the way", () => {
  const { stage, drawn, show, go, land } = live();
  stage.resize(box(PLATE));
  assert.deepEqual(drawn, [{ right: PLATE, again: true }]);
  stage.resize(box(0));
  go(xolotl, PLATE);
  for (let i = 0; i < 30; i++) show();
  const { right } = drawn.at(-1);
  stage.resize(box(PLATE, 1100));
  assert.equal(drawn.at(-1).right, right, "the canvas is another size, and the picture as far along as it was");
  assert.ok(drawn.at(-1).again);
  land();
  assert.equal(drawn.at(-1).right, PLATE);
});

test("with reduced motion the next place is drawn in its own room, and the last is not moved first", () => {
  const { drawn, show, go } = live(true);
  go(xolotl, PLATE);
  assert.deepEqual(drawn, []);
  assert.equal(show().arrived, true);
  assert.deepEqual(rights(drawn), [PLATE]);
});
