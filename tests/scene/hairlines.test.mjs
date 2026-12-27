import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { dev } from "astro";
import { rgb } from "../../src/proof/render.js";
import { readSceneParts } from "../../src/scene/parts.node.js";

const ghost = rgb("focus-line-drawing").toArray().map(c => c * 255);
const tint = behind => behind.map((c, i) => c * 0.92 + rgb("focus-wash").toArray()[i] * 255 * 0.08);
const quarter = (background, paint) => background.map((c, i) => c * 0.75 + paint[i] * 0.25);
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
  for (const [i, light] of ["dusk", "night"].entries()) {
    await t.test(`the nearest carrier face mixes its shaded paint once at ${light}`, () => {
      const { painted, stacked, backdrop } = masked.mixes[i];
      for (const point of ["overSky", "overGround"])
        color(stacked[point], quarter(backdrop[point], painted[point]), point);
    });
  }
  await t.test("carrier batches tied at the same depth use the focused draw’s winning paint", () => {
    const { painted, stacked } = masked.tiedBatches;
    color(stacked.overSky, quarter(masked.mixes[0].backdrop.overSky, painted.overSky), "tied batches");
  });
  await t.test("nearer ordinary and focused faces hide the carrier", () => {
    const { painted, backdrop } = masked.mixes[0];
    color(masked.carrier.overlap, tint(backdrop.overlap), "ordinary face in front of carrier");
    color(masked.nearerFocus.overlap, painted.overlap, "focused face in front of carrier");
  });
  await t.test("the carrier between subject and background has its own paint and stroke", () => {
    const { painted, backdrop } = masked.mixes[0];
    color(masked.carrier.far, quarter(backdrop.far, painted.far), "carrier");
    near(masked.carrierStroke.width, 1.125, 0.10, "carrier width");
    near(masked.carrierStroke.strength, 0.60, 0.025, "carrier ink");
  });
  await t.test("a carrier over paint goes back to a hairline and a single light tint", () => {
    color(masked.crossing.overlap, tint(masked.painted.far), "over focused paint");
    near(masked.crossingStroke.width, 0.75, 0.10, "crossing width");
    near(masked.crossingStroke.strength, 0.32, 0.025, "crossing ink");
  });
  await t.test("a focused line is whole behind what is pale, and hidden behind what is painted", () => {
    for (const name of ["behindContext", "behindCarrier"]) {
      near(masked[name].width, 1.5, 0.1, name + " width");
      near(masked[name].strength, 1, 0.025, name + " ink");
    }
    assert.equal(masked.behindFocus.strength, 0, "behind a focused face");
    assert.equal(masked.contextBehind.strength, 0, "an unfocused line behind an unfocused face");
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
    color(plain.carrier.far, ghost, "opaque carrier fallback");
    near(plain.carrierStroke.width, 0.75, 0.1, "fallback carrier width");
    near(plain.carrierStroke.strength, 0.32, 0.025, "fallback carrier ink");
    near(plain.contextStroke.width, 0.75, 0.1, "fallback width");
    near(plain.contextStroke.strength, 0.32, 0.025, "fallback ink");
  });
  await t.test("the phone bench boom takes the colour of the sky behind it", async () => {
    const { sky, boom, part } = await page.evaluate(async parts => {
      const { samplePhoneBench } = await import("/tests/scene/hairlines.browser.mjs");
      return samplePhoneBench(parts);
    }, readSceneParts());
    assert.equal(part, "menagerie-crane", "phone boom sample");
    // Here bare sky is within two counts of the tint in every channel.
    const error = target => Math.hypot(...boom.map((c, i) => c - target[i]));
    assert.ok(error(tint(sky)) < error(sky), "phone boom must be closer to tinted sky than bare sky");
    color(boom, tint(sky), "phone boom");
  });
  const cases = ["desk", "phone"].flatMap(set => [
    { key: "part-seek", set, subject: "seek-light", part: "seek-light" },
    { key: "bench", set, part: "rack-evidence-publishing" },
  ]);
  const behind = await page.evaluate(async ([parts, cases]) => {
    const { sampleInkBehind } = await import("/tests/scene/ink-behind.browser.mjs");
    return sampleInkBehind(parts, cases);
  }, [readSceneParts(), cases]);
  for (const { key, set, line, pale, lost } of behind) {
    await t.test(`what is pale takes no ink from the line of ${key} on ${set}`, () => {
      assert.ok(line > 500 && pale > 50, `${line} pixels of line, ${pale} of them by something pale`);
      assert.equal(lost, 0, "pixels of ink lost");
    });
  }
  const desk = await browser.newPage();
  await desk.route("**/fixture", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await desk.goto(page.url());
  for (const stencil of [true, false]) {
    const buffer = stencil ? "with stencil" : "zero stencil";
    const shadow = await desk.evaluate(async stencil => {
      const { sampleShadows } = await import("/tests/scene/hairlines.browser.mjs");
      return sampleShadows(stencil);
    }, stencil);
    await t.test(`one shadow takes the strongest caster and eases through the focus change (${buffer})`, () => {
      for (const [i, weight] of [0.25, 0.5, 0.5, 1, 1].entries()) {
        const sand = shadow.sand[i], full = shadow.full[i];
        assert.ok(sand[0] - full[0] > 20, "visible shadow " + i);
        const mix = amount => sand.map((c, j) => c + (full[j] - c) * amount);
        color(shadow.start[i], full, "start " + i);
        color(shadow.middle[i], mix((1 + weight) / 2), "300 ms " + i);
        color(shadow.end[i], mix(weight), "600 ms " + i);
      }
    });
    await t.test(`a body's fixedTo takes precedence over its parts-list parent (${buffer})`, () => {
      for (const [i, weight] of [0.5, 0.5, 0.25, 1, 1].entries()) {
        const expected = shadow.sand[i].map((c, j) => c + (shadow.full[i][j] - c) * weight);
        color(shadow.override[i], expected, "physical support " + i);
      }
    });
  }
  const supports = await desk.evaluate(async parts => {
    const { sampleSupports } = await import("/tests/scene/hairlines.browser.mjs");
    return sampleSupports(parts);
  }, readSceneParts());
  for (const key of ["Frame", "Own", "Prove", "Review", "Merge"]) {
    await t.test(key + " has a stronger mast and ladder", () => {
      assert.ok(supports[key].post > 50, "mast");
      assert.ok(supports[key].ladder > 50, "ladder");
    });
  }
  for (const i of [1, 5, 9, 11, 12]) {
    await t.test("container step " + i + " shows four slings beside the painted feed", () => {
      const { slings, feed } = supports["container-step-" + i];
      for (const [n, { visible, hits }] of slings.entries())
        assert.ok(visible > 10 && hits > visible * 0.35, "sling " + n + " strengthened at " + hits + "/" + visible);
      assert.ok(feed.visible > 10 && feed.hits > feed.visible * 0.8, "registry feed painted at " + feed.hits + "/" + feed.visible);
    });
  }
  for (const set of ["desk", "phone"]) {
    await t.test("Xolotl strengthens the prow at the neck on " + set, () => {
      assert.ok(supports[set] > 20, "darkened pixels on the prow: " + supports[set]);
    });
  }
});
