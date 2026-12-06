import assert from "node:assert/strict";
import puppeteer from "puppeteer-core";
import { writeFile } from "node:fs/promises";

const base = process.argv[2] ?? process.env.BASE ?? "http://127.0.0.1:4321",
  out = process.argv[3] ?? "design/proof";
const b = await puppeteer.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: [
    "--no-sandbox",
    "--ignore-certificate-errors",
    ...(process.env.SOFTWARE === "1"
      ? [
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
        ]
      : []),
  ],
});
const result = {},
  errors = [];
const address = (path) => {
  const url = new URL(path, base);
  if (process.env.INK) url.searchParams.set("ink", process.env.INK);
  return url.href;
};
const open = async (p, path) => {
  await p.goto(address(path), { waitUntil: "load" });
  await p.waitForSelector("[data-ready=true]");
};
const view = (p, key) =>
  p.waitForFunction(
    (k) => document.querySelector("rig-proof").dataset.view === k,
    {},
    key,
  );
// A callout stands beside its part and moves while the view eases back
// after a turn. Before a pointer acts on one, wait until it has stood still
// and uncovered for three readings in a row.
const settled = async (p, selector) => {
  let last = "",
    same = 0;
  for (let i = 0; i < 80 && same < 3; i++) {
    const now = await p
      .$eval(selector, (el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(
          r.x + r.width / 2,
          r.y + r.height / 2,
        );
        return el.contains(top) && getComputedStyle(el).visibility !== "hidden"
          ? [r.x, r.y, r.width, r.height].map(Math.round).join()
          : "";
      })
      .catch(() => "");
    same = now && now === last ? same + 1 : 0;
    last = now;
    await new Promise((done) => setTimeout(done, 250));
  }
  assert.ok(same >= 3, selector + " did not settle");
};
try {
  const p = await b.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.setViewport({ width: 960, height: 600 });
  await open(p, "/proof/?bench=1");
  assert.equal(await p.$eval("rig-proof", (el) => el.proofReadings.frame.buffer.width), 960);
  await p.setViewport({ width: 640, height: 600 });
  await p.waitForFunction(() => {
    const { benchmark, stage } = document.querySelector("rig-proof").dataset;
    return benchmark === "complete" || stage === "phone";
  }, { timeout: 120000 });
  const benchmark = await p.$eval("rig-proof", (el) => el.proofReadings?.benchmark);
  assert.ok(benchmark, "The live benchmark must publish its result after crossing the phone breakpoint");
  const [run] = benchmark.runs;
  assert.deepEqual(run.buffers.map(({ width, height }) => [width, height]), [[960, 600], [640, 600]]);
  assert.ok(run.disturbances.includes("resized"));
  assert.equal(run.repeat, true);
  await p.waitForSelector(".meter pre", { visible: true });
  assert.equal(await p.$eval(".meter pre", (el) => el.textContent), benchmark.readings);
  assert.match(benchmark.readings, /resized during measurement\. Repeat this run/);
  result.benchmark = "Crossing from 960 × 600 to 640 × 600 kept the repeat notice and both drawn sizes in the meter and export.";

  await p.setViewport({ width: 960, height: 600 });
  await open(p, "/proof/");
  await p.setViewport({ width: 640, height: 600 });
  await p.waitForSelector('rig-proof[data-stage="phone"][data-ready="true"]');

  await p.setViewport({ width: 1440, height: 900 });
  await open(p, "/proof/?view=ground");
  await p.mouse.move(810, 580);
  await p.mouse.wheel({ deltaY: 900 });
  await view(p, "legs");
  const oldY = await p.evaluate(() => scrollY);
  await p.focus(".labels [data-go=xolotl]");
  await p.keyboard.press("Enter");
  await view(p, "xolotl");
  assert.equal(new URL(p.url()).pathname, "/proof/parts/xolotl/");
  assert.equal(await p.evaluate(() => document.activeElement.id), "part-title");
  const liveCopy = await p.$eval("#xolotl-plate", (el) => el.innerText);
  await p.keyboard.press("Escape");
  await view(p, "legs");
  assert.equal(await p.evaluate(() => scrollY), oldY);
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.go),
    "xolotl",
  );
  await p.goForward();
  await view(p, "xolotl");
  await p.goBack();
  await view(p, "legs");
  result.keyboard =
    "Native wheel, Enter on Xolotl, selected address, heading focus, Escape, scroll restoration, trigger focus and browser Forward/Back passed.";
  await new Promise((r) => setTimeout(r, 1700));
  const tip = await p.evaluate(() => {
    const labels = [...document.querySelectorAll(".labels .callout")];
    const index = labels.findIndex((el) => el.dataset.go === "xolotl");
    const dot = document.querySelectorAll(".leaders circle")[index];
    return [Number(dot.getAttribute("cx")), Number(dot.getAttribute("cy"))];
  });
  await p.mouse.click(...tip);
  await view(p, "xolotl");
  await p.keyboard.press("Escape");
  await view(p, "legs");
  await p.focus(".field");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("ArrowLeft");
  await p.mouse.move(800, 310);
  await p.mouse.down();
  await p.mouse.move(865, 315, { steps: 6 });
  await p.mouse.up();
  await settled(p, ".labels [data-go=leg02]");
  await p.click(".labels [data-go=leg02]");
  await view(p, "leg02");
  await p.click(".place-actions [data-go=xolotl]");
  await view(p, "xolotl");
  await p.click("#xolotl-plate [data-close]");
  await view(p, "leg02");
  await p.click(".modes [data-go=events]");
  await view(p, "events");
  for (let i = 0; i < 5; i++) {
    await p.click('#event-panel [data-step="' + i + '"]');
    assert.equal(
      await p.$eval('#event-panel [data-step="' + i + '"]', (el) =>
        el.getAttribute("aria-current"),
      ),
      "true",
    );
  }
  await p.keyboard.press("m");
  await p.waitForSelector(".meter:not([hidden])");
  assert.match(
    await p.$eval(".meter pre", (e) => e.textContent),
    /95th percentile/,
  );
  await p.click(".quality input");
  await p.waitForFunction(
    () => document.querySelector("canvas").width === 2880,
  );
  await p.click(".quality input");
  await p.waitForFunction(
    () => document.querySelector("canvas").width === 1440,
  );
  await p.keyboard.press("Escape");
  await p.click(".modes [data-go=manifest]");
  await p.type("input[type=search]", "release");
  assert.equal(
    await p.$$eval(".index-group button:not([hidden])", (e) => e.length),
    1,
  );
  await p.click(".index-group [data-go=rack]");
  await view(p, "rack");
  result.pointer =
    "Clicked the painted Xolotl muzzle in the canvas, dispatched drag and arrow inputs, selected and restored leg 02, stepped the five stops, switched pixel density, filtered the manifest and opened the rack.";
  const phone = await b.newPage();
  phone.on("pageerror", (e) => errors.push(String(e)));
  await phone.setViewport({
    width: 390,
    height: 844,
    isMobile: true,
    hasTouch: true,
  });
  await open(phone, "/proof/?view=ground");
  await phone.tap(".altimeter [data-go=legs]");
  await view(phone, "legs");
  await settled(phone, ".labels [data-go=xolotl]");
  await phone.tap(".labels [data-go=xolotl]");
  await view(phone, "xolotl");
  await phone.tap("#xolotl-plate [data-close]");
  await view(phone, "legs");
  await phone.close();
  await p.bringToFront();
  result.touch =
    "Chromium emulated touch opened a level and part and returned through the plate. No physical touchscreen was used.";
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["phone", 390, 844],
  ]) {
    await p.setViewport({ width, height });
    await p.setJavaScriptEnabled(false);
    await p.goto(address("/proof/parts/xolotl/"));
    await p.waitForSelector("#xolotl-plate", { visible: true });
    assert.equal(
      await p.$eval("#xolotl-plate", (el) => el.innerText),
      liveCopy,
    );
    assert.ok(
      await p.$eval(
        ".poster img",
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );
    await p.screenshot({
      path: out + "/" + device + "/read-xolotl.webp",
      type: "webp",
      quality: 90,
    });
    await p.setJavaScriptEnabled(true);
    await p.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
    await open(p, "/proof/?view=events");
    await p.waitForSelector('#event-panel [data-step="4"][aria-current=true]');
    await p.click('#event-panel [data-step="1"]');
    await p.waitForSelector('#event-panel [data-step="1"][aria-current=true]');
    await p.screenshot({
      path: out + "/" + device + "/reduced-events.webp",
      type: "webp",
      quality: 90,
    });
    await p.emulateMediaFeatures([]);
    await open(p, "/proof/?view=ground");
    await p.click("#pause");
    await new Promise((r) => setTimeout(r, 1400));
    await p.screenshot({
      path: out + "/" + device + "/walk-on.webp",
      type: "webp",
      quality: 90,
    });
  }
  result.fallback =
    "Both viewports returned identical plate innerText with JavaScript disabled and a decoded still. Reduced-motion trace started fully lit and kept the chosen step.";
  const blocked = await b.newPage();
  await blocked.evaluateOnNewDocument(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl")
        ? null
        : original.call(this, kind, ...args);
    };
  });
  await blocked.goto(address("/proof/parts/xolotl/"));
  await blocked.waitForFunction(() =>
    document.querySelector(".drawing").textContent.includes("cannot draw"),
  );
  assert.equal(
    await blocked.$eval("#xolotl-plate", (el) => el.innerText),
    liveCopy,
  );
  result.webgl =
    "Forced WebGL context creation failure retained the same HTML plate and the still.";
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(result, null, 2));
  await writeFile(
    out + "/interaction-results.json",
    JSON.stringify(result, null, 2) + "\n",
  );
} finally {
  await b.close();
}
