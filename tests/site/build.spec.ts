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

test("check-dist holds a page and its style to 12 kB, and the two with their desk picture to 150", () => {
  const copy = join(root, "node_modules/.rigsite/dist-heavy");
  rmSync(copy, { recursive: true, force: true });
  cpSync(dist, copy, { recursive: true });
  const noise = randomBytes(20_000).toString("hex");
  const refused = () => spawnSync("node", [join(root, "scripts/check-dist.mjs"), copy], { encoding: "utf8" }).stderr;
  /** A page to weigh: its words are padded until it and its style come to `bytes`. */
  const open = (address: string) => {
    const file = join(copy, address, "index.html"), html = readFileSync(file, "utf8");
    const style = gzipSync(readFileSync(join(copy, /<link rel="stylesheet" href="([^"]+)"/.exec(html)![1]))).length;
    const picture = join(copy, /<source type="image\/avif" srcset="([^"]+)"/.exec(html)![1]);
    const pad = (bytes: number) => {
      const size = (n: number) => gzipSync(`${html}<!--${noise.slice(0, n)}-->`).length + style;
      let n = 0;
      while (size(n) < bytes) n += Math.max(1, Math.floor((bytes - size(n)) / 2));
      expect(size(n)).toBe(bytes);
      writeFileSync(file, `${html}<!--${noise.slice(0, n)}-->`);
    };
    return { picture, pad, restore: () => writeFileSync(file, html) };
  };

  // The page and its style, with the picture as it was built.
  const events = open("wires/events");
  events.pad(12_000);
  expect(refused()).toBe("");
  events.pad(12_001);
  expect(refused()).toBe("/wires/events/ is 12001 bytes with its style, over 12000\n");
  events.restore();

  // All three. Only step 11 may be heavy enough to pass 150 kB with a page and
  // a style, and a picture, that are each inside their own limits.
  const cabin = open("parts/trowel-unit");
  expect(cabin.picture).toContain("container-step-11.desk");
  cabin.pad(11_000);
  truncateSync(cabin.picture, 139_000);
  expect(refused()).toBe("");
  truncateSync(cabin.picture, 139_001);
  expect(refused()).toBe("/parts/trowel-unit/ is 150001 bytes with its style and its desk picture, over 150000\n");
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
