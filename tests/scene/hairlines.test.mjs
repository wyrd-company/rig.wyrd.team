import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { dev } from "astro";
import { rgb } from "../../src/proof/render.js";
import { readSceneParts } from "../../src/scene/parts.node.js";

const ghost = rgb("focus-line-drawing").toArray().map(c => c * 255);
const tint = rgb => rgb.map((c, i) => c * 0.92 + ghost[i] * 0.08);
function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} ± ${tolerance}, got ${actual}`);
}
function color(actual, expected, label) {
  for (const [i, channel] of expected.entries()) near(actual[i], channel, 2, `${label} ${"RGB"[i]}`);
}

test("assembled hairlines in the WebGL drawing buffer", async t => {
  const server = await dev({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "silent",
  });
  t.after(() => server.stop());
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage({ deviceScaleFactor: 4 });
  await page.route("**/fixture", route => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Hairline samples</title>" }));
  await page.goto("http://127.0.0.1:" + server.address.port + "/fixture");
  const faces = stencil => page.evaluate(async stencil => {
    const { sampleFaces } = await import("/tests/scene/hairlines.browser.mjs");
    return sampleFaces(stencil);
  }, stencil);
  const masked = await faces(true);
  assert.ok(masked.bits > 0, "expected a stencil attachment");

  await t.test("focused and unfocused contours retain their CSS widths and ink strengths", () => {
    near(masked.focusedStroke.width, 1.5, 0.1, "focused width");
    near(masked.contextStroke.width, 0.75, 0.1, "unfocused width");
    near(masked.focusedStroke.strength, 1, 0.025, "focused ink");
    near(masked.contextStroke.strength, 0.32, 0.025, "unfocused ink");
  });
  await t.test("one face and two overlapping faces each tint the backdrop once", () => {
    color(masked.context.far, tint(masked.painted.paper), "one face");
    color(masked.context.overlap, tint(masked.painted.paper), "overlapping faces");
  });
  await t.test("a zero-stencil buffer preserves sky, focused paint and opaque context faces", async () => {
    const plain = await faces(false);
    assert.equal(plain.bits, 0);
    color(plain.nearFocused.sky, plain.painted.sky, "empty sky");
    color(plain.nearFocused.overlap, plain.painted.overlap, "nearest focused face");
    color(plain.nearFocused.far, ghost, "opaque unfocused face");
    near(plain.contextStroke.width, 0.75, 0.1, "fallback width");
    near(plain.contextStroke.strength, 0.32, 0.025, "fallback ink");
  });
  await t.test("the phone bench boom takes the colour of the sky behind it", async () => {
    const { sky, boom } = await page.evaluate(async parts => {
      const { samplePhoneBench } = await import("/tests/scene/hairlines.browser.mjs");
      return samplePhoneBench(parts);
    }, readSceneParts());
    color(boom, tint(sky), "phone boom");
  });
});
