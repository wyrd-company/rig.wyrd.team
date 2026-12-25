// Pass --serve to start an isolated dev server, or pass an origin. An optional output directory
// receives the same frames and fixes used by the assertions.
import assert from "node:assert/strict";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { dev } from "astro";
import { captureWires } from "./wires.browser.mjs";
import { chromium } from "@playwright/test";

const [address = process.env.BASE ?? "http://localhost:4321", output] =
  process.argv.slice(2);
const server = address === "--serve"
  ? await dev({ root: fileURLToPath(new URL("../../", import.meta.url)), server: { host: "127.0.0.1", port: 0 }, logLevel: "silent" })
  : null;
const origin = server ? "http://127.0.0.1:" + server.address.port : address;
let browser;
const errors = [];
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.route("**/tests/scene/parts.json", (route) =>
    route.fulfill({ json: readSceneParts() }),
  );
  await page.route("**/tests/scene/slice.html*", (route) =>
    route.fulfill({
      contentType: "text/html",
      path: fileURLToPath(new URL("./slice.html", import.meta.url)),
    }),
  );
  const open = async (query = "") => {
    await page.goto(new URL("/tests/scene/slice.html" + query, origin).href);
    await page
      .waitForFunction(() => window.stage, null, { timeout: 20000 })
      .catch((err) => {
        throw Error(errors.join("\n") || err.message);
      });
  };
  // The pixels of a patch, [x, y, width, height] from the top left, are read in
  // the same task as the draw. The top left corner is clear sky at the ground stop.
  const draw = (pose, width, height, patch = [0, 0, 2, 2]) =>
    page.evaluate(
      async ({ pose, width, height, patch: [x, y, w, h] }) => {
        // Level surveys need to see behind the subject, even on phones.
        // Draw a fixed test orbit without changing the visitor's yaw limits.
        if (pose.yaw) {
          const { scene } = await import("/src/scene/index.js");
          const { cameraOrbit } = await import("/src/scene/camera.js");
          const orbit = cameraOrbit(scene.views, pose.set, pose.camera);
          orbit.az += pose.yaw;
          pose.camera = { from: orbit, to: orbit, t: 0 };
          pose.yaw = 0;
        }
        stage.resize({
          width,
          height,
          clear: { left: 0, right: 0, top: 0, bottom: 0 },
        });
        const stats = stage.drawPose(pose);
        const gl = document.querySelector("canvas").getContext("webgl2"), rgba = new Uint8Array(w * h * 4);
        gl.readPixels(x, gl.drawingBufferHeight - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        const fixes = stage.fixAll();
        const read = Object.fromEntries(
          Object.entries(fixes).map(([name, p]) => [
            name,
            {
              where: stage.where(name),
              picked: stage.partAt(p.x, p.y),
            },
          ]),
        );
        return { stats, fixes, read, gpu: stage.gpu, pixels: [...rgba] };
      },
      { pose, width, height, patch },
    );
  if (output) await mkdir(output, { recursive: true });
  async function capture(name, pose, width, height) {
    await page.setViewportSize({ width, height });
    const result = await draw(pose, width, height);
    assert.ok(
      result.stats.lines > 0 &&
        result.stats.passes.shadow.calls >=
          (pose.ground === "blueprint" ? 0 : 1),
    );
    for (const [slug, fix] of Object.entries(result.fixes))
      assert.deepEqual(result.read[slug].where, fix);
    if (output) {
      await page
        .locator("canvas")
        .screenshot({ path: join(output, name + ".png") });
      await writeFile(
        join(output, name + ".json"),
        JSON.stringify(result, null, 2),
      );
    }
    return result;
  }
  await open("?telemetry");
  // Behind the scene the mesas' level steps and their roll changes sign at the
  // same bearing. The sky over that edge is one flat run, with no streak.
  const { pixels: over } = await draw({ camera: "part-xolotl", set: "desk", focus: { parts: ["xolotl"] } }, 1920, 1200, [1170, 918, 20, 1]);
  for (let i = 4; i < over.length; i++) assert.ok(Math.abs(over[i] - over[i - 4]) <= 1, "a streak over the mesas at x " + (1170 + (i >> 2)));
  for (const set of ["desk", "phone"]) {
    const [w, h] = set === "desk" ? [960, 600] : [390, 844];
    const legs = await capture(
      "legs-" + set,
      { camera: "legs", set, focus: { level: "legs-and-keel" } },
      w,
      h,
    );
    assert.ok(legs.fixes["leg-02-worker"]);
    const day = await capture("ground-" + set, { camera: "ground", set }, w, h);
    const night = await capture("ground-night-" + set, { camera: "ground", set, ground: "night" }, w, h);
    assert.deepEqual(night.fixes, day.fixes);
    const light = ({ pixels }) => pixels.reduce((sum, value, i) => i % 4 === 3 ? sum : sum + value, 0);
    assert.ok(light(night) < light(day) / 2, `the sky at night on ${set}: ${light(night)} against ${light(day)} by day`);
    const events = await capture(
      "events-" + set,
      {
        camera: "events",
        set,
        focus: { wire: "events", step: 2 },
        ground: "blueprint",
        pulse: 0.55,
      },
      w,
      h,
    );
    for (const [i, slug] of [
      "horizon-github",
      "trowel-pod",
      "nats-trunk",
      "trowel-unit",
      "dagu",
    ].entries()) {
      const key = "events/" + (i + 1);
      assert.ok(events.fixes[key], key);
      if (events.fixes[key].seen === "seen")
        assert.equal(events.read[key].picked, slug);
    }
    assert.equal(events.fixes["events/2"].seen, "seen");
  }
  const waiting = await draw({ camera: "events", focus: { wire: "telemetry", step: 1 } }, 960, 600);
  assert.ok(waiting.stats.lines > 0);
  assert.equal(waiting.fixes["telemetry/1"], undefined);

  function expectPick(result, slug) {
    assert.equal(result.read[slug]?.where.seen, "seen", slug);
    assert.equal(result.read[slug].picked, slug, slug);
  }

  await open("?line");
  const linePose = { camera: "line", focus: { parts: ["registry-line"] } };
  const closed = await capture("registry-line-closed", linePose, 960, 600);
  const opened = await capture("registry-line-open", { ...linePose, container: { step: 11 } }, 960, 600);
  for (const result of [closed, opened]) expectPick(result, "registry-line");
  assert.ok(opened.fixes["registry-line"].y < closed.fixes["registry-line"].y);
  assert.deepEqual(opened.fixes["horizon-registry"], closed.fixes["horizon-registry"]);
  assert.deepEqual((await draw(linePose, 960, 600)).fixes, closed.fixes);
  await open("?line&no-light");
  assert.equal((await draw(linePose, 960, 600)).fixes["registry-line"], undefined);
  await open("?default-cabin");
  const unfinished = await draw(linePose, 960, 600);
  assert.equal(unfinished.fixes["registry-line"], undefined);
  expectPick(unfinished, "new-cabin");
  expectPick(unfinished, "horizon-registry");
  await open("?missing-roof-alias");
  expectPick(await draw(linePose, 960, 600), "registry-line");

  const views = await page.evaluate(async parts => {
    const { measureCloseViews } = await import("/src/scene/views/close-views.browser.mjs");
    return measureCloseViews(parts);
  }, readSceneParts());
  for (const row of views) console.log(JSON.stringify(row));
  assert.ok(views.some(row => row.status === "passed"), "no registered close view passed");
  assert.deepEqual(views.filter(row => row.status === "failed"), [], "close-view framing or sightline failures");
  await open();
  await captureWires(capture);

  const levels = new URL("../../src/scene/levels/", import.meta.url);
  const files = (await readdir(levels, { recursive: true })).filter(f => f.endsWith(".browser.mjs")).sort();
  for (const file of files) {
    await open();
    const { default: verify } = await import(new URL(file, levels));
    await verify({ page, parts: readSceneParts(), open, capture, draw, expectPick });
    console.log("Passed " + file);
  }
  assert.deepEqual(errors, []);
  console.log("Both events views, the pending telemetry route and the pickable registry line passed.");
} finally {
  try {
    await browser?.close();
  } finally {
    await server?.stop();
  }
}
