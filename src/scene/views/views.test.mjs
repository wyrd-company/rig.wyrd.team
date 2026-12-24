import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { legDefs } from "../../proof/leg.js";
import { fit, fixFrom, wholeBox } from "../../rig/frame-fit.ts";
import { CONTAINER_STEPS, MANIFEST, STOPS, containerShot, wireShot } from "../../rig/shots.ts";
import { placeCamera } from "../camera.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { CLOSE_VIEWS } from "./close-views.ts";
import { bay, HALF, hookAt, STRIP, TURN } from "../levels/cabins/measures.js";

const { views } = await sceneDefinitions();
const parts = Object.entries(readSceneParts());

for (const [set, width, height, expected] of [["desk", 1920, 1200, 47], ["phone", 780, 1688, 37]]) {
  const box = wholeBox({ width, height });
  function draw(path) {
    const camera = new PerspectiveCamera();
    const focal = placeCamera(camera, views, { set, camera: path, yaw: 0 }, box);
    return { camera, focal };
  }

  test(set + " lists every required view and places each camera target at its declared focal point", () => {
    const close = CLOSE_VIEWS[set];
    const subjects = parts.filter(([slug, part]) =>
      slug === "new-cabin" || part.kind === "landmark" || (set === "desk" && ["leg", "rack"].includes(part.kind))
    );
    assert.deepEqual(new Set(Object.keys(close)), new Set(subjects.map(([slug]) => slug)));
    assert.equal(close["new-cabin"], containerShot(CONTAINER_STEPS));
    const keys = new Set([
      ...STOPS,
      ...Array.from({ length: CONTAINER_STEPS }, (_, i) => containerShot(i + 1)),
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

  test(set + " leaves room around the mast and Beholder", () => {
    // Standing-world survey from the rigging, workbench and horizon bodies.
    // Check the mast tip as well as the repository fitting just beneath it.
    const anchors = [
      ["mast", "masthead", [2.2, 65.5, 0]],
      ["mast", "skills-repository", [2.2, 65.18, 0]],
      ["mast", "pennant-core", [0.21, 64.48, 0.1]],
      ["mast", "plumb-line", [4.094, 35.38, 2.420]],
      ["bench", "beholder", [10.6, 41.8, -7.2]],
    ];
    for (const [key, slug, position] of anchors) {
      const p = new Vector3(...position).project(draw(key).camera);
      assert.ok(p.z > -1 && p.z < 1, key + " depth: " + slug);
      assert.ok(Math.abs(p.x) <= 0.9 && Math.abs(p.y) <= 0.9, key + " margin: " + slug);
    }
  });

  test(set + " shows the exchange fittings and gives the far Models light an edge marker when needed", () => {
    const camera = draw(wireShot("model-exchanges")).camera;
    const light = new Vector3(360, 135, 70).project(camera);
    assert.ok(light.z > -1 && light.z < 1, "Models light clipping depths");
    const view = fit({ width, height, focal: [0.5, 0.5] }, box);
    const fix = fixFrom([(light.x + 1) / 2, (1 - light.y) / 2, 1], view);
    if (fix.seen === "off") {
      const [x, y] = fix.edge;
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
      assert.ok(x >= -1e-8 && x <= width + 1e-8 && y >= -1e-8 && y <= height + 1e-8);
      assert.ok(Math.min(Math.abs(x), Math.abs(width - x), Math.abs(y), Math.abs(height - y)) < 1e-8);
    }
    // Standing survey of the ear tip and the four physical fittings.
    const anchors = {
      cheek: [19.466531, 28.441658, -1.646], mouth: [24.312612, 26.505600, -0.789],
      trunk: [17.27, 20.02, -2.53], tank: [15.481158, 28.845020, -8.795759],
      ear: [18.544359, 33.101542, -1.482060],
    };
    const projected = {};
    for (const [key, position] of Object.entries(anchors)) {
      const p = new Vector3(...position).project(camera);
      assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1, key);
      projected[key] = p;
    }
    const stockHeight = set === "desk" ? 800 : 844;
    const headHeight = (projected.ear.y - projected.mouth.y) * stockHeight / 2;
    assert.ok(headHeight >= 150, `head is ${headHeight.toFixed(1)} px tall`);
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

test("each of the container's cameras holds what its step tells", () => {
  const world = ([x, y, z]) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), TURN).add(new Vector3(...hookAt));
  const whole = [-1, 1].flatMap(x => [0, 3.5].map(y => [x * HALF, y, 1.8]));
  const racks = (from, to) => [from, to].flatMap(i => [[bay(i) - 0.8, 0.4, 1.4], [bay(i) + 0.8, 2.7, 1.4]]);
  const strip = [[STRIP.x - 0.7, 0.3, 2], [STRIP.x + 0.7, 2.9, 2]];
  const told = {
    desk: step => step === 10 ? strip : whole,
    phone: step => step === 10 ? strip : step >= 4 && step <= 6 ? racks(0, 2) : step >= 7 && step <= 9 ? racks(3, 5) : step === 11 ? [...strip, ...racks(0, 1)] : whole,
  };
  for (const [set, [width, height]] of Object.entries({ desk: [1920, 1200], phone: [780, 1688] }))
    for (let step = 1; step <= CONTAINER_STEPS; step++) {
      const camera = new PerspectiveCamera();
      placeCamera(camera, views, { set, camera: containerShot(step), yaw: 0 }, wholeBox({ width, height }));
      for (const point of told[set](step)) {
        const p = world(point).project(camera);
        assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, `${set} step ${step} leaves out ${point}`);
      }
    }
});
