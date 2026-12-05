import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import puppeteer from "puppeteer-core";
import { report } from "../../../src/proof/benchmark.js";

// Serve the worktree with Astro dev. The clean comparisons substitute just
// these two modules from the build identified in the hardware reports.
const frozenRevision = "63d2e741a29091805f74012ebb2b1da664d084f8";
const frozen = Object.fromEntries(["tour.js", "benchmark.js"].map((name) => [
  "/src/proof/" + name,
  execFileSync("git", ["show", frozenRevision + ":src/proof/" + name], { encoding: "utf8" }),
]));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  protocolTimeout: 330000,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function replay({ prefix = [], cycle, index = false, load = 1, baseline = false, clockOnly = true }) {
  const page = await browser.newPage();
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewport({ width: 840, height: 510 });
    await page.bringToFront();
    if (baseline) {
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        const source = frozen[new URL(request.url()).pathname];
        if (source) request.respond({ contentType: "application/javascript", body: source });
        else request.continue();
      });
    }
    await page.evaluateOnNewDocument((prefix, cycle, clockOnly) => {
      if (clockOnly) {
        // These checks exercise the tour, recording and report. Skip GPU
        // rasterization for the thousands of draws at Radeon timestamps.
        for (const method of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "blitFramebuffer"])
          WebGL2RenderingContext.prototype[method] = () => {};
      }
      const native = window.requestAnimationFrame.bind(window);
      let interval = -1, microseconds = 10000000;
      window.requestAnimationFrame = (callback) => {
        if (callback.name !== "tick") return native(callback);
        return native(() => {
          if (interval >= 0) {
            const ms = interval < prefix.length
              ? prefix[interval]
              : cycle[(interval - prefix.length) % cycle.length];
            microseconds += Math.round(ms * 1000);
          }
          interval++;
          callback(microseconds / 1000);
        });
      };
    }, prefix, cycle, clockOnly);
    const url = new URL("/proof/?bench=1&cap=0.05", process.argv[2]);
    url.searchParams.set("load", load);
    if (index) url.searchParams.set("index", "1");
    await page.goto(url.href);
    await page.waitForSelector("[data-benchmark=complete]", { timeout: 300000 });
    const result = await page.$eval("rig-proof", (el) => el.proofReadings.benchmark);
    assert.equal(await page.$eval(".meter pre", (el) => el.textContent), result.readings);
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await page.close();
  }
}

const frames = (count, ms) => Array(count).fill(ms);
const rounded = (value) => Number(value.toFixed(1));
const gapsFor = (run, phase) => run.phases[phase].gaps.map(rounded);
function retainedPace(phase, ms) {
  assert.ok(phase.intervals > 0);
  for (const value of [phase.mean, phase.p95, phase.worst]) assert.equal(rounded(value), ms);
}
function comparable(run) {
  const phases = Object.fromEntries(Object.entries(run.phases).map(([name, { gaps, ...p }]) => [name, p]));
  return { phases, seconds: run.seconds, frames: run.frames, headline: run.headline, headlineFrames: run.headlineFrames };
}
async function cleanReplays() {
  for (const [index, load, cycle] of [
    [false, 1, [200, 300, 1000, 100]],
    [true, 1, [200, 300, 1000, 100]],
    [true, 4, [1300, 1150, 1200, 1050]],
  ]) {
    const options = { index, load, cycle, clockOnly: false };
    const before = await replay({ ...options, baseline: true });
    const after = await replay(options);
    assert.deepEqual(comparable(after), comparable(before));
    assert.deepEqual(after.disturbances, []);
    assert.equal(after.repeat, false);
    console.log(`Clean load ${load}, index ${index ? "on" : "off"}: ${after.frames} intervals; all timings, counts and the headline match.`);
  }
}

async function throttledReplays() {
  const base = 33.4;
  for (const stretch of [
    frames(6, 1000),
    [1002.4, ...frames(5, 1000)],
    [1000.1, 1000.2, 1000.3, 1000.4, 1000.1, 1000.2, 1000.3, 1000.4],
    frames(10, 1000),
  ]) {
    const run = await replay({ prefix: [...frames(970, base), ...stretch], cycle: [base] });
    assert.deepEqual(gapsFor(run, "cabin"), stretch);
    assert.equal(rounded(run.gapMs), rounded(stretch.reduce((sum, ms) => sum + ms, 0)));
    retainedPace(run.phases.cabin, base);
    retainedPace(run.phases.mast, base);
    assert.deepEqual(run.disturbances, ["frame gap"]);
    assert.equal(run.repeat, false);
    console.log(`Cabin stretch (${stretch.join(", ")} ms): ${stretch.length} gaps; cabin and mast mean ${base} ms.`);
  }

  // Run 5 without the index gives phase summaries, not the original clock.
  // Model four pauses in the cabin and two at the mast. Keep ordinary stalls.
  const beforeCabin = frames(1880, 16.7);
  beforeCabin[500] = 233;
  beforeCabin[1150] = 433;
  beforeCabin[1520] = 550;
  const run5 = await replay({
    prefix: [...beforeCabin, 1002.4, 1000, 1000, 1000, ...frames(350, 16.7), 1000, 1000],
    cycle: [16.7],
  });
  assert.deepEqual(gapsFor(run5, "cabin"), [1002.4, 1000, 1000, 1000]);
  assert.deepEqual(gapsFor(run5, "mast"), [1000, 1000]);
  for (const [phase, worst] of [["climb", 233], ["xolotl", 433], ["events", 550]])
    assert.equal(rounded(run5.phases[phase].worst), worst);
  retainedPace(run5.phases.cabin, 16.7);
  retainedPace(run5.phases.mast, 16.7);
  assert.equal(run5.repeat, false);
  console.log("Radeon run 5 shape: 4 cabin gaps, 2 mast gaps; both means 16.7 ms. The 233, 433 and 550 ms stalls remained.");

  for (const cycle of [[1000], [999.9, 1000, 1000.1]]) {
    const sustained = await replay({ prefix: frames(173, 16.7), cycle, index: true });
    assert.equal(gapsFor(sustained, "arrival").length, 10);
    assert.deepEqual(sustained.disturbances, ["frame gap", "pace changed"]);
    assert.equal(sustained.repeat, true);
    assert.ok(sustained.seconds >= 42);
    assert.ok(sustained.afterPaceChangeMs > 39000);
    assert.match(sustained.readings, /^Run 1 is unusable for performance comparison\. Repeat this run\./);
    assert.match(sustained.readings, /frame gap, pace changed, repeat run/);
    // Exercise the matrix warning and its row as well as the single-run headline.
    const matrix = report([...Array(9).fill(run5), sustained], true);
    assert.match(matrix.split("\n")[1], /^Run 10 is unusable for performance comparison/);
    assert.match(matrix, /^10\s*\t.*frame gap, pace changed, repeat run/m);
    console.log(`Radeon indexed run 1 shape (${cycle.join(", ")} ms): ${sustained.readings.split("\n")[0]}`);
  }

  const longGap = await replay({ prefix: [...frames(380, 100), 87000], cycle: [100] });
  assert.deepEqual(gapsFor(longGap, "mast"), [87000]);
  assert.equal(longGap.afterPaceChangeMs, 0);
  assert.equal(longGap.repeat, true);
  assert.match(longGap.readings, /^Run 1 is unusable for performance comparison/);
  console.log("Gap alone took most of the run: " + longGap.readings.split("\n")[0]);
}

try {
  await cleanReplays();
  await throttledReplays();
} finally {
  await browser.close();
}
