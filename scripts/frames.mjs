// On a fresh checkout, copy the frozen proof build's frames/ directory to public/frames/.
// Run task frames:render and review both sets in .astro/frames.
// The active index keeps alternate widths and flight only when the old records pass the content check.
// Run task frames:install to publish the reviewed catalogue, preserve the frozen proof index and update frames.lock.json.
// Run pnpm build and commit the lock.

import { build } from "astro";
import { checkPictureLimits, encodeFallback, encodeFrame, LIMITS } from "./encode-frame.mjs";
import { frameInputs } from "./frame-lock.mjs";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { parseArgs, promisify } from "node:util";
import {
  readFile,
  readdir,
  writeFile,
  mkdir,
  mkdtemp,
  rm,
  symlink,
  copyFile,
  rename,
} from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, join, extname } from "node:path";
import { homedir, tmpdir } from "node:os";
import { performance } from "node:perf_hooks";
import { readSceneParts } from "../src/scene/parts.node.js";
import { registry } from "../src/scene/registry.js";
import { inspectRoutes } from "../src/scene/routes.js";
import { sceneDefinitions } from "../src/scene/discover.node.js";
import { shotPose } from "../src/scene/shot-pose.js";
import { refits } from "../src/scene/views/refit-focal.js";
import { WIDTH } from "../src/rig/shots.ts";

