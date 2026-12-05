// Run from the worktree with CHROME set to the executable used for the device under test.
import puppeteer from "puppeteer-core";
import { mkdir, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { places } from "../../src/proof/places.js";

const [
  mode = "views",
  base = "http://127.0.0.1:4321",
  output = "design/proof",
] = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: [
    "--no-sandbox",
    "--ignore-certificate-errors",
    ...(process.env.SOFTWARE === "1"
      ? [
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
        ]
      : []),
  ],
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (key) =>
  new URL(
    key === "xolotl" ? "/proof/parts/xolotl/" : "/proof/?view=" + key,
    base,
  ).href;
async function open(page, address) {
  await page.goto(address, { waitUntil: "load", timeout: 60000 });
  await page.waitForSelector('rig-proof[data-ready="true"]', {
    timeout: 60000,
  });
}
async function views() {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["phone", 390, 844],
  ]) {
    const page = await browser.newPage();
    await page.setViewport({
      width,
      height,
      isMobile: device === "phone",
      hasTouch: device === "phone",
    });
    const dir = join(output, device);
    await mkdir(dir, { recursive: true });
    for (const key of mode === "posters"
      ? ["ground", "xolotl"]
      : Object.keys(places)) {
      await open(page, url(key));
      await sleep(key === "cabin" ? 2800 : 850);
      if (key === "events") await page.click('#event-panel [data-step="3"]');
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: join(dir, key + ".webp"),
        type: "webp",
        quality: 92,
      });
      if (mode === "posters" && ["ground", "xolotl"].includes(key)) {
        await page.addStyleTag({
          content:
            "rig-proof.live .stage > :not(canvas){visibility:hidden!important} .field{visibility:visible}",
        });
        await page.screenshot({
          path:
            "public/proof/" +
            key +
            (device === "phone" ? "-phone" : "") +
            ".webp",
          type: "webp",
          quality: 84,
        });
      }
      console.log(device, key);
    }
    await page.close();
  }
}
async function measure() {
  const phone = process.env.PHONE === "1";
  const page = await browser.newPage();
  await page.setViewport(
    phone
      ? { width: 390, height: 844, isMobile: true, hasTouch: true }
      : { width: 1440, height: 900 },
  );
  await page.setCacheEnabled(false);
  await page.evaluateOnNewDocument(() => {
    window.rigPaint = [];
    new PerformanceObserver((list) =>
      window.rigPaint.push(
        ...list.getEntries().map((e) => ({
          name: e.identifier,
          start: e.startTime,
          render: e.renderTime,
        })),
      ),
    ).observe({ type: "element", buffered: true });
  });
  const benchmarkURL = new URL("/proof/?bench=1", base);
  if (process.env.INK) benchmarkURL.searchParams.set("ink", process.env.INK);
  await open(page, benchmarkURL.href);
  await page.waitForSelector("[data-benchmark=complete]", { timeout: 90000 });
  const result = await page.evaluate(() => {
    const res = performance.getEntriesByType("resource").map((r) => ({
      path: new URL(r.name).pathname,
      transfer: r.transferSize,
      encoded: r.encodedBodySize,
    }));
    const totals = { scripts: 0, models: 0, fonts: 0, images: 0, styles: 0 };
    for (const r of res) {
      const k = /\.js$/.test(r.path)
        ? "scripts"
        : /\.woff2$/.test(r.path)
          ? "fonts"
          : /\.webp$/.test(r.path)
            ? "images"
            : /\.css$/.test(r.path)
              ? "styles"
              : /\.(glb|gltf)$/.test(r.path)
                ? "models"
                : null;
      if (k) totals[k] += r.transfer;
    }
    return {
      ua: navigator.userAgent,
      loads: res,
      transferred: totals,
      html: performance.getEntriesByType("navigation")[0].transferSize,
      paint: window.rigPaint,
      interactiveMs:
        performance.getEntriesByName("rig-interactive")[0].startTime,
      ...document.querySelector("rig-proof").proofReadings,
    };
  });
  await writeFile(
    join(output, phone ? "production-phone.json" : "production.json"),
    JSON.stringify(result, null, 2) + "\n",
  );
  await page.screenshot({
    path: join(output, phone ? "phone" : "desktop", "fixed-run.webp"),
    type: "webp",
    quality: 90,
  });
  console.log(result.transferred, result.paint, result.benchmark);
  await page.close();
}
async function record() {
  const dir = await mkdtemp(join(tmpdir(), "rig-frames-"));
  try {
    const p = await browser.newPage();
    await p.setViewport({ width: 1440, height: 900 });
    const client = await p.createCDPSession(),
      frames = [],
      writes = [];
    client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      const index = frames.length;
      frames.push(metadata.timestamp);
      writes.push(
        writeFile(join(dir, index + ".jpg"), Buffer.from(data, "base64")),
      );
      void client
        .send("Page.screencastFrameAck", { sessionId })
        .catch(() => {});
    });
    await client.send("Page.startScreencast", {
      format: "jpeg",
      quality: 83,
      everyNthFrame: 1,
    });
    await open(p, new URL("/proof/?bench=1", base).href);
    await p.waitForSelector("[data-benchmark=complete]", { timeout: 90000 });
    await sleep(900);
    await client.send("Page.stopScreencast");
    await Promise.all(writes);
    const list = frames
      .map(
        (t, i) =>
          `file '${i}.jpg'\nduration ${Math.max(0.025, Math.min(5, (frames[i + 1] ?? t + 1) - t)).toFixed(4)}`,
      )
      .join("\n");
    await writeFile(
      join(dir, "frames.txt"),
      list + "\nfile '" + (frames.length - 1) + ".jpg'\n",
    );
    execFileSync("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      join(dir, "frames.txt"),
      "-vf",
      "fps=24,format=yuv420p",
      "-c:v",
      "libx264",
      "-crf",
      "23",
      "-movflags",
      "+faststart",
      join(output, "fixed-run.mp4"),
    ]);
    console.log("Recorded", frames.length, "browser frames");
    await p.close();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
try {
  if (mode === "measure") await measure();
  else if (mode === "record") await record();
  else await views();
} finally {
  await browser.close();
}
