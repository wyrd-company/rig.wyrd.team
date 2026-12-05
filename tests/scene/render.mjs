// Run against the checkout's Astro dev server. An optional output directory
// receives the same frames and fixes used by the assertions.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { chromium } from "@playwright/test";

const [origin = process.env.BASE ?? "http://localhost:4321", output] =
  process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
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
  const draw = (pose, width, height) =>
    page.evaluate(
      ({ pose, width, height }) => {
        stage.resize({
          width,
          height,
          clear: { left: 0, right: 0, top: 0, bottom: 0 },
        });
        const stats = stage.drawPose(pose);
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
        return { stats, fixes, read, gpu: stage.gpu };
      },
      { pose, width, height },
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
  await open();
  const close = {
    camera: "leg02",
    set: "desk",
    focus: { parts: ["leg-02-worker"] },
  };
  const baseline = await capture("leg02", close, 1920, 1200);
  assert.equal(baseline.fixes["fixture-pod"], undefined);
  for (const set of ["desk", "phone"]) {
    const [w, h] = set === "desk" ? [960, 600] : [390, 844];
    const legs = await capture(
      "legs-" + set,
      { camera: "legs", set, focus: { level: "legs-and-keel" } },
      w,
      h,
    );
    assert.ok(legs.fixes["leg-02-worker"]);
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
      "trowel-dish",
      "dagu",
    ].entries()) {
      const key = "events/" + (i + 1);
      assert.ok(events.fixes[key], key);
      if (events.fixes[key].seen === "seen")
        assert.equal(events.read[key].picked, slug);
    }
    assert.equal(events.fixes["events/2"].seen, "seen");
  }
  await open("?pod");
  const added = await capture("added-pod", close, 960, 600);
  assert.equal(added.fixes["fixture-pod"]?.seen, "seen");
  assert.equal(added.read["fixture-pod"].picked, "fixture-pod");
  assert.notDeepEqual(added.fixes["fixture-pod"], added.fixes.nats);
  const flight = await draw(
    {
      ...close,
      camera: { from: "leg02", to: "legs", t: 0.5 },
      stride: 0.4,
      apart: 1,
    },
    960,
    600,
  );
  assert.notDeepEqual(flight.fixes["fixture-pod"], added.fixes["fixture-pod"]);
  const repeated = await draw(close, 960, 600);
  assert.deepEqual(repeated.fixes, added.fixes);
  assert.deepEqual(errors, []);
  console.log(
    "Desk and phone legs and events, five indexed steps, deterministic poses and a new pod picked by its slug.",
    added.gpu,
  );
} finally {
  await browser.close();
}
