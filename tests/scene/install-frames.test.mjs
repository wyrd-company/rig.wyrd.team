import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("a first install preserves the frozen fittings and each fallback across an interrupted install and retry", t => {
  const root = mkdtempSync(join(tmpdir(), "rig-install-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const stage = join(root, "stage"), installed = join(root, "frames");
  mkdirSync(stage);
  mkdirSync(installed);
  const key = "legs.desk.1920";
  const source = (tag, seen) => {
    const prefix = key + "." + tag;
    const entry = { file: prefix + ".avif", record: prefix + ".json", fallback: prefix + ".webp" };
    writeFileSync(join(stage, entry.fallback), tag);
    writeFileSync(join(stage, entry.file), tag);
    writeFileSync(join(stage, entry.record), JSON.stringify({ parts: { xolotl: [0.5, 0.5, seen] } }));
    return { [key]: entry };
  };
  const frozen = source("111111111111", 1), assembled = source("222222222222", 0);
  for (const name of Object.values(frozen[key])) copyFileSync(join(stage, name), join(installed, name));
  writeFileSync(join(installed, "index.json"), JSON.stringify(frozen));
  writeFileSync(join(stage, "proof-index.json"), JSON.stringify(frozen));
  writeFileSync(join(stage, "index.json"), JSON.stringify(assembled));
  const run = () => execFileSync(process.execPath, [fileURLToPath(new URL("../../scripts/install-frames.mjs", import.meta.url)), stage, installed], { stdio: "pipe" });
  unlinkSync(join(stage, assembled[key].file));
  assert.throws(run);
  assert.deepEqual(JSON.parse(readFileSync(join(installed, "index.json"))), frozen);
  writeFileSync(join(stage, assembled[key].file), "222222222222");
  for (let attempt = 0; attempt < 2; attempt++) {
    run();
    for (const [index, seen] of [["proof-index.json", 1], ["index.json", 0]]) {
      const entry = JSON.parse(readFileSync(join(installed, index)))[key];
      assert.equal(JSON.parse(readFileSync(join(installed, entry.record))).parts.xolotl[2], seen);
      assert.ok(readFileSync(join(installed, entry.file)).length);
      assert.ok(readFileSync(join(installed, entry.fallback)).length);
    }
  }
});
