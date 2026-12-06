import * as T from "three";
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
        build: () => [new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ color }))],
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
    function draw(focus) {
      look.weights[0] = Number(focus === null);
      look.focusParts(focus);
      look.draw(0, 0, empty, false);
      const at = (x, y = 48) => Array.from(pixels(gl, x * dpr, y * dpr).slice(0, 3));
      return { sky: at(5, 84), paper: at(36), far: at(56), overlap: at(64) };
    }
    // Compare the same straight edge with ink on and off. At DPR 4 even
    // the hairline has a fully covered pixel. Integrating coverage measures
    // width independently of ink strength and subpixel alignment.
    function profile(focus) {
      const strip = () => pixels(gl, 48 * dpr, 48 * dpr, 8 * dpr);
      for (const stroke of batches.strokes) stroke.visible = false;
      draw(focus);
      const bare = strip();
      for (const stroke of batches.strokes) stroke.visible = true;
      draw(focus);
      const inked = strip(), coverage = [], inkRed = rgb("primary").r * 255;
      for (let i = 0; i < bare.length; i += 4)
        coverage.push((bare[i] - inked[i]) / (bare[i] - inkRed));
      const strength = Math.max(...coverage);
      return { strength, width: coverage.reduce((a, b) => a + b, 0) / (strength * dpr) };
    }
    return {
      bits: gl.getParameter(gl.STENCIL_BITS),
      painted: draw(null), nearFocused: draw(["paper", "near"]), context: draw(["paper"]),
      focusedStroke: profile(null), contextStroke: profile(["paper"]),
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
      const x = Math.floor(canvas.width * 120 / 780), y = Math.floor(canvas.height * 535 / 1688);
      const data = pixels(gl, x - 1, canvas.height - y - 2, 3, 3);
      return [0, 1, 2].map(c => {
        let total = 0;
        for (let i = c; i < data.length; i += 4) total += data[i];
        return total / 9;
      });
    } finally {
      stage.dispose();
    }
  }
  return { boom: patch(parts), sky: patch({}) };
}