const candidateDirectory = ".astro/frames";
const { values: options } = parseArgs({
  options: {
    out: { type: "string", default: candidateDirectory },
    evidence: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});
if (options.help) {
  console.log("Usage: node scripts/frames.mjs [--out directory] [--evidence report.json]");
  console.log(`Render both candidate frame sets in ${candidateDirectory}/ by default.`);
  console.log("Exit 1 on a failed capture, toolchain check or byte limit.");
  console.log("Example: node scripts/frames.mjs --evidence sizes.json");
  process.exit(0);
}

const inputs = frameInputs();
const definitions = await sceneDefinitions();
const partsList = readSceneParts();
// Cables draws every ready route, even when the camera clips all its fittings.
const { ready } = inspectRoutes(definitions, registry(partsList, definitions));
const drawnWires = [...ready.keys()];
// A rising sheet refits these stills around their named subjects, not the camera's focal point.
const refit = refits(definitions, partsList);
// Read the scene's inventory as soon as it exists. On the initial legs
// slice the site still owns the table of close views.
const sceneInventory = new URL("../src/scene/views/close-views.ts", import.meta.url);
const { CLOSE_VIEWS } = await import(existsSync(sceneInventory) ? sceneInventory.href : "../src/rig/close-views.ts");
function* shots(set) {
  const close = new Map(Object.entries(CLOSE_VIEWS[set]).map(([part, key]) => [key, part]));
  const allClose = new Set(Object.values(CLOSE_VIEWS).flatMap(Object.values));
  for (const [camera, view] of definitions.views) {
    if (!view[set]) continue;
    // The contract slice calls its events camera by the route name. Use
    // the shot key for the record and prefer that camera when both exist.
    const key = definitions.routes.has(camera) ? "wire-" + camera : camera;
    if (camera !== key && definitions.views.has(key)) continue;
    if (allClose.has(key) && !close.has(key)) continue;
    yield { key, pose: shotPose(key, camera, set, close.get(key), definitions, partsList) };
  }
}

const config = JSON.parse(await readFile("frames.toolchain.json"));
const run = promisify(execFile);
const hash = (data) => createHash("sha256").update(data).digest("hex");
const chrome =
  process.env.CHROME ||
  join(homedir(), ".agent-browser/browsers", config.browserDirectory, "chrome");
const out = resolve(options.out);
const evidence = options.evidence;
const scratch = await mkdtemp(join(tmpdir(), "rig-capture-"));
const start = performance.now();
let browser, server;

// The encoder's bytes depend on how many threads it uses for a picture, and
// sharp's own default for that differs from machine to machine.
sharp.concurrency(config.avif.threads);

// The phone's pictures are WebP. The desk's are AVIF, each with a smaller
// WebP beside it for a browser that cannot show one.
async function encode({ key, set, width, png }) {
  const id = key + "." + set + "." + width;
  const source = join(scratch, id + ".png");
  await writeFile(source, png);
  const flag = config.webp.indexOf("-q") + 1;
  const webp = async (quality, ...flags) => (await run(
    "cwebp", [...config.webp.with(flag, String(quality)), ...flags, "-o", "-", "--", source],
    { encoding: "buffer", maxBuffer: 16e6 },
  )).stdout;
  if (set === "phone")
    return { id, extension: ".webp", ...await encodeFrame(id, { quality: Number(config.webp[flag]), floor: 70 }, webp) };
  const { quality, floor, effort, chromaSubsampling } = config.avif;
  const frame = await encodeFrame(id, { quality, floor }, q => sharp(png).avif({ quality: q, effort, chromaSubsampling }).toBuffer());
  const smaller = config.fallback, fallbackId = key + "." + set + "." + smaller.width;
  const fallback = await encodeFallback(fallbackId, () => webp(smaller.quality, "-resize", String(smaller.width), "0"));
  return { id, extension: ".avif", ...frame, fallback: { id: fallbackId, ...fallback } };
}

try {
  for (const [file, digest] of Object.entries(config.fonts))
    if (hash(await readFile("public/proof/fonts/" + file)) !== digest)
      throw Error("Font changed: " + file);
  function version(cmd, opts) {
    return execFileSync(cmd, opts, { encoding: "utf8" }).split("\n")[0];
  }
  if (
    version("ffmpeg", ["-version"]) !== config.ffmpeg ||
    version("cwebp", ["-version"]) !== config.cwebp
  )
    throw Error("Encoder version changed");
  // sharp carries its own AV1 encoder, pinned with it by pnpm-lock.yaml.
  for (const [name, expected] of Object.entries(config.sharp))
    if (sharp.versions[name] !== expected)
      throw Error("Encoder version changed: " + name + " " + sharp.versions[name]);
  for (const [file, expected] of Object.entries(config.libraries)) {
    const path = execFileSync("brew", ["--prefix", file], {
      encoding: "utf8",
    }).trim();
    if (hash(await readFile(join(path, expected.file))) !== expected.sha256)
      throw Error(file + " library changed");
  }
  const dist = join(scratch, "site");
  await mkdir(join(scratch, "src/pages/proof/render"), { recursive: true });
  await mkdir(join(scratch, "public/proof"), { recursive: true });
  await copyFile(
    "src/pages/proof/render/_capture.astro",
    join(scratch, "src/pages/proof/render/index.astro"),
  );
  for (const dir of ["proof", "rig", "scene"])
    await symlink(resolve("src", dir), join(scratch, "src", dir));
  const pageAssets = join(scratch, "public/proof/render");
  await mkdir(pageAssets);
  await writeFile(join(pageAssets, "parts.json"), JSON.stringify(partsList));
  // Share the installed packages, while keeping Astro and Vite's caches
  // private to this cold build (a development server may be running).
  await mkdir(join(scratch, "node_modules"));
  for (const name of await readdir("node_modules"))
    if (!name.startsWith("."))
      await symlink(resolve("node_modules", name), join(scratch, "node_modules", name));
  await symlink(
    resolve("public/proof/fonts"),
    join(scratch, "public/proof/fonts"),
  );
  const repo = process.cwd();
  process.chdir(scratch);
  try {
    await build({ root: scratch, outDir: dist, configFile: false });
  } finally {
    process.chdir(repo);
  }
  server = createServer(async (req, res) => {
    try {
      let path = new URL(req.url, "http://localhost").pathname;
      if (path.endsWith("/")) path += "index.html";
      const data = await readFile(join(dist, path));
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".css": "text/css",
          ".json": "application/json",
          ".woff2": "font/woff2",
        }[extname(path)] || "application/octet-stream",
      );
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = "http://127.0.0.1:" + server.address().port;
  await mkdir(out, { recursive: true });
  browser = await puppeteer.launch({
    executablePath: chrome,
    args: config.flags,
    headless: true,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 780, height: 1688, deviceScaleFactor: 1 });
  const session = await page.createCDPSession();
  const { revision, product } = await session.send("Browser.getVersion");
  if (product !== config.product || revision !== config.revision)
    throw Error("Browser changed: " + product + " " + revision);
  await page.goto(base + "/proof/render/");
  await page.waitForFunction(
    () => window.capture || document.body.dataset.error,
    { timeout: 120000 },
  );
  const error = await page.evaluate(() => document.body.dataset.error);
  if (error) throw Error(error);
  const overBudget = [];
  const entries = {},
    hashes = {},
    sizes = [],
    files = [];
  async function save(name, bytes) {
    await writeFile(join(out, name), bytes);
    hashes[name] = hash(bytes);
  }
  const captures = [];
  for (const [set, height] of [["phone", 1688], ["desk", 1200]]) {
    const width = WIDTH[set];
    for (const { key, pose } of shots(set)) {
      const { pixels, parts, focal } = await page.evaluate(
        (...args) => window.capture(...args), pose, width, height,
      );
      captures.push({ key, set, width, height, parts, focal, png: Buffer.from(pixels, "base64") });
    }
  }
  const captured = performance.now();
  await browser.close();
  browser = null;

  // AVIF takes seconds a picture, so a few are encoded at once. What each
  // encodes to does not depend on the others: each has its own pinned threads.
  const encoded = new Map(), queue = [...captures];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let capture; (capture = queue.shift()); ) encoded.set(capture, await encode(capture));
  }));
  const encodeSeconds = +((performance.now() - captured) / 1000).toFixed(2);

  for (const capture of captures) {
    const { key, set, width, height, parts, focal } = capture;
    const { id, extension, picture, quality, initialQuality, initialBytes, overage, fallback } = encoded.get(capture);
    const file = id + "." + hash(picture).slice(0, 12) + extension;
    const record = {
      key,
      set,
      width,
      height,
      file,
      bytes: picture.length,
      focal: refit[set]?.[key]?.focal ?? focal,
      drawnWires,
      parts,
    };
    // Records without a quality override use the pinned toolchain default.
    if (quality !== initialQuality) {
      record.quality = quality;
      console.error(`${id}: Q${initialQuality} (${initialBytes} bytes) → Q${quality} (${picture.length} bytes)`);
    }
    const json = JSON.stringify(record) + "\n",
      metadata = id + "." + hash(json).slice(0, 12) + ".json";
    await save(file, picture);
    await save(metadata, json);
    const entry = { file, record: metadata };
    if (fallback) {
      entry.fallback = fallback.id + "." + hash(fallback.picture).slice(0, 12) + ".webp";
      await save(entry.fallback, fallback.picture);
      if (fallback.overage) overBudget.push(fallback.overage);
    }
    entries[id] = entry;
    files.push({
      key, set, picture: file, record: metadata, bytes: picture.length,
      ...(fallback && { fallback: entry.fallback, fallbackBytes: fallback.picture.length }),
    });
    sizes.push({
      key,
      set,
      width,
      picture: picture.length,
      quality,
      record: Buffer.byteLength(json),
      ...(fallback && { fallback: fallback.picture.length }),
    });
    console.error(id, picture.length, ...(fallback ? ["fallback", fallback.picture.length] : []));
    if (overage) overBudget.push(overage);
  }
  if (!sizes.length) throw Error("No registered shots");
  const phoneBytes = sizes.filter(s => s.set === "phone").reduce((sum, s) => sum + s.picture, 0);
  if (phoneBytes > LIMITS.phoneSet) overBudget.push(`phone set: ${phoneBytes} > ${LIMITS.phoneSet} bytes`);
  console.log(`Phone pictures total ${phoneBytes} bytes`);
  // Publish the index only after all of its hash-named files exist.
  const index = JSON.stringify(entries) + "\n";
  const stagedIndex = join(out, `.index-${process.pid}.json`);
  await writeFile(stagedIndex, index);
  await rename(stagedIndex, join(out, "index.json"));
  hashes["index.json"] = hash(index);
  console.log("Candidate frame index:", join(options.out, "index.json"));
  if (evidence)
    await writeFile(
      evidence,
      JSON.stringify(
        {
          seconds: +((performance.now() - start) / 1000).toFixed(2),
          encodeSeconds,
          product,
          revision,
          sizes,
          phoneBytes,
          overBudget,
          hashes,
        },
        null,
        2,
      ) + "\n",
    );
  checkPictureLimits(overBudget);
  if (frameInputs().inputs !== inputs.inputs) throw Error("Frame inputs changed during capture. Re-render both sets.");
  await writeFile(join(out, "frames.lock.json"), JSON.stringify({ ...inputs, files }, null, 2) + "\n");
} finally {
  await browser?.close();
  server?.close();
  await rm(scratch, { recursive: true, force: true });
}
