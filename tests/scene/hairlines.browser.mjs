import * as T from "three";
import { heights } from "../../src/proof/finish.js";
import { placeCamera } from "../../src/scene/camera.js";
import { rgb, makeRenderer } from "../../src/proof/render.js";
import { assemble } from "../../src/scene/assembly.js";
import { makeBatches } from "../../src/scene/batches.js";
import { defaultBodies } from "../../src/scene/defaults.js";
import { createScene, scene } from "../../src/scene/index.js";
import { definitions } from "../../src/scene/registry.js";
import { shotPose } from "../../src/scene/shot-pose.js";
import { wholeBox } from "../../src/rig/frame-fit.ts";

function pixels(gl, x, y, width = 1, height = 1) {
  const rgba = new Uint8Array(width * height * 4);
  gl.readPixels(x, y, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  return rgba;
}

// Two overlapping squares in front of a flat, painted backdrop. The left
// rim of the far square has room on either side for a full stroke profile.
export function sampleFaces(stencil) {
  const planes = [
    { name: "paper", x: 0, z: 0, size: 8, color: 0xd0b990 },
    { name: "far", x: 0, z: 1, size: 2, color: 0x947564 },
    { name: "near", x: 0.8, z: 2, size: 2, color: 0x488da2 },
  ];
  const parts = Object.fromEntries(planes.map(p => [p.name, { kind: "structure" }]));
  const defs = definitions([api => {
    api.include(() => true);
    for (const { name, x, z, size, color } of planes) {
      api.placePart(name, ({ frame }) => frame.position.set(x, 8, z));
      api.defineBody(name, {
        ...defaultBodies.structure, shadow: undefined,
        build: () => {
          const face = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ color }));
          if (name !== "near") return [face];
          // A second sheet behind the first and a coincident copy exercise
          // both depth rejection and the once-only stencil mark.
          const last = face.clone();
          last.material = new T.MeshStandardMaterial({ color: 0xc25c38 });
          const back = face.clone();
          back.position.z = -0.4;
          return [face, last, back];
        },
      });
    }
  }]);
  const batches = makeBatches(assemble(parts, defs));
  batches.sync();
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: true, stencil });
  // Request stencil in Three even when the actual buffer has zero bits.
  const renderer = new T.WebGLRenderer({ canvas, context: gl, stencil: true });
  const look = makeRenderer(canvas, batches, renderer, true, { hairlineContext: true });
  try {
    look.cam.position.set(0, 8, 5);
    look.cam.fov = 90;
    look.cam.updateMatrixWorld();
    look.resize(128, 96, false);
    const dpr = canvas.width / 128;
    const empty = new T.Scene();
    function draw(focus, carriers, night = 0) {
      look.weights[0] = Number(focus === null);
      look.focusParts(focus, carriers);
      look.draw(0, night, empty, false);
      const at = (x, y = 48) => Array.from(pixels(gl, x * dpr, y * dpr).slice(0, 3));
      return {
        sky: at(5, 84), paper: at(36), far: at(56), overlap: at(64),
        overSky: at(64, 55), overGround: at(64, 41),
      };
    }
    // Compare the same straight edge with ink on and off. At DPR 4 even
    // the hairline has a fully covered pixel. Integrating coverage measures
    // width independently of ink strength and subpixel alignment.
    function profile(focus, carriers, left = 48) {
      const strip = () => pixels(gl, left * dpr, 48 * dpr, 8 * dpr);
      for (const stroke of batches.strokes) stroke.visible = false;
      draw(focus, carriers);
      const bare = strip();
      for (const stroke of batches.strokes) stroke.visible = true;
      draw(focus, carriers);
      const inked = strip(), coverage = [], inkRed = rgb("primary").r * 255;
      for (let i = 0; i < bare.length; i += 4)
        coverage.push((bare[i] - inked[i]) / (bare[i] - inkRed));
      const strength = Math.max(...coverage);
      return { strength, width: !strength ? 0 : coverage.reduce((a, b) => a + b, 0) / (strength * dpr) };
    }
    const far = [batches.index.names.indexOf("far")];
    const near = [batches.index.names.indexOf("near")];
    batches.objects[0].visible = batches.strokes[0].visible = false;
    const carrier = draw([], far), carrierStroke = profile([], far);
    const nearerFocus = draw(["near"], far);
    const mixes = [0, 1].map(night => {
      const painted = draw(null, [], night);
      const stacked = draw([], near, night);
      for (const mesh of batches.objects) mesh.visible = false;
      const backdrop = draw([], [], night);
      for (const mesh of batches.objects.slice(1)) mesh.visible = true;
      return { painted, stacked, backdrop };
    });
    // Tie two separate batches as well as the triangles within "near".
    const other = batches.objects[1];
    other.matrix.setPosition(0, 8, 2);
    other.matrixWorldNeedsUpdate = true;
    const tiedBatches = { painted: draw(null), stacked: draw([], [...far, ...near]) };
    batches.sync();
    return {
      carrier, carrierStroke, nearerFocus, mixes, tiedBatches,
      crossing: draw(["paper", "far"], near), crossingStroke: profile(["paper"], far),
      bits: gl.getParameter(gl.STENCIL_BITS),
      painted: draw(null), nearFocused: draw(["paper", "near"]), context: draw(["paper"]),
      focusedStroke: profile(null), contextStroke: profile(["paper"]),
      // The far square's right rim stands behind the near one.
      behindContext: profile(["paper", "far"], [], 72), behindCarrier: profile(["far"], near, 72),
      behindFocus: profile(["paper", "far", "near"], [], 72), contextBehind: profile(["paper"], [], 72),
    };
  } finally {
    look.dispose();
  }
}

