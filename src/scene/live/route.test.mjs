// Where a wire's steps are along its cables, against the pulse that cables.js
// draws in the assembled scene.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { OrthographicCamera, PerspectiveCamera } from "three";
import { assemble } from "../assembly.js";
import { makeCables } from "../cables.js";
import { placeCamera } from "../camera.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { rest } from "../motion-paths.js";
import { wholeBox } from "../../rig/frame-fit.ts";
import { HOLD, oneByOne } from "../../rig/views/wires/one-by-one.ts";
import { namePlaces, watched } from "./places.js";
import { wirePulse } from "./pulse.js";
import { stepPlaces, stepSpots } from "./route.js";

// Painting the tags and engraving textures needs a canvas, and nothing else does.
const ink = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 1 }) : () => {}, set: () => true });
before(() => { globalThis.document = { createElement: () => ({ getContext: () => ink }) }; });
after(() => { delete globalThis.document; });

test("the pulse stands at each step's fitting, and lights nothing that comes after it", async () => {
  const defs = await sceneDefinitions(), { copies, scene } = watched(defs);
  const model = assemble(readSceneParts(), scene), cables = makeCables(model, scene);
  model.pose({ apart: 0, stride: 0, container: { step: 11 }, yaw: 0 });
  const camera = new PerspectiveCamera();
  let looked = 0;
  for (const [wire, route] of defs.routes) {
    const places = stepPlaces(route, copies, defs.points), spots = stepSpots(route, copies, defs.points);
    assert.equal(places.length, route.steps.length, wire);
    assert.deepEqual([places[0], places.at(-1)], [0, 1], wire);
    for (const [i, pulse] of places.entries()) {
      assert.ok(!i || pulse > places[i - 1], `${wire}/${i + 1} comes after the step before it`);
      cables.draw({ focus: { wire, step: null }, pulse, container: { step: 11 } }, camera, 800);
      const bead = cables.scene.children.find(mesh => mesh.visible && mesh.renderOrder === 2 && mesh.material.depthTest === false && mesh.scale.x === 0.4);
      const inside = route.steps[i].reached === "inside";
      // The pulse has gone out at the end of a wire that ends inside.
      const { marker, projectRoute } = cables.steps.get(`${wire}/${i + 1}`);
      assert.ok(spots[i].world.distanceTo(marker.position) < 1e-9, `${wire}/${i + 1} is where the scene has its pin`);
      // Everything is in front of this one, so that the whole way is given.
      const wide = new OrthographicCamera(-1e3, 1e3, 1e3, -1e3, -1e4, 1e4), way = projectRoute(wide);
      assert.deepEqual(spots[i].way.map(point => { const p = point.clone().project(wide); return [(1 + p.x) / 2, (1 - p.y) / 2]; }), way, `${wire}/${i + 1} goes on as its cable does`);
      if (bead) assert.ok(bead.position.distanceTo(marker.position) < 1e-3, `${wire}/${i + 1} is ${bead.position.distanceTo(marker.position)} m off`);
      else assert.ok(i === places.length - 1, `${wire}/${i + 1} has a pulse`);
      const lit = cables.scene.children.filter(mesh => mesh.visible && mesh.scale.x === 0.13);
      assert.equal(lit.length > 0, inside || (wire === "events" && i > 2), `${wire}/${i + 1} and what is lit inside`);
      looked++;
    }
  }
  assert.equal(looked, 28);
});

