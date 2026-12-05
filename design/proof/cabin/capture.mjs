import puppeteer from "puppeteer-core";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = fileURLToPath(new URL(".", import.meta.url));
const reference = fileURLToPath(
  new URL("../../../public/storyboards/j/workspace.webp", import.meta.url),
);
const [ink = "contour", density = "1", mode = "all"] = process.argv.slice(2);
const dpr = Number(density),
  w = 1440,
  h = 900,
  pw = w * dpr,
  ph = h * dpr;
const out = join(dir, ink, "dpr-" + dpr);
await mkdir(out, { recursive: true });
const img = (...args) => execFileSync("magick", args);
const file = (name) => join(out, name + ".webp");
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: [
    "--no-sandbox",
    "--ignore-certificate-errors",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  const errors = [];
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => {
    errors.push(String(e));
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "warn" && m.text().includes("unavailable"))
      console.error(m.text());
  });
  await page.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  const url = new URL(
    "/proof/",
    process.env.BASE || "http://127.0.0.1:4321",
  );
  url.searchParams.set("view", "cabin");
  url.searchParams.set("ink", ink);
  if (dpr === 2) url.searchParams.set("quality", "2");
  await page.goto(url.href, { waitUntil: "networkidle0" });
  await page.waitForSelector("rig-proof[data-ready=true][data-view=cabin]");
  await page.waitForFunction(
    () => document.querySelector(".sequence")?.textContent === "Serve",
  );
  await page.evaluate(() => document.fonts.ready);
  const save = async (name) => {
    const data = Buffer.from(await page.screenshot({ type: "png" }));
    assert.equal(data.readUInt32BE(16), pw);
    assert.equal(data.readUInt32BE(20), ph);
    execFileSync(
      "magick",
      ["png:-", "-define", "webp:lossless=true", file(name)],
      { input: data },
    );
  };
  await save("opened");
  img(
    file("opened"),
    "(",
    reference,
    "-resize",
    pw + "x" + ph,
    ")",
    "+append",
    "-define",
    "webp:lossless=true",
    file("comparison"),
  );
  if (mode !== "opened") {
    const { capture } = await import("./specimens.mjs");
    await capture({ page, dir: out, ink, dpr, file });
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
