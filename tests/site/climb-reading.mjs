#!/usr/bin/env node
// Climbs the front page of a served strict build by scrolling, from the ground to the
// masthead, in the machine's own Chrome, and prints the frame time between each two stops:
// the mean and the 95th percentile, with the build, the renderer and the buffer's size.
// docs/technical-designs/the-scene.yml, `budgets`, has the limits, 20 ms and 33.4 ms.
//
//   node tests/site/climb-reading.mjs <address> [--size 1920x1080] [--pace 1.2] [--runs 1] [--json file]
//
// `--pace` is the seconds that the scrolling takes from one stop to the next. The browser
// makes the scrolling itself, as it does of a wheel, so the page is climbed as a visitor
// climbs it. Leave the window in front and the mouse alone while it runs.
//
// `--software` uses Playwright's own Chromium, drawn on the processor, to try the script
// where there is no Chrome. Its times decide nothing.
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const after = (flag, otherwise) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : otherwise);
const address = args[0];
if (!address?.startsWith("http")) throw Error("Give the address of the front page of a served strict build");
const [width, height] = after("--size", "1920x1080").split("x").map(Number), pace = Number(after("--pace", 1.2)), software = args.includes("--software");
const browser = await chromium.launch(software
  ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
  : { channel: "chrome", headless: false });

/** The time from one picture of the Rig to the next, for as long as they come one after
 * another: a frame in which nothing was drawn starts anew. */
function watch() {
  const rig = document.querySelector("the-rig"), seen = (window.seen = { times: [], hidden: document.hidden });
  let drew = false, last = null;
  rig.addEventListener("rig:picture", () => { drew = true; });
  document.addEventListener("visibilitychange", () => { seen.hidden = true; });
  (function look(now) {
    // What was drawn since the last frame was asked for in that one.
    if (drew && last !== null) seen.times.push(now - last);
    last = drew ? now : null;
    drew = false;
    requestAnimationFrame(look);
  })(performance.now());
}
const arrived = (page, stop) => page.waitForFunction((stop) => {
  const { host, stage, state } = document.querySelector("the-rig");
  return stage.kind === "live" && host.picture.arrived && state.place.station === stop && scrollY === stop * innerHeight;
}, stop, { timeout: software ? 180_000 : 20_000 });

const sum = (times) => times.reduce((all, time) => all + time, 0);
const reading = (times) => ({ frames: times.length, mean: sum(times) / times.length, high: times.toSorted((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1], longest: Math.max(...times) });
const ms = (value) => `${value.toFixed(1)} ms`.padStart(9);
const runs = [];
let told = null;
for (let run = 1; run <= Number(after("--runs", 1)); run++) {
  const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage();
  await page.goto(address);
  await page.locator("body[data-climbs]").waitFor({ state: "attached", timeout: software ? 180_000 : 20_000 });
  // The page's own picture fades first, and the paint settles.
  await arrived(page, 0);
  await page.waitForTimeout(1500);
  told ??= await page.evaluate(() => {
    const canvas = document.querySelector(".stage canvas"), gl = canvas.getContext("webgl2"), info = gl.getExtension("WEBGL_debug_renderer_info");
    const { data } = document.querySelector("the-rig");
    return {
      build: document.querySelector("meta[name=rig-build]").content, buffer: `${canvas.width} × ${canvas.height}`, ratio: devicePixelRatio,
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "not told", browser: navigator.userAgent.match(/(?:Headless)?Chrome\/[\d.]+/)?.[0],
      order: document.querySelector("the-rig").routes.climb.map((address) => Object.values(data.places).find((place) => place.address === address).name),
    };
  });
  await page.evaluate(watch);
  const cdp = await context.newCDPSession(page), legs = [];
  for (let stop = 1; stop < told.order.length; stop++) {
    await page.evaluate(() => { window.seen.times.length = 0; });
    const far = stop * height - (await page.evaluate(() => scrollY));
    await cdp.send("Input.synthesizeScrollGesture", { x: width * 0.6, y: height * 0.4, yDistance: -far, speed: Math.round(far / pace), gestureSourceType: "mouse" });
    await arrived(page, stop).catch(async (error) => { throw Error(`The page did not come to rest at ${told.order[stop]}: it is at ${await page.evaluate(() => scrollY / innerHeight)}`, { cause: error }); });
    const { times, hidden } = await page.evaluate(() => ({ times: [...window.seen.times], hidden: window.seen.hidden }));
    if (hidden) throw Error("The window was hidden while it was read, and the times are of no use");
    if (times.length < 2) throw Error(`Fewer than two pictures were drawn on the way to ${told.order[stop]}`);
    legs.push(times);
  }
  await context.close();
  runs.push(legs);
}
await browser.close();

const { order, build, buffer, renderer, ratio } = told;
console.log(`${address}\nBuild ${build} · window ${width} × ${height} at ${ratio} · buffer ${buffer} · ${told.browser}\nRenderer: ${renderer}\n${pace} s of scrolling from each stop to the next, ${runs.length === 1 ? "climbed once" : `climbed ${runs.length} times`}\n`);
const names = Math.max(...order.slice(1).map((name, i) => `${order[i]} to ${name}`.length));
const table = order.slice(1).map((name, i) => ({ way: `${order[i]} to ${name}`, ...reading(runs.flatMap((legs) => legs[i])) }));
const whole = { way: "The whole climb", ...reading(runs.flat(2)) };
console.log(`${"".padEnd(names)}  frames       mean   95th pc.    longest`);
for (const { way, frames, mean, high, longest } of [...table, whole]) console.log(`${way.padEnd(names)}  ${String(frames).padStart(6)}  ${ms(mean)}  ${ms(high)}  ${ms(longest)}`);
if (software) console.log("\nDrawn on the processor: these times decide nothing.");
if (after("--json")) writeFileSync(after("--json"), JSON.stringify({ address, build, buffer, renderer, window: [width, height], ratio, pace, runs: runs.length, ways: table, whole }, null, 2) + "\n");
