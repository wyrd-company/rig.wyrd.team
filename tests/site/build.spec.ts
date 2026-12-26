// Question 4: does `pnpm build` produce a dist that holds the site's
// addresses and nothing else, with its links and anchors checked and the
// proof and the spike left out? Reads the suite's own build, made by
// scripts/build.mjs, and asks check-dist to refuse a dist that holds the
// spike. Node only; runs once, in the phone project.
import { test, expect } from "@playwright/test";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { siteDist as dist } from "./helpers.ts";

const root = process.cwd();

test("the build's dist holds the 196 addresses, the 404 page and nothing from the proof or the spike", () => {
  const out = join(root, "tests/results/dist.json");
  execFileSync("node", [join(root, "scripts/check-dist.mjs"), dist, "--json", out], { stdio: "pipe" });
  const report = JSON.parse(readFileSync(out, "utf8"));
  expect(report.failures).toEqual([]);
  expect(report.pages).toBe(196);
  expect(report.links).toBeGreaterThan(2000);
  const files = execFileSync("find", [dist, "-type", "f"], { encoding: "utf8" }).split("\n").filter(Boolean);
  expect(files.filter((f: string) => /\/(proof|spike|storyboards)\//.test(f))).toEqual([]);
});

test("check-dist refuses a dist that holds the spike, a broken anchor or a dirty build in a deployment", () => {
  const copy = join(root, "node_modules/.rigsite/dist-tampered");
  rmSync(copy, { recursive: true, force: true });
  cpSync(dist, copy, { recursive: true });
  mkdirSync(join(copy, "spike"), { recursive: true });
  writeFileSync(join(copy, "spike/index.html"), "<!doctype html><title>spike</title>");
  const page = join(copy, "parts/nats/index.html");
  writeFileSync(page, readFileSync(page, "utf8").replace('href="/levels/legs-and-keel/"', 'href="/levels/legs-and-keel/#no-such-id"'));
  // A build from a checkout with changes, whatever the checkout this suite
  // runs in: the build's identity is marked as it would be.
  const home = join(copy, "index.html");
  writeFileSync(home, readFileSync(home, "utf8").replace(/(<meta name="rig-build" content=")([^"-]+)(-dirty)?"/, '$1$2-dirty"'));
  const run = spawnSync("node", [join(root, "scripts/check-dist.mjs"), copy, "--deploy"], { encoding: "utf8" });
  expect(run.status).toBe(1);
  expect(run.stderr).toContain("dist holds 1 files under /spike/, the spike's: spike/index.html");
  expect(run.stderr).toContain("has no id no-such-id");
  expect(run.stderr).toMatch(/is not from a clean checkout/);
  rmSync(copy, { recursive: true, force: true });
});

test("check-dist holds a page, its style and its desk picture to 150 kB together", () => {
  const copy = join(root, "node_modules/.rigsite/dist-heavy");
  rmSync(copy, { recursive: true, force: true });
  cpSync(dist, copy, { recursive: true });
  const html = readFileSync(join(copy, "levels/workbench/index.html"), "utf8");
  const picture = join(copy, /<source type="image\/avif" srcset="([^"]+)"/.exec(html)![1]);
  const style = join(copy, /<link rel="stylesheet" href="([^"]+)"/.exec(html)![1]);
  // A heavier style leaves the picture less than its own limit.
  writeFileSync(style, `${readFileSync(style, "utf8")}/*${randomBytes(6000).toString("hex")}*/`);
  const room = 150_000 - gzipSync(html).length - gzipSync(readFileSync(style)).length;
  expect(room).toBeLessThan(138_000);
  const check = () => spawnSync("node", [join(root, "scripts/check-dist.mjs"), copy], { encoding: "utf8" });
  truncateSync(picture, room);
  expect(check().stderr).toBe("");
  truncateSync(picture, room + 1);
  const over = check();
  expect(over.status).toBe(1);
  expect(over.stderr).toBe("/levels/workbench/ is 150001 bytes with its style and its desk picture, over 150000\n");
  rmSync(copy, { recursive: true, force: true });
});

test("requested proof and spike routes build before the deployment check rejects them", () => {
  test.setTimeout(120_000);
  const out = join(root, "node_modules/.rigsite/dist-with-spike");
  const run = spawnSync("node", [join(root, "scripts/build.mjs"), "--with", "proof,spike", "--out", out], { encoding: "utf8" });
  expect(run.status).toBe(1);
  expect(run.stderr).toMatch(/dist holds \d+ files under \/spike\/, the spike's/);
  expect(run.stderr).toMatch(/dist holds \d+ files under \/proof\/, the proof's/);
  expect(readFileSync(join(out, "proof/index.html"), "utf8")).toContain("xolotl-plate");
  rmSync(out, { recursive: true, force: true });
});
