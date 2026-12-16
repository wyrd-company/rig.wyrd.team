import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import { chromium } from "@playwright/test";
import { pace } from "../src/scene/pace.js";
import { shotKeys } from "../src/rig/shots.ts";

function run(cwd, ...args) {
  return spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
}

test("aliased output parents cannot overwrite or nest the two builds", t => {
  const dir = mkdtempSync(resolve("node_modules/.inspection-alias-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const outputs = join(dir, "outputs"), alias = join(dir, "output-alias");
  mkdirSync(outputs);
  symlinkSync(outputs, alias, "dir");
  const site = join(outputs, "site"), other = join(alias, "site");
  for (const [strict, proof] of [[site, other], [site, join(other, "nested")], [join(site, "nested"), other]]) {
    const build = run(".", "scripts/build.mjs", "--out", strict, "--inspect", proof);
    assert.equal(build.status, 1);
    assert.match(build.stderr, /outputs must be separate directories/);
    assert.deepEqual(readdirSync(outputs), []);
  }
});

test("replacing an output cannot remove a link used to reach the other build", t => {
  const dir = mkdtempSync(resolve("node_modules/.inspection-links-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const strict = join(dir, "strict"), sibling = join(dir, "sibling"), alias = join(dir, "alias");
  mkdirSync(strict);
  mkdirSync(sibling);
  symlinkSync(strict, alias, "dir");
  symlinkSync(sibling, join(strict, "saved"), "dir");
  const proof = join(alias, "saved", "inspection");
  for (const [out, inspect] of [[strict, proof], [proof, strict]]) {
    const build = run(".", "scripts/build.mjs", "--out", out, "--inspect", inspect);
    assert.equal(build.status, 1);
    assert.match(build.stderr, /outputs must be separate directories/);
    assert.deepEqual(readdirSync(strict), ["saved"]);
    assert.deepEqual(readdirSync(sibling), []);
  }
});

test("the strict site gates the separate inspection build", async t => {
  const dir = resolve("node_modules/.rigbuild/inspection-test");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const strict = join(dir, "strict"), proof = join(dir, "inspection");
  const args = ["scripts/build.mjs", "--out", strict, "--inspect", proof];
  const build = run(".", ...args);
  assert.equal(build.status, 0, build.stderr);
  const home = readFileSync(join(strict, "index.html"), "utf8");
  const revision = /name="rig-build" content="([^"]+)"/.exec(home)[1];
  assert.match(revision, /^[a-f0-9]{12,40}(-dirty)?$/);
  const page = readFileSync(join(proof, "proof/assembled/index.html"), "utf8");
  assert.ok(page.includes(`data-revision="${revision}"`));
  for (const flags of [[], ["--deploy"]]) {
    const check = run(".", "scripts/check-dist.mjs", proof, ...flags);
    assert.equal(check.status, 1);
    assert.match(check.stderr, /dist holds \d+ files under \/proof\//);
  }

  await t.test("built views, pace and benchmark", () => exercisePage(proof, revision));

  await t.test("a broken site link fails before the proof build", () => {
    const copy = mkdtempSync(join(tmpdir(), "broken-"));
    t.after(() => rmSync(copy, { recursive: true, force: true }));
    for (const path of ["frames.standins.json", "scripts", "src", "docs/foundation", "design/copy", "public", "astro.config.mjs", "package.json", "tsconfig.json"])
      cpSync(path, join(copy, path), { recursive: true });
    mkdirSync(join(copy, "node_modules"));
    for (const name of readdirSync("node_modules"))
      if (!name.startsWith(".") || name === ".bin") symlinkSync(resolve("node_modules", name), join(copy, "node_modules", name), "dir");
    const index = join(copy, "src/pages/index.astro");
    writeFileSync(index, readFileSync(index, "utf8").replace("</Page>", '<a href="/broken-inspection-link/">Broken</a></Page>'));
    const broken = run(copy, "scripts/build.mjs", "--inspect", "inspection");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /links to \/broken-inspection-link\/, which was not built/);
    assert.doesNotMatch(broken.stdout, /\(with proof\)/);
  });
});

async function exercisePage(proof, revision) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("http://localhost/**", route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ path: join(proof, path, path.endsWith("/") ? "index.html" : "") });
    });
    const address = "http://localhost/proof/assembled/";
    const view = page.locator("[data-view]");
    const line = page.locator("[data-line]");
    const choices = () => view.locator("option").evaluateAll(options => options.map(o => o.value).sort());
    await page.goto(address);
    await page.waitForSelector('[data-place="ground"]');
    assert.deepEqual(await choices(), shotKeys("desk").sort());
    assert.equal(await page.locator("small").innerText(), "Build " + revision);
    await page.locator("summary").click();
    assert.equal(await line.inputValue(), `?pace=${pace.shortest.toFixed(2)},${pace.longest.toFixed(2)},${pace.curve}`);
    await page.fill("[name=shortest]", "1.25");
    await page.fill("[name=longest]", "2.15");
    await page.selectOption("[name=curve]", "plate-exit");
    const query = await line.inputValue();
    assert.equal(query, "?pace=1.25,2.15,plate-exit");
    await page.goto(address + query);
    await page.waitForSelector('[data-place="ground"]');
    assert.equal(await line.inputValue(), query);
    for (const key of await choices()) {
      await view.selectOption(key);
      await page.waitForSelector(`[data-place="${key}"]`);
    }
    await page.setViewportSize({ width: 390, height: 720 });
    await page.waitForFunction(count => document.querySelector("[data-view]").options.length === count, shotKeys("phone").length);
    assert.deepEqual(await choices(), shotKeys("phone").sort());
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(address + "?pace=0.8,0.8,linear");
    await page.waitForSelector('[data-place="ground"]');
    const started = await page.evaluate(() => performance.now());
    await view.selectOption("legs");
    await page.waitForSelector('[data-place="legs"]');
    assert.ok(await page.evaluate(() => performance.now()) - started >= 780);
    await page.goto(address + "?bench=1");
    await page.waitForSelector('[data-benchmark="complete"]', { timeout: 180_000 });
    const result = await page.evaluate(() => window.rigBenchmark.runs[0]);
    assert.equal(result.revision, revision);
    assert.match(result.headline, /Fixed run, 30 s/);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
