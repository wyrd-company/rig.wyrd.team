import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";

const mode = process.argv[3] ?? "forced";
const queries = {
  forced: "bench=1&index=1&cap=0.1",
  slow: "bench=1&load=4",
  matrix: "bench=matrix&index=1",
};
assert.ok(Object.hasOwn(queries, mode), "Expected forced, slow or matrix.");
const url = new URL("/proof/?" + queries[mode], process.argv[2]);
const timeout = mode === "matrix" ? 720000 : 180000;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  protocolTimeout: timeout + 30000,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewport(mode === "forced"
    ? { width: 960, height: 610 }
    : { width: 1120, height: 700, deviceScaleFactor: 1.75 });
  const client = await page.createCDPSession();
  await client.send("Browser.grantPermissions", {
    origin: url.origin,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });
  await page.bringToFront();
  if (mode === "forced") {
    await page.evaluateOnNewDocument(() => {
      // Stall the main thread without changing the browser's frame timestamps.
      function stall(ms) {
        const end = performance.now() + ms;
        while (performance.now() < end) {}
      }
      const native = window.requestAnimationFrame.bind(window);
      let first = true, sawEvents = false, stalledAtMast = false;
      window.requestAnimationFrame = (callback) => native((now) => {
        callback(now);
        const root = document.querySelector("rig-proof");
        if (!root?.dataset.ready) return;
        if (first) {
          first = false;
          stall(3500);
        }
        if (root.dataset.view === "events") sawEvents = true;
        // The climb also passes the mast before the events phase.
        if (sawEvents && root.dataset.view === "mast" && !stalledAtMast) {
          stalledAtMast = true;
          stall(4000);
        }
      });
    });
  }
  await page.goto(url.href);
  await page.waitForSelector("[data-benchmark=complete]", { timeout });
  const run = await page.$eval("rig-proof", (el) => el.proofReadings.benchmark);
  assert.equal(run.runs.length, mode === "matrix" ? 10 : 1);
  for (const entry of run.runs) {
    assert.ok(entry.seconds >= 42);
    for (const phase of Object.values(entry.phases)) {
      assert.ok(phase.intervals > 0);
      assert.equal(phase.intervals, phase.indexed.intervals + phase.others.intervals);
    }
  }
  if (mode === "forced") {
    assert.ok(run.disturbances.includes("frame gap"));
    assert.ok(run.startupGaps.some((ms) => ms >= 3400));
    assert.ok(run.startupMs >= 3400);
    const mast = run.phases.mast;
    assert.ok(mast.gaps.some((ms) => ms >= 3900));
    for (const group of [mast, mast.indexed, mast.others])
      assert.ok(group.worst === null || group.worst < Math.min(...mast.gaps));
  } else if (mode === "slow") {
    assert.equal(run.load, 4);
    assert.deepEqual([run.buffer.width, run.buffer.height, run.buffer.deviceDpr], [1960, 1225, 1.75]);
    assert.equal(run.startupGaps.length, 0);
    assert.ok(!run.disturbances.includes("frame gap"));
    const phases = Object.values(run.phases);
    assert.ok(phases.every((p) => p.gaps.length === 0));
    assert.ok(phases.some((p) => p.worst > 1000), "No slow frame observed to exercise the regression.");
  }
  await page.click("button.copy");
  await page.waitForFunction(() =>
    document.querySelector(".copy-status").textContent === "Readings copied."
  );
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(copied, await page.$eval(".meter pre", (el) => el.textContent));
  assert.equal(copied, run.readings);
  if (mode === "forced") assert.match(copied, /Start-up gaps: [1-9]/);
  assert.deepEqual(errors, []);
  console.log(copied);
} finally {
  await browser.close();
}
