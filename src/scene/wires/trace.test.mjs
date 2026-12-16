import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

test("stills and live jackets use their own pixel limits and blend once with or without stencil", async t => {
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
    const samples = [];
    for (const stencil of [true, false]) {
      const renderer = new T.WebGLRenderer({ stencil });
      const gl = renderer.getContext();
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(90, 2, 0.1, 100);
      const wall = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x303030 }));
      wall.position.set(-0.5, 0, -0.5);
      scene.add(wall);
      const draw = makeTrace(scene, new T.Color(0xffffff), { cables: [[{}, {}]] });
      for (const dpr of [1, 2, 4]) {
        renderer.setDrawingBufferSize(256, 128, dpr);
        function column(x) {
          const pixels = new Uint8Array(64 * 4);
          gl.readPixels(x * dpr, 64 * dpr - 32, 1, 64, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return pixels.filter((_, i) => i % 4 === 0);
        }
        for (const still of [false, true]) for (const depth of [8, 2, 1, 0.6]) {
          // Average four subpixel positions so the odd five-pixel floor
          // can be measured even on a single-sample drawing buffer.
          let width = 0;
          for (const offset of [-0.375, -0.125, 0.125, 0.375]) {
            const y = offset * depth / (64 * dpr);
            const points = [-1.8, -0.5, 1.8].map(x => new T.Vector3(x * depth, y, -depth));
            draw(true, [{ points, pins: [0, 2], waypoints: [{}, {}] }], null, 128, still || undefined);
            renderer.render(scene, camera);
            width += column(160).filter(Boolean).length / 4;
          }
          const full = column(160)[32], behind = column(80)[32], overlap = column(96)[32];
          samples.push({ stencil: gl.getContextAttributes().stencil, dpr, still, depth, width, full, behind, overlap });
        }
      }
      renderer.dispose();
    }
    return samples;
  });
  assert.deepEqual([...new Set(samples.map(s => s.stencil))], [true, false]);
  for (const sample of samples) {
    const { still, dpr, depth, width, full, behind, overlap } = sample;
    // At 128 CSS pixels high the unclamped diameter is 7.68 / depth.
    const unit = still ? 1 : dpr;
    const expected = Math.min(10 * unit, Math.max(still ? 5 : 2 * unit, 7.68 * dpr / depth));
    assert.ok(Math.abs(width - expected) <= 0.35, JSON.stringify({ ...sample, expected }));
    assert.ok(full > 230 && Math.abs(2 * behind - 48 - full) <= 4, JSON.stringify(sample));
    // The rounded cap at the joint has slightly different lighting.
    assert.ok(Math.abs(overlap - behind) <= 8, JSON.stringify(sample));
  }
});
