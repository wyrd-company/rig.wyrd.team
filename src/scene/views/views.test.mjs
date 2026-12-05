import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { legDefs } from "../../proof/leg.js";
import { wholeBox } from "../../rig/frame-fit.ts";
import { CABIN_STEPS, MANIFEST, STOPS, cabinShot, wireShot } from "../../rig/shots.ts";
import { placeCamera } from "../camera.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { CLOSE_VIEWS } from "./close-views.ts";

const { views } = await sceneDefinitions();
const parts = Object.entries(readSceneParts());

for (const [set, width, height, expected] of [["desk", 1920, 1200, 40], ["phone", 780, 1688, 30]]) {
  const box = wholeBox({ width, height });
  function draw(path) {
    const camera = new PerspectiveCamera();
    const focal = placeCamera(camera, views, { set, camera: path, yaw: 0 }, box);
    return { camera, focal };
  }

  test(set + " frames every subject in the inventory at its focal point", () => {
    const close = CLOSE_VIEWS[set];
    const subjects = parts.filter(([slug, part]) =>
      slug === "new-cabin" || part.kind === "landmark" || (set === "desk" && ["leg", "rack"].includes(part.kind))
    );
    assert.deepEqual(new Set(Object.keys(close)), new Set(subjects.map(([slug]) => slug)));
    assert.equal(close["new-cabin"], cabinShot(CABIN_STEPS));
    const keys = new Set([
      ...STOPS,
      ...Array.from({ length: CABIN_STEPS }, (_, i) => cabinShot(i + 1)),
      ...Object.values(close),
      ...["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"].map(wireShot),
      MANIFEST,
    ]);
    assert.equal(keys.size, expected);
    for (const key of keys) {
      const { camera, focal } = draw(key);
      const { target } = views.get(key)[set];
      const point = new Vector3(...target).project(camera);
      assert.ok(point.z > -1 && point.z < 1, key);
      assert.ok(focal.every(n => n > 0 && n < 1), key);
      assert.ok(Math.abs((1 + point.x) / 2 - focal[0]) < 1e-9, key);
      assert.ok(Math.abs((1 - point.y) / 2 - focal[1]) < 1e-9, key);
    }
  });

  test(set + " holds all five feet at arrival and the legs stop", () => {
    for (const key of ["ground", "legs"]) {
      const { camera } = draw(key);
      for (const leg of legDefs) {
        const angle = leg.th * Math.PI / 180;
        const x = Math.cos(angle) * leg.fr, z = Math.sin(angle) * leg.fr;
        // Allow 3.5 m around each planted centre for the foot and toes.
        for (const dx of [-3.5, 3.5]) for (const dz of [-3.5, 3.5]) {
          const p = new Vector3(x + dx, 0, z + dz).project(camera);
          assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, key + " " + leg.id);
        }
      }
    }
  });

  test(set + " can address every flight through to the next held view", () => {
    for (let i = 1; i < STOPS.length; i++) {
      const from = STOPS[i - 1], to = STOPS[i];
      for (const [t, key] of [[0, from], [1, to]]) {
        const held = draw(key), flight = draw({ from, to, t });
        assert.ok(held.camera.position.distanceTo(flight.camera.position) < 1e-9, key);
        assert.ok(held.camera.quaternion.angleTo(flight.camera.quaternion) < 1e-6, key);
        assert.ok(Math.abs(held.camera.fov - flight.camera.fov) < 1e-9, key);
        assert.ok(held.focal.every((v, j) => Math.abs(v - flight.focal[j]) < 1e-9), key);
      }
      const middle = draw({ from, to, t: 0.5 });
      for (const key of [from, to])
        assert.ok(middle.camera.position.distanceTo(draw(key).camera.position) > 0, key);
    }
  });
}
