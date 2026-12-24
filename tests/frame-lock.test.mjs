// Run with installed frames and the pinned renderer: node --test tests/frame-lock.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { copyBuildFixture } from "./build-fixture.mjs";

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "rig-frames-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  copyBuildFixture(cwd);
  return cwd;
}

function movedCamera(t) {
  const cwd = fixture(t);
  const camera = join(cwd, "src/scene/views/cameras.scene.js");
  const before = readFileSync(camera, "utf8");
  const after = before.replace('phoneFromProof("ground", 83, [0.5, 0.46])',
    '{ ...phoneFromProof("ground", 83, [0.5, 0.46]), eye: [10, 2.5, -235] }');
  assert.notEqual(after, before);
  writeFileSync(camera, after);
  return cwd;
}

function run(cwd, command, ...args) {
  return spawnSync(command, args, { cwd, encoding: "utf8", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" } });
}

test("the frame check names changed inputs and ignores design prose", t => {
  const cwd = fixture(t);
  const design = join(cwd, "DESIGN.md");
  appendFileSync(design, "\nA note about a picture.\n");
  const check = () => run(cwd, process.execPath, "scripts/check-frames.mjs");
  const prose = check();
  assert.equal(prose.status, 0, prose.stderr);

  const changed = [
    "src/scene/levels/rigging/added.scene.js", "src/proof/places.js", "src/content/rig/parts.yml",
    "src/rig/shots.ts", "scripts/frames.mjs", "frames.toolchain.json",
  ];
  for (const path of changed) appendFileSync(join(cwd, path), "\n");
  writeFileSync(design, readFileSync(design, "utf8").replace("#1c1a30", "#1c1a31"));
  const result = check();
  assert.equal(result.status, 1);
  for (const path of ["DESIGN.md", ...changed]) assert.ok(result.stderr.includes(path), result.stderr);
});

test("moving a camera fails the strict build with the unchanged catalogue", t => {
  const cwd = movedCamera(t);
  const build = run(cwd, process.execPath, "scripts/build.mjs");
  assert.equal(build.status, 1, build.stderr);
  assert.match(build.stderr, /Stale frames.*Re-render.*src\/scene\/views\/cameras\.scene\.js/s);
  assert.doesNotMatch(build.stdout, /astro build/);
});

test("rendering the moved camera changes the picture and restores the strict build", t => {
  const cwd = movedCamera(t);
  const lock = () => JSON.parse(readFileSync(join(cwd, "frames.lock.json"), "utf8"));
  const ground = data => data.files.find(file => file.key === "ground" && file.set === "phone");
  const before = lock();
  for (const command of ["frames:render", "frames:install"]) {
    const result = run(cwd, "task", command);
    assert.equal(result.status, 0, result.stderr);
  }
  const after = lock();
  assert.notEqual(after.inputs, before.inputs);
  assert.notEqual(ground(after).picture, ground(before).picture);
  assert.notEqual(ground(after).record, ground(before).record);

  // A fresh lock cannot make the old catalogue pass, even with --frames.
  const old = run(cwd, process.execPath, "scripts/build.mjs", "--frames", resolve("public/frames"));
  assert.equal(old.status, 1, old.stderr);
  assert.match(old.stderr, /catalogue differs.*ground\.phone\.780/s);
  const build = run(cwd, process.execPath, "scripts/build.mjs");
  assert.equal(build.status, 0, build.stderr);
  assert.match(build.stdout, /✓ check-dist/);
  assert.ok(readFileSync(join(cwd, "dist/index.html"), "utf8").includes(ground(after).picture));
});
