import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";
import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { shotPose } from "../../../src/proof/shots.js";

const base = process.argv[2],
  dir = "design/proof/frames",
  files = "public/frames/";
const tool = JSON.parse(await readFile("frames.toolchain.json"));
const read = async (f) => JSON.parse(await readFile(f));
const json = (name, data) =>
  writeFile(dir + "/" + name + ".json", JSON.stringify(data, null, 2) + "\n");
const [a, b, index] = await Promise.all([
  read(dir + "/cold-a.json"),
  read(dir + "/cold-b.json"),
  read(files + "index.json"),
]);
const hash = (x) => createHash("sha256").update(x).digest("hex");
const differences = Object.keys({ ...a.hashes, ...b.hashes }).filter(
  (k) => a.hashes[k] !== b.hashes[k],
);
await json("hash-comparison", {
  firstSeconds: a.seconds,
  secondSeconds: b.seconds,
  firstFiles: Object.keys(a.hashes).length,
  secondFiles: Object.keys(b.hashes).length,
  differences,
});
const byteRows = a.sizes.filter((r) => r.set === "phone");
const csv = ["shot,width_px,webp_bytes,record_bytes,picture_over_150000"];
for (const r of byteRows)
  csv.push([r.key, r.width, r.picture, r.record, r.picture > 150000].join(","));
await writeFile(dir + "/bytes.csv", csv.join("\n") + "\n");
const report = {};
for (const width of [780, 1170]) {
  const rows = byteRows.filter((r) => r.width === width);
  report[width] = {
    pictures: rows.length,
    total: rows.reduce((s, r) => s + r.picture, 0),
    largest: Math.max(...rows.map((r) => r.picture)),
    over: rows.filter((r) => r.picture > 150000).map((r) => r.key),
  };
}
report.flight = {
  bytes: (await readFile(files + index.flight)).length,
  candidateLimit: 200000,
};
await json("byte-summary", report);
const bench = await read(files + index["bench.phone.780"].record);
await json("workbench-record", bench);
let dots = [],
  seen = 0,
  covered = 0,
  off = 0;
for (const [key, [x, y, v]] of Object.entries(bench.parts)) {
  if (x < 0 || x >= 1 || y < 0 || y >= 1) {
    off++;
    continue;
  }
  if (v) seen++;
  else covered++;
  const cx = +(x * bench.width).toFixed(2),
    cy = +(y * bench.height).toFixed(2);
  dots.push("fill '"+(v?"#00f2ac":"#ff739b")+"' circle "+cx+","+cy+" "+(cx+6)+","+cy);
}
const scratch = await mkdtemp(join(tmpdir(), "rig-evidence-"));
try {
  execFileSync("magick", [
    files + bench.file,
    "-stroke","#171927","-strokewidth","1.6","-draw",dots.join("\n"),"-stroke","none",
    "-gravity",
    "northwest",
    "-font",
    execFileSync("fc-match", ["-f", "%{file}", "sans-serif"], {
      encoding: "utf8",
    }),
    "-pointsize",
    "21",
    "-fill",
    "#f6ecd4",
    "-undercolor",
    "#1c1a30",
    "-annotate",
    "+12+12",
    "Workbench   •   green seen " +
      seen +
      "   pink covered " +
      covered +
      "   outside " +
      off,
    "-quality",
    "95",
    dir + "/workbench-record.webp",
  ]);
  const pics = Object.entries(index)
    .filter(([k]) => k.endsWith(".phone.780"))
    .map(([, v]) => files + v.file);
  execFileSync("magick", [
    "montage",
    ...pics,
    "-thumbnail",
    "135x292",
    "-geometry",
    "+2+2",
    "-tile",
    "7x5",
    "-quality",
    "91",
    dir + "/phone-set.webp",
  ]);
  execFileSync("magick", [
    files + "cabins-bench-third.png",
    "-resize",
    "390x844",
    "-quality",
    "93",
    dir + "/one-third.webp",
  ]);
  const browser = await puppeteer.launch({
    executablePath: join(
      homedir(),
      ".agent-browser/browsers",
      tool.browserDirectory,
      "chrome",
    ),
    args: tool.flags,
  });
  try {
    const poses = [];
    for (const key of [
      ...Array.from({ length: 5 }, (_, i) => "cabin-step-" + (i + 1)),
      "third",
    ]) {
      const ctx = await browser.createBrowserContext(),
        p = await ctx.newPage();
      await p.goto(base + "/proof/render/");
      await p.waitForFunction(() => window.capture);
      const pose = shotPose(key === "third" ? "cabins" : key);
      if (key === "third")
        pose.camera = { from: "cabins", to: "bench", t: 1 / 3 };
      const data = await p.evaluate(
        (pose) => window.capture(pose, 780, 1688),
        pose,
      );
      const png = Buffer.from(data.pixels, "base64");
      const path = join(scratch, "single.png");
      await writeFile(path, png);
      const compare =
        key === "third"
          ? png
          : execFileSync("cwebp", [...tool.webp, "-o", "-", "--", path]);
      const expected =
        key === "third"
          ? "cabins-bench-third.png"
          : index[key + ".phone.780"].file;
      const record =
        key === "third"
          ? null
          : await read(files + index[key + ".phone.780"].record);
      poses.push({
        key,
        firstDrawInFreshDocument: true,
        picture: expected,
        sha256: hash(compare),
        agrees: hash(compare) === a.hashes[expected],
        partsAgree: record
          ? JSON.stringify(record.parts) === JSON.stringify(data.parts)
          : null,
      });
      await ctx.close();
    }
    await json("cold-poses", poses);
    assert.ok(poses.every((v) => v.agrees && v.partsAgree !== false));
  } finally {
    await browser.close();
  }
} finally {
  await rm(scratch, { recursive: true, force: true });
}
assert.deepEqual(differences, []);
