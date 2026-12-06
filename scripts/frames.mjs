// Installing a render from the repository root
// On a fresh checkout, copy the frozen proof build's frames/ directory to public/frames/. The staged catalog keeps its alternate widths, flight and other entries alongside the new shots.
//
//   stage=$(mktemp -d)
//   cp -R public/frames/. "$stage/"
//   node scripts/frames.mjs --out "$stage"
//   jq -s '.[0] + .[1]' public/frames/index.json "$stage/index.json" > "$stage/merged.json"
//   mv "$stage/merged.json" "$stage/index.json"
//   node scripts/check-frames.mjs --frames "$stage"
//
// For a draft, add --allow-unresolved to the check. After validation succeeds, copy the staged assets into public/frames/ first, then copy the merged index there under a temporary name and rename it to index.json.

import { build } from "astro";
import { checkPictureLimits, encodeFrame } from "./encode-frame.mjs";
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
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
import { geometryForShot } from "../src/scene/motion-paths.js";
import { CABIN, MANIFEST, STOPS, WIDTH } from "../src/rig/shots.ts";
import { LANDINGS, LEVELS } from "../src/rig/routes.ts";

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

const definitions = await sceneDefinitions();
const partsList = readSceneParts();
// Cables draws every ready route, even when the camera clips all its fittings.
const { ready } = inspectRoutes(definitions, registry(partsList, definitions));
const drawnWires = [...ready.keys()];
const cabinParts = [
  CABIN,
  ...Object.keys(partsList).filter(slug => partsList[slug].on === "cabin"),
];
// Read the scene's inventory as soon as it exists. On the initial legs
// slice the site still owns the table of close views.
const sceneInventory = new URL("../src/scene/views/close-views.ts", import.meta.url);
const { CLOSE_VIEWS } = await import(existsSync(sceneInventory) ? sceneInventory.href : "../src/rig/close-views.ts");
const limits = { desk: 120_000, phone: 150_000, phoneSet: 3_500_000 };

function shotPose(key, camera, set, subject) {
  const pose = { camera, set, ...geometryForShot(key) };
  if (key.startsWith("wire-")) {
    const wire = key.slice(5);
    pose.ground = "blueprint";
    pose.focus = definitions.routes.has(wire) ? { wire, step: null } : { parts: [] };
  } else if (key.startsWith("cabin-step-")) {
    pose.focus = { parts: cabinParts };
  } else if (key === MANIFEST) {
    return pose;
  } else if (subject) {
    pose.focus = { parts: [subject] };
  } else {
    const stop = STOPS.indexOf(key);
    if (stop > 0 && stop <= LEVELS.length) pose.focus = { level: LEVELS[stop - 1] };
    if (stop > LEVELS.length) pose.focus = { parts: ["landing-" + LANDINGS[stop - LEVELS.length - 1]] };
  }
  return pose;
}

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
    yield { key, pose: shotPose(key, camera, set, close.get(key)) };
  }
}

const config = JSON.parse(await readFile("frames.toolchain.json"));
const hash = (data) => createHash("sha256").update(data).digest("hex");
const chrome =
  process.env.CHROME ||
  join(homedir(), ".agent-browser/browsers", config.browserDirectory, "chrome");
const out = resolve(options.out);
const evidence = options.evidence;
const scratch = await mkdtemp(join(tmpdir(), "rig-capture-"));
const start = performance.now();
let browser, server;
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
    sizes = [];
  async function save(name, bytes) {
    await writeFile(join(out, name), bytes);
    hashes[name] = hash(bytes);
  }
  for (const [set, height] of [["phone", 1688], ["desk", 1200]]) {
    const width = WIDTH[set];
    for (const { key, pose } of shots(set)) {
      const { pixels, parts, focal } = await page.evaluate(
        (...args) => window.capture(...args), pose, width, height,
      );
      const png = Buffer.from(pixels, "base64");
      const id = key + "." + set + "." + width;
      const source = join(scratch, "frame.png");
      await writeFile(source, png);
      const { webp, quality, initialQuality, initialBytes, overage } = encodeFrame(
        id, limits[set], config.webp,
        flags => execFileSync(
          "cwebp", [...flags, "-o", "-", "--", source],
          { maxBuffer: 16e6, stdio: ["pipe", "pipe", "ignore"] },
        ),
      );
      const file = id + "." + hash(webp).slice(0, 12) + ".webp";
      const record = {
        key,
        set,
        width,
        height,
        file,
        bytes: webp.length,
        focal,
        drawnWires,
        parts,
      };
      // Records without a quality override use the pinned toolchain default.
      if (quality !== initialQuality) {
        record.quality = quality;
        console.error(`${id}: Q${initialQuality} (${initialBytes} bytes) → Q${quality} (${webp.length} bytes)`);
      }
      const json = JSON.stringify(record) + "\n",
        metadata = id + "." + hash(json).slice(0, 12) + ".json";
      await save(file, webp);
      await save(metadata, json);
      entries[id] = { file, record: metadata };
      sizes.push({
        key,
        set,
        width,
        picture: webp.length,
        quality,
        record: Buffer.byteLength(json),
      });
      console.error(id, webp.length);
      if (overage) overBudget.push(overage);
    }
  }
  if (!sizes.length) throw Error("No registered shots");
  const phoneBytes = sizes.filter(s => s.set === "phone").reduce((sum, s) => sum + s.picture, 0);
  if (phoneBytes > limits.phoneSet) overBudget.push(`phone set: ${phoneBytes} > ${limits.phoneSet} bytes`);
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
} finally {
  await browser?.close();
  server?.close();
  await rm(scratch, { recursive: true, force: true });
}