// Sample the interior of the broad upper boom, then the same patch of sky
// through the same phone camera with the Rig removed.
export function samplePhoneBench(parts) {
  const pose = shotPose("bench", "bench", "phone", null, scene, parts);
  function patch(list) {
    const canvas = document.createElement("canvas"), stage = createScene(canvas, list);
    try {
      stage.resize(wholeBox({ width: 390, height: 844 }));
      stage.drawPose(pose);
      const gl = canvas.getContext("webgl2");
      const x = Math.floor(canvas.width * 26 / 780), y = Math.floor(canvas.height * 390 / 1688);
      const data = pixels(gl, x - 1, canvas.height - y - 2, 3, 3);
      const color = [0, 1, 2].map(c => {
        let total = 0;
        for (let i = c; i < data.length; i += 4) total += data[i];
        return total / 9;
      });
      // Picking votes on the same 3 × 3 patch, in CSS coordinates.
      const part = stage.partAt((x + 0.5) * 390 / canvas.width, (y + 0.5) * 844 / canvas.height);
      return { color, part };
    } finally {
      stage.dispose();
    }
  }
  const { color: boom, part } = patch(parts);
  return { boom, part, sky: patch({}).color };
}

// Compare each held view with the same paint and camera but no carrier.
// A missing first subject leaves focusCopies unchanged. Project the actual
// fittings so a dark patch elsewhere cannot stand in for a missing sling.
export function sampleSupports(parts) {
  const canvas = document.createElement("canvas"), stage = createScene(canvas, parts);
  const model = assemble(parts, scene), cam = new T.PerspectiveCamera(32, 1, 0.5, 2400);
  const box = wholeBox({ width: 960, height: 600 });
  const body = slug => model.instances.get(slug)[0];
  const gl = canvas.getContext("webgl2");
  const results = {};
  try {
    stage.resize(box);
    const { width, height } = canvas;
    const render = pose => {
      stage.drawPose(pose);
      return pixels(gl, 0, 0, canvas.width, canvas.height);
    };
    function compare(key) {
      const pose = { yaw: 0, ...shotPose(key, key, "desk", null, scene, parts) };
      model.pose(pose);
      placeCamera(cam, scene.views, pose, box);
      const before = render({ ...pose, focus: { parts: ["", ...pose.focus.parts] } });
      const after = render(pose);
      // Count separate points along a line with a darker pixel within
      // two pixels of its axis. Ignore points off screen or behind us.
      return (a, b, feed = false) => {
        let visible = 0, hits = 0;
        // The container's views show only the last metre and a half of the feed.
        const points = feed ? 1000 : 200;
        for (let step = 1; step < points; step++) {
          const p = a.clone().lerp(b, step / points).project(cam);
          const x = Math.floor((1 + p.x) * width / 2), y = Math.floor((1 + p.y) * height / 2);
          if (Math.abs(p.z) > 1 || x < 2 || x >= width - 2 || y < 2 || y >= height - 2) continue;
          visible++;
          let found = false;
          for (let j = y - 2; j <= y + 2; j++) for (let i = x - 2; i <= x + 2; i++) {
            const k = 4 * (j * width + i);
            if (feed ? after[k] < 115 && after[k] === before[k] : before[k] - after[k] > 25) found = true;
          }
          if (found) hits++;
        }
        return { visible, hits };
      };
    }
    for (const [i, key] of ["Frame", "Own", "Prove", "Review", "Merge"].entries()) {
      const sample = compare(key);
      const mast = body("mast").frame;
      const at = (y, r, angle) => mast.localToWorld(new T.Vector3(r * Math.cos(angle), y - 34.6, r * Math.sin(angle)));
      const y = heights[i], radius = 0.75 - 0.47 * (y - 34.6) / 30.04;
      const post = Array.from({ length: 6 }, (_, n) => {
        const angle = Math.PI * n / 3 + Math.PI / 2;
        return sample(at(y - 3, radius, angle), at(y + 3, radius, angle));
      });
      const ladder = [];
      for (const tread of body("mast").joints.get("treads").children) {
        tread.geometry.computeBoundingBox();
        const bounds = tread.geometry.boundingBox;
        const centre = bounds.getCenter(new T.Vector3());
        if (Math.abs(tread.localToWorld(centre.clone()).y - y) > 3) continue;
        const inner = tread.localToWorld(centre.clone().setZ(bounds.min.z));
        const outer = tread.localToWorld(centre.clone().setZ(bounds.max.z));
        ladder.push(sample(inner, outer));
      }
      results[key] = { post: Math.max(...post.map(s => s.hits)), ladder: Math.max(...ladder.map(s => s.hits)) };
    }
    for (const i of [1, 5, 9, 11, 12]) {
      const key = "container-step-" + i, sample = compare(key);
      const span = (slug, name, feed) => {
        const joint = body(slug).joints.get(name);
        return sample(joint.localToWorld(new T.Vector3(0, 0, -0.5)), joint.localToWorld(new T.Vector3(0, 0, 0.5)), feed);
      };
      results[key] = {
        slings: [0, 1, 2, 3].map(n => span("menagerie-crane", "sling" + n)),
        feed: span("registry-line", "drop", true),
      };
    }
    // Project the seat of the neck, then use picking to count stronger
    // pixels on the hull itself within two metres of that point on screen.
    for (const set of ["desk", "phone"]) {
      const area = wholeBox(set === "desk" ? box : { width: 390, height: 844 });
      stage.resize(area);
      const pose = { yaw: 0, ...shotPose("part-xolotl", "part-xolotl", set, "xolotl", scene, parts) };
      model.pose(pose);
      placeCamera(cam, scene.views, pose, area);
      const before = render({ ...pose, focus: { parts: ["", "xolotl"] } });
      const after = render(pose);
      stage.fixAll();
      const neck = body("xolotl").frame.localToWorld(new T.Vector3(-1, -0.6, 0));
      const p = neck.clone().project(cam);
      neck.y += 2;
      const radius = (neck.project(cam).y - p.y) * area.height / 2;
      const cx = (1 + p.x) * area.width / 2, cy = (1 + p.y) * area.height / 2;
      let prow = 0;
      for (let y = 0; y < area.height; y++) for (let x = 0; x < area.width; x++) {
        const k = 4 * (y * area.width + x);
        if (before[k] - after[k] <= 25 || Math.hypot(x - cx, y - cy) > radius) continue;
        if (stage.partAt(x, area.height - y - 1) === "keel") prow++;
      }
      results[set] = prow;
    }
    return results;
  } finally {
    stage.dispose();
  }
}