test("sixty pictures a second light every step of a wire in order, each for long enough to be seen", async t => {
  const defs = await sceneDefinitions(), { copies, scene } = watched(defs);
  const model = assemble(readSceneParts(), scene), cables = makeCables(model, scene);
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  // Two steps that the pulse comes to in one picture, somewhere.
  let together = 0;
  for (const [width, height] of [[1280, 800], [940, 640], [1024, 700], [1440, 900]]) {
    const clear = { top: 72, right: Math.max(380, width * 0.33), bottom: 60, left: 24 }, camera = new PerspectiveCamera();
    for (const [wire, route] of defs.routes) {
      const pulse = wirePulse({ stops: () => stepPlaces(route, copies, defs.points) }), lit = [], drawn = [];
      const passed = oneByOne(step => lit.push({ step, now }));
      pulse.goes(null);
      let ended = null;
      for (let i = 0; i < 1200 && (ended === null || now < ended + 1000); i++) {
        const pose = { ...rest, apart: 0, stride: 0, container: { step: 11 }, set: "desk", camera: `wire-${wire}`, yaw: 0, focus: { wire, step: null } };
        const measure = pulse.place(pose, 1 / 60, true);
        placeCamera(camera, defs.views, pose, { width, height, clear });
        model.pose(pose);
        cables.draw(pose, camera, height, false, measure);
        if (drawn.at(-1) !== pulse.step) drawn.push(pulse.step);
        if (pulse.step) passed.reach(pulse.step);
        if (!pulse.moving) ended ??= now;
        now += 1000 / 60;
        t.mock.timers.tick(1000 / 60);
      }
      const name = `${wire} at ${width} by ${height}`, all = route.steps.map((_, i) => i + 1);
      together += all.length - drawn.length;
      assert.ok(ended !== null, `${name} comes to its end`);
      assert.deepEqual(lit.map(({ step }) => step), all, name);
      for (const [i, { now: from }] of lit.slice(1).entries()) assert.ok(from - lit[i].now >= HOLD - 1, `${name}: step ${i + 1} is lit for ${from - lit[i].now} ms`);
      assert.ok(lit.at(-1).now - ended < 300, `${name}: the last step is lit ${lit.at(-1).now - ended} ms after the pulse is there`);
    }
  }
  // Skills' last two, at each size at the least.
  assert.ok(together >= 4, `${together} steps come in the picture of the one before`);
});

test("a step that is chosen is lit alone, and what the pulse had passed is not lit after it", t => {
  const lit = [];
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const passed = oneByOne(step => lit.push(step)), wait = ms => { for (; ms > 0; ms -= 10) { now += 10; t.mock.timers.tick(10); } };
  passed.reach(4);
  wait(HOLD);
  passed.at(2);
  wait(10 * HOLD);
  assert.deepEqual(lit, [1, 2]);
  // It runs again.
  passed.at(null);
  passed.reach(1);
  passed.reach(3);
  wait(10 * HOLD);
  assert.deepEqual(lit, [1, 2, 1, 2, 3]);
});

test("in a turn a step goes with its fitting, and the scene is asked for it ten times a second at most", async t => {
  const defs = await sceneDefinitions(), { copies, scene } = watched(defs), parts = readSceneParts();
  assemble(parts, scene).pose({ apart: 0, stride: 0, container: { step: 11 }, yaw: 0 });
  let now = 1000, yaw = 0;
  t.mock.method(performance, "now", () => now);
  const asked = [], spots = stepSpots(defs.routes.get("credentials"), copies, defs.points);
  const places = namePlaces({
    copies, views: defs.views, parts, carrier: () => null, turned: () => yaw !== 0,
    step: name => name.startsWith("credentials/") ? spots[name.split("/")[1] - 1] : null,
    drawing: { where(name) { asked.push(name); return { x: 1, y: 1, seen: "seen", edge: null }; }, partAt: () => null, fixAll() {} },
  });
  const box = wholeBox({ width: 1280, height: 800 }), show = () => {
    now += 1000 / 60;
    places.drew({ set: "desk", camera: "wire-credentials", yaw }, box, box);
    return places.where("credentials/2");
  };
  show();
  assert.equal(asked.length, 1, "at the view's own angle the scene says where it is");
  asked.length = 0;
  const xs = new Set();
  for (let i = 1; i <= 60; i++) {
    yaw = i / 200;
    const { x, seen } = show();
    assert.equal(seen, "seen");
    xs.add(x);
  }
  assert.equal(xs.size, 60, "it moves in every picture");
  assert.ok(asked.length <= 11, `${asked.length} in a second`);
});
