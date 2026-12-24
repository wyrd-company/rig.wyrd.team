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

function edit(cwd, path, from, to) {
  const before = readFileSync(join(cwd, path), "utf8");
  const after = before.replace(from, to);
  assert.notEqual(after, before, path);
  writeFileSync(join(cwd, path), after);
}

function movedCamera(t) {
  const cwd = fixture(t);
  edit(cwd, "src/scene/views/cameras.scene.js", 'phoneFromProof("ground", 83, [0.5, 0.46])',
    '{ ...phoneFromProof("ground", 83, [0.5, 0.46]), eye: [10, 2.5, -235] }');
  return cwd;
}

function run(cwd, command, ...args) {
  return spawnSync(command, args, { cwd, encoding: "utf8", env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" } });
}

test("copy, design metadata and the proof viewer leave the captured scene unchanged", t => {
  const cwd = fixture(t);
  edit(cwd, "design/copy/copy.yml", "Core services role running Swarm", "Core services running Swarm");
  const copy = run(cwd, process.execPath, "scripts/copy-to-collections.mjs");
  assert.equal(copy.status, 0, copy.stderr);
  assert.ok(readFileSync(join(cwd, "src/content/rig/parts.yml"), "utf8").includes("Core services running Swarm"));
  edit(cwd, "DESIGN.md", "description:", "description: Revised");
  appendFileSync(join(cwd, "DESIGN.md"), "\nA note about a picture.\n");
  appendFileSync(join(cwd, "src/proof/frames-stage.js"), "\n// Viewer only.\n");
  const build = run(cwd, process.execPath, "scripts/build.mjs");
  assert.equal(build.status, 0, build.stderr);
});

test("a stale generated palette blocks the build and capture until it matches the design", t => {
  const cwd = fixture(t);
  const primary = 'primary: "#1c1a30"', red = 'primary: "#f10000"';
  edit(cwd, "DESIGN.md", primary, red);
  for (const command of ["build", "frames"]) {
    const result = run(cwd, process.execPath, `scripts/${command}.mjs`);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Palette mismatch.*src\/proof\/tokens\.js.*DESIGN\.md/);
  }
  edit(cwd, "src/proof/tokens.js", primary, red);
  const stale = run(cwd, process.execPath, "scripts/check-frames.mjs");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /Stale frames.*DESIGN\.md.*src\/proof\/tokens\.js/s);
});

test("the frame check names drawing inputs, including a new scene installer", t => {
  const cwd = fixture(t);
  const changed = [
    "src/scene/levels/rigging/added.scene.js", "src/proof/places.js", "src/proof/primitives.js",
    "src/rig/shots.ts", "scripts/frames.mjs", "frames.toolchain.json",
  ];
  for (const path of changed) appendFileSync(join(cwd, path), "\n");
  edit(cwd, "src/content/rig/parts.yml", "name: Leg 01", "name: First leg");
  const result = run(cwd, process.execPath, "scripts/check-frames.mjs");
  assert.equal(result.status, 1);
  for (const path of ["src/content/rig/parts.yml", ...changed]) assert.ok(result.stderr.includes(path), result.stderr);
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
