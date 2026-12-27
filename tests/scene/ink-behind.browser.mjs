// A focused body's ink, in the held views, with what is out of focus and without it.
import * as T from "three";
import { wholeBox } from "../../src/rig/frame-fit.ts";
import { makeRenderer, rgb } from "../../src/proof/render.js";
import { assemble } from "../../src/scene/assembly.js";
import { makeBatches } from "../../src/scene/batches.js";
import { placeCamera } from "../../src/scene/camera.js";
import { scene } from "../../src/scene/index.js";
import { shotPose } from "../../src/scene/shot-pose.js";

const LEVELS = { "legs-and-keel": "01", cabins: "02", workbench: "03", rigging: "04", horizon: "horizon" };

/** For each case, `{ key, set, subject, part }`: the ink of what is in focus,
 * drawn by itself and then with everything out of focus round it. Both are read
 * against the same picture without that ink, so the tint of a pale thing in
 * front does not count. `part` keeps to the box round one part. */
export function sampleInkBehind(parts, cases) {
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, stencil: true });
  const model = assemble(parts, scene), batches = makeBatches(model);
  const look = makeRenderer(canvas, batches, renderer, true, { hairlineContext: true });
  look.scene.onBeforeRender = batches.selectShadowMeshes;
  // Until this is cleared the whole Rig is painted.
  look.weights[0] = 0;
  const gl = renderer.getContext(), empty = new T.Scene(), ink = rgb("primary").r * 255;
  try {
    return cases.map(({ key, set, subject, part }) => {
      const pose = { yaw: 0, ...shotPose(key, key, set, subject ?? null, scene, parts) };
      const [width, height] = set === "desk" ? [1920, 1200] : [780, 1688];
      const box = wholeBox({ width, height });
      model.pose(pose);
      look.resize(width, height, false, undefined, 1);
      placeCamera(look.cam, scene.views, pose, box);
      look.cam.updateMatrixWorld();
      const { level, parts: names } = pose.focus;
      const focus = names ? batches.focusCopies(names)
        : Object.keys(parts).filter(slug => parts[slug].level === LEVELS[level]);
      const focused = id => focus.includes(id) || focus.includes(batches.index.names[id]);
      const owner = mesh => mesh.geometry.attributes.owner.getX(0);
      look.focusParts(focus, batches.carriers(names?.[0], () => true));
      function draw(alone, inked) {
        batches.sync();
        for (const mesh of batches.objects)
          mesh.visible = mesh.userData.drawn &&= !alone || focused(owner(mesh));
        for (const stroke of batches.strokes)
          stroke.visible &&= focused(stroke.userData.owner) ? inked : !alone;
        look.draw(0, 0, empty, false);
        const rgba = new Uint8Array(width * height * 4);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        return rgba;
      }
      const [aloneBare, aloneInked, bare, inked] = [[true, false], [true, true], [false, false], [false, true]].map(([a, b]) => draw(a, b));
      let [x0, y0, x1, y1] = [0, 0, width, height];
      if (part) {
        const bounds = new T.Box2(), point = new T.Vector3();
        for (const mesh of batches.objects) {
          if (batches.index.names[owner(mesh)] !== part || !focused(owner(mesh))) continue;
          const { position } = mesh.geometry.attributes;
          for (let i = 0; i < position.count; i++) {
            point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrix).project(look.cam);
            bounds.expandByPoint(new T.Vector2((1 + point.x) * width / 2, (1 + point.y) * height / 2));
          }
        }
        [x0, y0] = [Math.max(0, Math.floor(bounds.min.x) - 2), Math.max(0, Math.floor(bounds.min.y) - 2)];
        [x1, y1] = [Math.min(width, Math.ceil(bounds.max.x) + 2), Math.min(height, Math.ceil(bounds.max.y) + 2)];
      }
      const result = { key, set, line: 0, pale: 0, lost: 0, gained: 0 };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = 4 * (y * width + x);
        // Nearly black paint cannot tell ink from itself.
        if (aloneBare[i] - ink < 40 || bare[i] - ink < 40) continue;
        const whole = (aloneBare[i] - aloneInked[i]) / (aloneBare[i] - ink);
        const found = (bare[i] - inked[i]) / (bare[i] - ink);
        if (whole > 0.5) {
          result.line++;
          // Something pale is behind the line here, or in front of it.
          if (Math.abs(aloneBare[i] - bare[i]) > 2) result.pale++;
        }
        // One step of a channel is at most a fortieth of the way to the ink.
        if (whole - found > 0.1) result.lost++;
        if (found - whole > 0.1) result.gained++;
      }
      return result;
    });
  } finally {
    look.dispose();
  }
}
