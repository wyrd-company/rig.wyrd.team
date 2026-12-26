// Steps the live Rig through its flights, the turn, the container's sequence
// and the pulse, and measures what is drawn. Run it by hand, before and after
// a change to the motion.
//
//   node tests/scene/live-motion.mjs --out before.json
//   node tests/scene/live-motion.mjs --out after.json --against before.json
//   node tests/scene/live-motion.mjs --site --against before.json
//
// It reads each pose, box and buffer cap on its way into src/scene/stage.js,
// which draws whatever it is given, so two runs that agree drew the same
// pictures. The page's clock is stepped, its random numbers are seeded and
// nothing is rasterised, so one build gives one set of figures. `--against`
// compares every value handed over with an earlier run and fails if one differs.
//
//   --live    leaves the page its own clock and draws it in real time. No
//             two runs draw at the same moments, so only the figures compare,
//             each to within the slowest frame of the two runs. Only this, or
//             an eye on the page, says that a move is right.
//   --site    does the same at the site's own addresses, through its links and
//             controls. The stage is given the inspection page's box, without
//             the page's plates, and what the page does beside the picture is
//             not measured. A run at the site and one at the inspection page
//             compare their figures. A phone's width has no live stage there, so
//             it has no resize.
//   --only    some of flights, turn, container, pulse and resize, with commas
//             between
//   --origin  a development server that is running, in place of one of its own
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import { dev } from "astro";

const { values: options } = parseArgs({ options: {
  live: { type: "boolean", default: false }, only: { type: "string", default: "flights,turn,container,pulse,resize" },
  site: { type: "boolean", default: false }, origin: { type: "string" }, out: { type: "string" }, against: { type: "string" },
} });
const { live, site } = options, FRAME = 1000 / 60;
// A software renderer in real time needs the smaller one. Both are a desk's.
const SIZE = live ? { width: 720, height: 450 } : { width: 960, height: 600 };

// Stands in for src/scene/stage.js and hands everything on to it.
const reader = `
  import * as real from "/src/scene/stage.js?read";
  import { cameraOrbit } from "/src/scene/camera.js";
  export const { standing } = real;
  export function createStage(canvas, parts, defs) {
    const stage = real.createStage(canvas, parts, defs), { drawPose, frame, resize } = stage;
    let box, cap;
    const boxed = value => { box = [value.width, value.height, ...Object.values(value.clear)]; };
    stage.frame = value => { boxed(value); return frame(value); };
    stage.resize = (value, limit, ...rest) => { boxed(value); cap = limit; return resize(value, limit, ...rest); };
    stage.drawPose = (pose, seconds, measure) => {
      const stats = drawPose(pose, seconds, measure);
      // The whole pose, with what the stage fills in. Its camera is read as
      // the orbit it makes, since a flight's is a blend of two.
      const { camera, ...handed } = { ...standing, ...pose };
      const o = cameraOrbit(defs.views, handed.set, camera, handed.yaw), { x, y, z } = o.target;
      rigMotion.draws.push({
        at: performance.now(), view: typeof camera === "string" ? camera : null,
        eye: [x + o.distance * Math.sin(o.az) * Math.cos(o.el), y + o.distance * Math.sin(o.el), z + o.distance * Math.cos(o.az) * Math.cos(o.el)],
        target: [x, y, z], fov: o.fov, far: o.far, focal: o.focal, box, cap,
        focusSeconds: seconds ?? null, pose: JSON.parse(JSON.stringify(handed)),
      });
      return stats;
    };
    return stage;
  }`;

