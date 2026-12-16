import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";

function run(cwd, ...args) {
  return spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
}

test("the strict site gates the separate inspection build", async t => {
  const dir = mkdtempSync(resolve("node_modules/.inspection-"));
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
