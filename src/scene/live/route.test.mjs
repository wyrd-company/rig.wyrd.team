// Where a wire's steps are along its cables, against the pulse that cables.js
// draws in the assembled scene.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { OrthographicCamera, PerspectiveCamera } from "three";
import { assemble } from "../assembly.js";
import { makeCables } from "../cables.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { rest } from "../motion-paths.js";
import { watched } from "./places.js";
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