// Three horizontal squares cast at x = -1, 0 and 1, with clear sand
// between their paint and shadows. Read each alone and both overlaps.
export function sampleShadows(stencil) {
  const parts = {
    other: { kind: "structure" },
    base: { kind: "structure" },
    top: { kind: "structure", on: "other", also_on: ["base"] },
  };
  const defs = definitions([api => {
    api.include(() => true);
    api.defineView("sand", { desk: {
      eye: [0, 10, 0.001], target: [0, 0, 0], fov: 53.13, width: 16, focal: [0.5, 0.5],
    } });
    for (const [i, name] of Object.keys(parts).entries()) {
      api.placePart(name, ({ frame, carrier }) => {
        // Only the second copy is on camera. Its support gets the half
        // shadow while the first copy's support stays at one quarter.
        if (name === "top") frame.position.x = carrier.part.slug === "base" ? 1 : 100;
        else frame.position.set(3.9 + i, 2, 1.24);
      });
      api.defineBody(name, {
        ...defaultBodies.structure, shadow: undefined, anchor: new T.Vector3(),
        build: () => [new T.Mesh(new T.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new T.MeshStandardMaterial())],
      });
    }
  }]);
  function sample(list) {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: true, stencil });
    const stage = createScene(canvas, list, defs);
    try {
      stage.resize(wholeBox({ width: 160, height: 100 }));
      if ((gl.getParameter(gl.STENCIL_BITS) > 0) !== stencil)
        throw Error("Expected shadow fixture with stencil=" + stencil);
      function read(focus, elapsed) {
        stage.drawPose({ camera: "sand", focus }, elapsed);
        return [66, 75, 80, 85, 94].map(x => Array.from(pixels(gl, x, 50).slice(0, 3)));
      }
      const focus = { parts: ["top"] };
      return { full: read(null), start: read(focus, 0), middle: read(focus, 0.3), end: read(focus, 0.6) };
    } finally {
      stage.dispose();
    }
  }
  const result = { sand: sample({}).full, ...sample(parts) };
  // Keep the same visible square mounted on base, but name a different
  // physical support. Only the named body's shadow should rise to half.
  defs.bodies.get("top").fixedTo = "other";
  result.override = sample({ ...parts, top: { kind: "structure", on: "base" } }).end;
  return result;
}