/** Runs in the page before its scripts. */
function watch({ live }) {
  window.rigMotion = { draws: [], fades: [], pending: 0 };
  let seed = 1;
  window.reseed = () => { seed = 1; };
  Math.random = () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
  const { animate } = Element.prototype;
  Element.prototype.animate = function (...args) {
    if (this.matches("canvas.fade")) rigMotion.fades.push(performance.now());
    return animate.apply(this, args);
  };
  const request = window.requestAnimationFrame.bind(window);
  if (live) {
    window.requestAnimationFrame = callback => {
      rigMotion.pending++;
      return request(now => { rigMotion.pending--; callback(now); });
    };
    return;
  }
  for (const draw of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"])
    WebGL2RenderingContext.prototype[draw] = () => {};
  let now = 0, due = [];
  performance.now = () => now;
  window.requestAnimationFrame = callback => due.push(callback);
  /** Shows `frames` of `ms` each, or fewer where the page asks for no more. */
  window.advance = (ms, frames) => {
    for (let i = 0; i < frames && due.length; i++) {
      now += ms;
      const callbacks = due;
      due = [];
      for (const callback of callbacks) callback(now);
    }
    return due.length;
  };
}

const server = options.origin ? null : await dev({
  root: fileURLToPath(new URL("../../", import.meta.url)), server: { host: "127.0.0.1", port: 0 }, logLevel: "silent",
});
const origin = options.origin ?? "http://127.0.0.1:" + server.address.port;
const browser = await chromium.launch({
  executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

// What a visitor does on the page that shows the live Rig. A page with other
// controls needs these five and nothing else.
async function openPage() {
  const page = await browser.newPage({ viewport: SIZE }), errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.addInitScript(watch, { live });
  await page.route(url => url.pathname === "/src/scene/stage.js" && !url.searchParams.has("read"),
    route => route.fulfill({ contentType: "text/javascript", body: reader }));
  await page.goto(origin + "/proof/assembled/");
  // The opening picture is read back before the page asks for its first frame.
  await page.waitForFunction(live => rigMotion.draws.length && (live ? rigMotion.pending : advance(0, 0)), live, { timeout: 120_000, polling: 5 });
  return {
    page, errors,
    go: view => page.evaluate(view => {
      const select = document.querySelector("[data-view]");
      select.value = view;
      select.dispatchEvent(new Event("change"));
    }, view),
    key: async key => {
      await page.locator("canvas:not(.fade)").focus();
      await page.keyboard.press(key);
    },
    /** Drags by a share of the canvas in ten moves, and lets go. It ends near
     * the left side, clear of a list on the right. */
    drag: async share => {
      const to = 0.05, y = 60;
      await page.mouse.move(SIZE.width * (to + share), y);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(SIZE.width * (to + share * (1 - i / 10)), y);
        await run(FRAME / 1000);
      }
      await page.mouse.up();
    },
    play: () => page.evaluate(() => { reseed(); document.querySelector("[data-play]").click(); }),
    pick: step => page.evaluate(step => { reseed(); document.querySelector(`a[href='#step-${step}']`).click(); }, step),
  };
}

// The same visitor on the site's pages.
async function openSite() {
  const page = await browser.newPage({ viewport: SIZE }), errors = [];
  page.on("pageerror", error => errors.push(String(error)));
  await page.addInitScript(watch, { live });
  await page.route(url => url.pathname === "/src/scene/stage.js" && !url.searchParams.has("read"),
    route => route.fulfill({ contentType: "text/javascript", body: reader }));
  await page.goto(origin + "/");
  // The page's picture fades in real time, and the Rig is let go after it.
  const come = () => {
    if (!window.advance?.(1000 / 60, 5) && !window.rigMotion.pending) window.idle = (window.idle ?? 0) + 1;
    const rig = document.querySelector("the-rig[data-ready]"), picture = document.querySelector("[data-frame] > .still img[data-frame-img]");
    return !!rig && rig.host.picture.arrived && getComputedStyle(picture).visibility === "hidden" && window.idle > 20;
  };
  await page.waitForFunction(come, null, { timeout: 120_000, polling: 20 });
  await page.evaluate(({ width, height }) => {
    // A drag is counted in widths of the canvas, and the page keeps a scroll bar's.
    document.documentElement.style.cssText = "overflow: hidden; scrollbar-gutter: auto";
    const { host } = document.querySelector("the-rig");
    host.box = () => ({ width, height, clear: { top: 0, right: 0, bottom: 0, left: 0 } });
    host.resize();
  }, SIZE);
  return {
    page, errors,
    go: view => page.evaluate(async view => {
      const rig = document.querySelector("the-rig"), { shots } = rig.data;
      const address = Object.keys(shots).filter(at => shots[at].desk[0] === view)
        .sort((a, b) => b.includes("new-cabin") - a.includes("new-cabin"))[0];
      if (!address) throw Error("no address shows " + view);
      await rig.navigator.go(address);
    }, view),
    key: async key => {
      await page.evaluate(() => document.activeElement?.blur());
      await page.keyboard.press(key);
    },
    drag: async share => {
      const to = 0.025;
      // It takes hold of the picture where nothing stands over it.
      const y = await page.evaluate(x => {
        for (let y = 60; y < innerHeight; y += 10) if (document.elementFromPoint(x, y)?.matches(".stage canvas")) return y;
        throw Error("nowhere to take hold of the Rig at " + x);
      }, SIZE.width * (to + share));
      await page.mouse.move(SIZE.width * (to + share), y);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(SIZE.width * (to + share * (1 - i / 10)), y);
        await run(FRAME / 1000);
      }
      await page.mouse.up();
    },
    play: () => page.evaluate(() => { reseed(); document.querySelector("[data-play-steps]").click(); }),
    pick: step => page.evaluate(step => { reseed(); document.querySelector(`.steps a[href$='#step-${step}']`).click(); }, step),
  };
}

let page, errors, visitor;
const now = () => page.evaluate(() => performance.now());
/** Lets the page draw for `seconds`, or until it has nothing left to draw. */
async function run(seconds = 60, ms = FRAME) {
  if (live) {
    const ended = `rigMotion.pending === 0 || performance.now() >= ${await now() + seconds * 1000}`;
    return page.waitForFunction(ended, null, { timeout: 600_000, polling: 5 });
  }
  // In short runs, so that the page's own promises and the browser get a turn.
  for (let left = Math.round(seconds * 1000 / ms); left > 0; left -= 30)
    if (!await page.evaluate(([ms, frames]) => advance(ms, frames), [ms, Math.min(30, left)])) return;
}

const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const pairs = draws => draws.slice(1).map((draw, i) => [draws[i], draw]);
const round = (value, digits = 3) => value === null ? null : Number(value.toFixed(digits));
const trace = {}, readers = {};
function figuresOf({ draws, fades }, read) {
  // Where a picture is to fade, the old one is drawn again just before the new.
  const seen = draws.filter((draw, i) => draw.at !== draws[i + 1]?.at);
  return { draws: draws.length, slowestFrame: round(Math.max(seen[0].at, ...pairs(seen).map(([a, b]) => b.at - a.at)), 1), ...read({ draws: seen, fades }) };
}
/** Does something, waits for it to end, and measures what was drawn. */
async function measure(name, act, read) {
  const start = await now(), first = await page.evaluate(() => rigMotion.draws.length);
  await act();
  const { draws, fades } = await page.evaluate(([first, start]) => ({
    draws: rigMotion.draws.slice(first), fades: rigMotion.fades.filter(at => at >= start),
  }), [first, start]);
  assert.ok(draws.length, name + " drew nothing");
  assert.deepEqual(errors, []);
  trace[name] = { draws: draws.map(draw => ({ ...draw, at: draw.at - start })), fades: fades.map(at => at - start) };
  readers[name] = read;
  console.log(name.padEnd(44), JSON.stringify(figuresOf(trace[name], read)));
}

const flown = view => ({ draws }) => {
  const arrival = draws.find(draw => draw.view === view);
  assert.ok(arrival, "it reaches " + view);
  const steps = pairs(draws).filter(([, b]) => b.at <= arrival.at);
  return {
    seconds: round(arrival.at / 1000),
    metres: round(steps.reduce((sum, [a, b]) => sum + distance(a.eye, b.eye), 0)),
    fastest: round(Math.max(...steps.map(([a, b]) => distance(a.eye, b.eye) / (b.at - a.at) * 1000))),
  };
};
// A drag lasts as long as the hand does, so only a turn the page makes is timed.
const angle = ({ pose }) => round(pose.yaw * 180 / Math.PI);
const dragged = ({ draws }) => ({ from: angle(draws[0]), to: angle(draws.at(-1)) });
const turned = ({ draws }) => ({ ...dragged({ draws }), seconds: round((draws.find(draw => draw.pose.yaw === draws.at(-1).pose.yaw)).at / 1000) });
// Each has a page of its own, so it measures the same with or without the rest.
const parts = {};
parts.flights = async () => {
  const fly = (view, name = "flight to " + view) => measure(name, async () => { await visitor.go(view); await run(); }, flown(view));
  for (const view of ["legs", "cabins", "bench", "mast", "part-xolotl", "rack", "manifest", "ground"]) await fly(view);
  await fly("bench", "flight to bench, from the ground");
  await measure("redirected, bench to mast to Own", async () => {
    await visitor.go("mast"); await run(0.6); await visitor.go("Own"); await run();
  }, flown("Own"));
  await fly("bench", "flight to bench, from Own");
  await measure("retraced, bench to mast to bench", async () => {
    await visitor.go("mast"); await run(0.5); await visitor.go("bench"); await run();
  }, ({ draws }) => ({ ...flown("bench")({ draws }), furthest: round(Math.max(...draws.map(draw => distance(draw.eye, draws.at(-1).eye)))) }));
  if (!live) await measure("a frame of 700 ms in a flight to mast", async () => {
    await visitor.go("mast"); await run(0.3); await run(0.7, 700); await run();
  }, flown("mast"));
};
parts.turn = async () => {
  await visitor.go("legs");
  await run();
  await measure("a drag of half the width", async () => { await visitor.drag(0.5); await run(); }, dragged);
  await measure("a drag past the arc", async () => { await visitor.drag(0.9); await run(); }, dragged);
  await measure("an arrow key", async () => { await visitor.key("ArrowLeft"); await run(); }, turned);
  await measure("Escape", async () => { await visitor.key("Escape"); await run(); }, turned);
  await measure("a drag, then a flight to cabins", async () => {
    await visitor.drag(0.25); await run(FRAME / 1000); await visitor.go("cabins"); await run();
  }, ({ draws }) => {
    const flight = draws.slice(draws.findIndex(draw => !draw.view) - 1);
    return { ...dragged({ draws }), ...flown("cabins")({ draws: flight.map(draw => ({ ...draw, at: draw.at - flight[0].at })) }) };
  });
};
parts.container = async () => {
  // The sequence counts a tenth of a second at most for one frame, so on a
  // slow renderer it plays for longer than its seconds. These are its own.
  const counted = draws => {
    let at = 0;
    return draws.map((draw, i) => ({ ...draw, at: at += Math.min(100, draw.at - (draws[i - 1]?.at ?? 0)) }));
  };
  const played = ({ draws: drawn, fades }, draws = counted(drawn)) => ({
    seconds: round(draws.at(-1).at / 1000),
    ends: round(draws.at(-1).pose.container.step),
    // A pose at 3.4 is step 4 on its way.
    steps: draws.filter((draw, i) => Math.ceil(draw.pose.container.step) !== Math.ceil(draws[i - 1]?.pose.container.step))
      .map(({ at, pose }) => `${Math.ceil(pose.container.step)} at ${round(at / 1000)}`).join(", "),
    push: pairs(draws).filter(([{ pose: { container: a } }, { pose: { container: b } }]) => b.push > 0 && !a.push || b.push >= 1 && a.push < 1)
      .map(([, b]) => round(b.at / 1000)),
    fades: fades.map(at => round(at / 1000)),
    screens: new Set(draws.map(({ pose }) => String(pose.container.agents))).size,
    numbers: new Set(draws.map(({ pose }) => String(pose.container.keypad ?? "")).filter(Boolean)).size,
  });
  await visitor.go("cabins");
  await run();
  await measure("the container, from the cabins", async () => { await visitor.go("container-step-12"); await run(); },
    trace => ({ ...flown("container-step-12")(trace), besideTheList: trace.draws.at(-1).box[3] }));
  await measure("the twelve steps", async () => { await visitor.play(); await run(120); }, played);
  await measure("paused in step 3, and carried on", async () => {
    await visitor.play(); await run(4); await visitor.key("a"); await run(1); await visitor.play(); await run(2); await visitor.key("a"); await run();
  }, played);
  await measure("step 6, picked", async () => { await visitor.pick(6); await run(); }, played);
  await measure("step 7, the next, from a turned view", async () => {
    await visitor.drag(0.5); await run(); await visitor.pick(7); await run();
  }, trace => ({ ...played(trace), from: Math.max(...trace.draws.map(angle)), back: round(trace.draws.findLast(draw => draw.pose.yaw).at / 1000) }));
  await measure("step 11 at work for ten seconds", async () => {
    await page.evaluate(() => reseed()); await visitor.go("cabins"); await run(); await visitor.go("container-step-11"); await run(10);
  }, played);
  await measure("back to the cabins", async () => { await visitor.go("cabins"); await run(); }, trace => ({ ...played(trace), ...flown("cabins")(trace) }));
};
parts.pulse = async () => {
  const lit = ({ draws }) => {
    const launch = draws.findLast(({ pose }) => pose.pulse === 0), end = draws.find(({ pose }) => pose.pulse === 1);
    assert.ok(launch && end, "the pulse runs to its end");
    return { launched: round(launch.at / 1000), seconds: round((end.at - launch.at) / 1000),
      halfway: round((draws.find(({ pose }) => pose.pulse >= 0.5).at - launch.at) / 1000) };
  };
  await visitor.go("cabins");
  await run();
  for (const wire of ["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"])
    await measure("the pulse on " + wire, async () => { await visitor.go("wire-" + wire); await run(); }, lit);
  await measure("the pulse on ingress, turned on its way", async () => {
    await visitor.go("wire-ingress"); await run(2.4); await visitor.drag(0.3); await run();
  }, trace => ({ ...lit(trace), to: angle(trace.draws.at(-1)) }));
};
// Across a phone's width and back, which changes the camera and the page's list
// of steps under what plays.
parts.resize = async () => {
  const across = async width => {
    // The page has heard of it before the next picture is asked for.
    await page.evaluate(() => { window.resized = 0; addEventListener("resize", () => { resized++; }, { once: true }); });
    await page.setViewportSize({ ...SIZE, width });
    await page.waitForFunction(width => innerWidth === width && resized, width, { polling: 5 });
  };
  const shown = ({ draws }) => ({ steps: [...new Set(draws.map(({ pose }) => Math.ceil(pose.container.step)))], ends: round(draws.at(-1).pose.container.step),
    boxes: [...new Set(draws.map(({ box }) => box[0]))], sets: [...new Set(draws.map(({ pose }) => pose.set))] });
  await visitor.go("container-step-12");
  await run();
  await measure("narrowed and widened while it plays", async () => {
    await visitor.play(); await run(1); await across(600); await run(3); await across(SIZE.width); await run(120);
  }, shown);
  await measure("narrowed and widened while paused in step 3", async () => {
    await visitor.play(); await run(4); await visitor.key("a"); await run(1); await across(600); await run(1); await across(SIZE.width); await run(1); await visitor.play(); await run(120);
  }, shown);
  await measure("narrowed at a step, and in a flight from it", async () => {
    await across(600); await run(); await visitor.go("cabins"); await run(0.5); await across(SIZE.width); await run();
  }, shown);
};
for (const part of options.only.split(",")) {
  if (site && part === "resize") continue;
  ({ page, errors, ...visitor } = await (site ? openSite() : openPage()));
  await run();
  await parts[part]();
  await page.close();
}
await browser.close();
await server?.stop();

if (options.out) writeFileSync(options.out, JSON.stringify({ live, site, trace }));
if (options.against) {
  const before = JSON.parse(readFileSync(options.against, "utf8"));
  assert.equal(before.live, live, "both runs step the clock, or neither does");
  let values = 0, greatest = 0;
  function compare(a, b, path) {
    if (a !== null && typeof a === "object") {
      assert.deepEqual(Object.keys(b ?? {}), Object.keys(a), path);
      for (const key of Object.keys(a)) compare(a[key], b[key], path + "." + key);
      return;
    }
    values++;
    if (typeof a !== "number") return assert.equal(b, a, path);
    greatest = Math.max(greatest, Math.abs(a - b));
    assert.ok(Math.abs(a - b) < 1e-9, `${path} was ${a} and is ${b}`);
  }
  for (const name of Object.keys(trace)) {
    if (!live && site === !!before.site) { compare(before.trace[name], trace[name], name); continue; }
    const [was, is] = [before.trace[name], trace[name]].map(run => figuresOf(run, readers[name]));
    const slowest = Math.max(was.slowestFrame, is.slowestFrame) / 1000;
    if (!live) {
      // How often each page draws once nothing moves is its own, and only one has
      // a list over its canvas. Their clocks start at other moments, so what is
      // timed can fall on the picture beside it.
      for (const key of Object.keys(was)) {
        if (["draws", "slowestFrame", "besideTheList"].includes(key)) continue;
        const [a, b] = [was[key], is[key]].map(value => JSON.stringify(value));
        assert.equal(b.replace(/[\d.]+/g, ""), a.replace(/[\d.]+/g, ""), `${name}: ${key} was ${a} and is ${b}`);
        const numbers = b.match(/[\d.]+/g) ?? [];
        for (const [i, number] of (a.match(/[\d.]+/g) ?? []).entries()) {
          const apart = Math.abs(number - numbers[i]);
          values++;
          greatest = Math.max(greatest, apart);
          assert.ok(apart <= Math.max(FRAME / 1000 + 1e-3, number / 1000), `${name}: ${key} was ${a} and is ${b}`);
        }
      }
      continue;
    }
    for (const key of ["seconds", "halfway"]) if (key in is) {
      const apart = Math.abs(was[key] - is[key]);
      values++;
      greatest = Math.max(greatest, apart);
      assert.ok(apart <= slowest, `${name}: ${key} was ${was[key]} and is ${is[key]}, with frames of up to ${slowest} s`);
    }
  }
  console.log(live ? `${values} times agree, to ${greatest.toFixed(3)} s and to within a frame` : site !== !!before.site ? `${values} figures agree, each to within a frame or a thousandth. The greatest difference is ${greatest.toFixed(3)}` : `${values} values agree in ${Object.values(trace).reduce((sum, { draws }) => sum + draws.length, 0)} pictures. The greatest difference is ${greatest}`);
}
