#!/usr/bin/env node
// Reads the pause as the live Rig first appears, in a page that is also loading,
// as docs/features/while-the-rig-loads.yml, `the-page-goes-on-answering`, asks.
// It opens an address of a served strict build in the machine's own Chrome, with
// an empty cache each time, and prints when the picture was painted, when the Rig
// was drawn behind it and when the picture had gone, and every time in between
// that the page could not answer.
//
//   node tests/site/first-appearance.mjs <address> [--runs 5] [--size 1920x1080]
//
// `--software` uses Playwright's own Chromium, drawn on the processor, to try the
// script where there is no Chrome. Its times decide nothing.
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const after = (flag, otherwise) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : otherwise);
const address = args[0];
if (!address?.startsWith("http")) throw Error("Give the address of a page of a served strict build");
const [width, height] = after("--size", "1920x1080").split("x").map(Number);
const browser = await chromium.launch(args.includes("--software")
  ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
  : { channel: "chrome", headless: false });

/** Notes the page's own times. It is put in before anything of the page runs. */
function watch() {
  const seen = (window.seen = { held: [], gaps: [] });
  new PerformanceObserver((list) => {
    for (const { startTime, duration } of list.getEntries()) seen.held.push([startTime, duration]);
  }).observe({ type: "longtask", buffered: true });
  new MutationObserver((_, watching) => {
    const picture = document.querySelector("[data-frame] img[data-frame-img]");
    if (!picture) return;
    picture.setAttribute("elementtiming", "picture");
    watching.disconnect();
  }).observe(document, { subtree: true, childList: true });
  new PerformanceObserver((list) => {
    for (const { renderTime } of list.getEntries()) seen.painted ??= renderTime;
  }).observe({ type: "element", buffered: true });
  addEventListener("rig:drawn", () => { seen.drawn = performance.now(); });
  // The first picture of the fade, and the first after it.
  let last = 0;
  (function look(now) {
    if (now - last > 50) seen.gaps.push([last, now - last]);
    last = now;
    const picture = document.querySelector("[data-frame] img[data-frame-img]");
    if (seen.drawn && picture) {
      const gone = getComputedStyle(picture).visibility === "hidden";
      if (gone) seen.gone ??= now;
    }
    requestAnimationFrame(look);
  })(0);
}

const ms = (value) => (value === undefined ? "—" : `${Math.round(value)} ms`);
const runs = [];
for (let run = 1; run <= Number(after("--runs", 5)); run++) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(watch);
  await page.goto(address);
  await page.waitForFunction(() => window.seen.gone, null, { timeout: 60_000 });
  const read = await page.evaluate(() => {
    const canvas = document.querySelector(".stage canvas"), gl = canvas.getContext("webgl2");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return { ...window.seen, buffer: `${canvas.width} × ${canvas.height}`, renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "not told", build: document.querySelector("meta[name=rig-build]").content };
  });
  await context.close();
  if (run === 1) console.log(`${address}\nBuild ${read.build} · window ${width} × ${height} · buffer ${read.buffer}\nRenderer: ${read.renderer}\n`);
  const during = (list) => list.filter(([at, long]) => at + long > read.painted && at < read.gone);
  const held = during(read.held);
  runs.push(Math.max(0, ...held.map(([, long]) => long)));
  console.log(`Run ${run}: picture painted at ${ms(read.painted)}, the Rig drawn behind it at ${ms(read.drawn)}, the picture gone at ${ms(read.gone)}`);
  console.log(`  held for ${held.map(([at, long]) => `${ms(long)} at ${ms(at)}`).join(", ") || "no longer than 50 ms"}`);
  console.log(`  longest time between two frames ${ms(Math.max(0, ...during(read.gaps).map(([, long]) => long)))}`);
}
await browser.close();
const sorted = runs.toSorted((a, b) => a - b);
console.log(`\nLongest hold in each run: ${runs.map(ms).join(", ")}. Median ${ms(sorted[Math.floor(sorted.length / 2)])}. The feature's limit is 200 ms, on a machine whose browser draws with a graphics card.`);
