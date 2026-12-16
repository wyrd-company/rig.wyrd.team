import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

test("the jacket scales with depth and shows through a body once at one third strength", async t => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  // Serve just the painter and Three from the checkout. No running site or
  // network access is needed for the buffer measurements.
  const root = new URL("../../../", import.meta.url);
  await page.route("**/*", route => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (!path) return route.fulfill({
      contentType: "text/html",
      body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
    });
    return route.fulfill({ path: fileURLToPath(new URL(path, root)) });
  });
  await page.goto("http://localhost/");
  const samples = await page.evaluate(async () => {
    const T = await import("three");
    const { makeTrace } = await import("/src/scene/wires/trace.js");
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(90, 2, 0.1, 100);
    const renderer = new T.WebGLRenderer({ stencil: true });
    renderer.setSize(1024, 512);
    const gl = renderer.getContext();
    const wall = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0 }));
    wall.position.set(-0.5, 0, -0.5);
    scene.add(wall);
    const draw = makeTrace(scene, new T.Color(0xffffff), { cables: [[{}, {}]] });
    // At four samples per CSS pixel the unclamped diameter is 7.68 / depth.
    return [8, 2, 1, 0.6].map(depth => {
      const points = [-1.8, -0.5, 1.8].map(x => new T.Vector3(x * depth, 0, -depth));
      draw(true, [{ points, pins: [0, 2], waypoints: [{}, {}] }], null, 128);
      renderer.render(scene, camera);
      function column(x) {
        const pixels = new Uint8Array(64 * 4);
        gl.readPixels(x, 224, 1, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return pixels.filter((_, i) => i % 4 === 0);
      }
      const visible = column(640), hidden = column(320), joint = column(384);
      return { depth, width: visible.filter(Boolean).length / 4, full: visible[32], behind: hidden[32], overlap: joint[32] };
    });
  });
  for (const { depth, width, full, behind, overlap } of samples) {
    const expected = Math.min(10, Math.max(2, 7.68 / depth));
    assert.ok(Math.abs(width - expected) <= 0.3, JSON.stringify({ depth, width, expected }));
    // The curved cap at the joint has different lighting from the shaft.
    assert.ok(Math.abs(overlap - behind) <= 8, JSON.stringify({ depth, overlap, behind }));
    assert.ok(full > 230 && Math.abs(3 * behind - full) <= 4, JSON.stringify({ depth, full, behind }));
  }
});
