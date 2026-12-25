// The ink line, measured in a browser on bodies made for it: whole wherever a
// visitor can see the edge, and nowhere else. There is no dev server. The page
// gets the renderer's own modules straight from the checkout.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { chromium } from "@playwright/test";

const root = new URL("../../", import.meta.url);
const three = "/node_modules/three/build/three.module.js";
const home = `<!doctype html><script type="importmap">{"imports":{"three":"${three}"}}</script>`;

test("the ink line on hard edges", async t => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage(), errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route("http://rig.test/**", async route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === "/") return route.fulfill({ contentType: "text/html", body: home });
    if (pathname === "/favicon.ico") return route.fulfill({ status: 204 });
    return route.fulfill({ contentType: "text/javascript", body: await readFile(new URL("." + pathname, root)) });
  });
  await page.goto("http://rig.test/");
  const run = (name, ...args) => page.evaluate(
    async ([name, args]) => (await import("/tests/scene/ink-line.browser.mjs"))[name](...args), [name, args],
  );

  // A landing is 3.8 m across and has 64 sides. Its stop stands about 12 m off.
  const landing = { kind: "disc", size: [1.9, 0.4, 64] }, block = { kind: "box", size: [2, 1, 2] };
  const near = { target: [0, 0, 0], fov: 32, width: 960, height: 600 };
  for (const [name, shape, eye] of [
    ["a landing's rim from above", landing, [0, 3, 12]],
    ["a landing's rim from below", landing, [0, -5, 12]],
    ["a landing's rim almost edge-on", landing, [0, 0.8, 8]],
    ["a box's edges", block, [4, 3, 9]],
  ]) await t.test(name + ": the line is whole", async () => {
    const found = await run("walk", shape, { ...near, eye });
    assert.ok(found.filter(at => at.crease).length > 300 && found.filter(at => !at.crease).length > 600, "both sorts of edge are in sight");
    // A whole line is 1.5 pixels of ink across. Its thinnest place falls between two rows.
    for (const { ink, crease, x, y } of found)
      assert.ok(ink > (crease ? 0.9 : 0.65), `a ${crease ? "crease" : "silhouette"} has ${ink.toFixed(2)} pixels of ink at ${x}, ${y}`);
  });

  // The shin of a leg behind its plate and a bar that points at the camera, as
  // far off as the phone's stop at the legs, as the desk's, and close up.
  const phone = { target: [0, 0, 0], width: 780, height: 844 };
  for (const [distance, fov, deep] of [[285, 16.6, 0.5], [285, 16.6, 0.3], [120, 38.7, 0.3], [30, 60, 0.1], [30, 60, 0.08]]) {
    for (const [name, size, wide, eye] of [
      ["a shin", [1.2, 8, 1.2], [2.9, 10], [0.25, 0.2, 0.95]],
      ["a bar end on", [0.3, 0.3, 12], [3, 3], [0.02, 0.03, 1]],
    ]) await t.test(`${name} ${deep} m behind a plate, from ${distance} m: no line comes through`, async () => {
      const cover = { size: [...wide, 0.05], at: [0, 0, size[2] / 2 + deep - 0.025] };
      const { most, pixels, where } = await run("through", { size, at: [0, 0, 0] }, cover, { ...phone, fov, eye: eye.map(v => v * distance) });
      assert.ok(pixels > 400, "the plate is in sight");
      assert.ok(most < 0.15, `${Math.round(100 * most)}% ink on the plate at ${where}`);
    });
  }

  const slab = { kind: "box", size: [8, 0.2, 8], paint: [0.6, 0.7, 0.8] };
  await t.test("a round rim that rests on another body has no gap from a low camera", async () => {
    // 150 m off and 6 degrees up, the slab comes nearer by ten pixels for each one down.
    const found = await run("walk", landing, { ...near, fov: 31, eye: [0, 15.679269490148018, 149.178284305241] }, [{ ...slab, at: [0, -0.3, 0] }]);
    assert.ok(found.length > 40);
    for (const { ink, x, y } of found) assert.ok(ink > 0, `no ink at ${x}, ${y}`);
  });

  await t.test("an edge that rests on another body keeps its line from far off", async () => {
    const found = await run("walk", block, { ...near, fov: 9.9, eye: [103, 120, 233] }, [{ ...slab, at: [0, -0.6, 0] }]);
    assert.ok(found.length > 100);
    for (const { ink, x, y } of found) assert.ok(ink > 0.9, `${ink.toFixed(2)} pixels of ink at ${x}, ${y}`);
  });

  // How far in front of its body the line was brought before it was held to a few
  // pixels. Edges let into another by less than this are meant to show.
  const reach = metres => 0.00006 * metres + 0.000008 * metres ** 2;

  await t.test("a hidden upright has no line on the plate in front of it, at any distance, through a wide lens or a long one", async () => {
    // Each distance is about an eighth more than the last, so that a change that
    // tells at one of them cannot pass between two others.
    const distances = [20, 23, 26, 30, 34, 39, 45, 52, 60, 69, 79, 90, 104, 120, 138, 159, 183, 210, 242, 285];
    for (const fov of [60, 30, 14]) for (const distance of distances) {
      const pixel = 2 * distance * Math.tan(fov * Math.PI / 360) / 844;
      // The shin is under five pixels wide from here on, and its lines run together.
      if (pixel > 0.25) continue;
      // Past that reach by this much is hidden, and from far off four pixels are.
      const deep = Math.min(reach(distance) + 0.02, 4 * pixel);
      for (const up of [0.2, 0.1]) {
        const eye = [0.25, up, 0.95].map(v => v * distance);
        const [, right] = await run("uprights", deep, { target: [0, 0, 0], width: 320, height: 844, fov, eye });
        // A pixel on its own is not a line, nor is a hundredth of the upright.
        assert.ok(right.longest <= Math.max(1, right.rows / 100), `${right.longest} of its ${right.rows} pixels show in a run from ${distance} m, ${deep.toFixed(3)} m behind, lens ${fov}`);
      }
    }
  });

  await t.test("a floor let into a wall keeps the hairline where they meet, near or far", async () => {
    // The container's own, at 50 m, is let in by 2 cm.
    for (const [distance, deep] of [[50, 0.02], [30, 0.005], [50, 0.01], [90, 0.02], [285, 0.02]]) {
      const found = await run("meeting", deep, distance);
      assert.ok(found.length > 1450, "the whole line is in sight");
      for (const { ink, x, y } of found) assert.ok(ink > 0.12, `${ink.toFixed(2)} pixels of ink at ${x}, ${y} from ${distance} m, ${deep} m in`);
    }
    for (const { ink, x, y } of await run("meeting", 0.05)) assert.ok(ink < 0.02, `${ink.toFixed(2)} pixels of ink at ${x}, ${y}, 5 cm in`);
  });

  await t.test("the disc under the brass ring in the Automation rack has its whole edge", async () => {
    const found = await run("wheel");
    assert.ok(found.length > 30);
    for (const { ink, x, y } of found) assert.ok(ink > 0.95, `${ink.toFixed(2)} pixels of ink at ${x}, ${y}`);
  });

  await t.test("an edge drawn as context has one hairline, not two", async () => {
    for (const shape of [landing, block]) {
      const found = await run("walk", shape, { ...near, eye: [4, 3, 9], focused: false });
      const ink = found.map(at => at.ink).sort((a, b) => a - b);
      // Half the width of a focused line, at 32% of its strength.
      assert.ok(ink[0] > 0.02, "it is there");
      assert.ok(ink[Math.floor(ink.length / 2)] < 0.3, "it is a hairline");
    }
  });
  assert.deepEqual(errors, []);
});
