import { build } from "astro";
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rm,
  symlink,
  copyFile,
} from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, join, extname } from "node:path";
import { homedir, tmpdir } from "node:os";
import { performance } from "node:perf_hooks";
import { phoneShots, deskShots, shotPose } from "../src/proof/shots.js";

const config = JSON.parse(await readFile("frames.toolchain.json"));
const hash = (data) => createHash("sha256").update(data).digest("hex");
const chrome =
  process.env.CHROME ||
  join(homedir(), ".agent-browser/browsers", config.browserDirectory, "chrome");
const args = process.argv.slice(2);
const arg = (name, fallback) =>
  args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const out = resolve(arg("--out", "public/frames"));
const evidence = arg("--evidence", null);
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
    "src/pages/proof/render/index.astro",
    join(scratch, "src/pages/proof/render/index.astro"),
  );
  await symlink(resolve("src/proof"), join(scratch, "src/proof"));
  await symlink(resolve("node_modules"), join(scratch, "node_modules"));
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
  const entries = {},
    hashes = {},
    sizes = [];
  async function save(name, bytes) {
    await writeFile(join(out, name), bytes);
    hashes[name] = hash(bytes);
  }
  async function capture(pose, width, height) {
    const result = await page.evaluate(
      (...args) => window.capture(...args),
      pose,
      width,
      height,
    );
    if (!result.gpu.includes("SwiftShader")) throw Error(result.gpu);
    return { ...result, png: Buffer.from(result.pixels, "base64") };
  }
  for (const [set, width, height, keys] of [
    ["phone", 780, 1688, phoneShots],
    ["phone", 1170, 2532, phoneShots],
    ["desk", 1920, 1200, deskShots],
  ]) {
    for (const key of keys) {
      const { png, parts, focal } = await capture(
        shotPose(key, set),
        width,
        height,
      );
      const id = key + "." + set + "." + width;
      const source = join(scratch, "frame.png");
      await writeFile(source, png);
      const webp = execFileSync(
        "cwebp",
        [...config.webp, "-o", "-", "--", source],
        { maxBuffer: 16e6, stdio: ["pipe", "pipe", "ignore"] },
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
        parts,
      };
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
        record: Buffer.byteLength(json),
      });
      console.log(id, webp.length);
    }
  }
  for (let i = 0; i < config.flight.frames; i++) {
    const pose = shotPose("cabins");
    pose.camera = {
      from: "cabins",
      to: "bench",
      t: i / (config.flight.frames - 1),
    };
    pose.focus = { level: i < config.flight.frames / 2 ? 2 : 3 };
    const { png } = await capture(pose, 780, 1688);
    await writeFile(
      join(scratch, "flight-" + String(i).padStart(2, "0") + ".png"),
      png,
    );
  }
  const third = await capture(
    {
      ...shotPose("cabins"),
      camera: { from: "cabins", to: "bench", t: 1 / 3 },
    },
    780,
    1688,
  );
  await save("cabins-bench-third.png", third.png);
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-framerate",
    String(config.flight.fps),
    "-i",
    join(scratch, "flight-%02d.png"),
    ...config.flight.encoder,
    join(scratch, "flight.mp4"),
  ]);
  const clip = await readFile(join(scratch, "flight.mp4"));
  const name = "cabins-bench." + hash(clip).slice(0, 12) + ".mp4";
  await save(name, clip);
  entries.flight = name;
  await save("index.json", JSON.stringify(entries) + "\n");
  if (evidence)
    await writeFile(
      evidence,
      JSON.stringify(
        {
          seconds: +((performance.now() - start) / 1000).toFixed(2),
          product,
          revision,
          sizes,
          hashes,
        },
        null,
        2,
      ) + "\n",
    );
} finally {
  await browser?.close();
  server?.close();
  await rm(scratch, { recursive: true, force: true });
}
