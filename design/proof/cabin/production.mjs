// Run against two Astro dist directories. Each serves the same cold navigation,
// gzip level 6 for text, and closes its loopback listener in the finally block.
import { createServer } from "node:http";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";

const dir = fileURLToPath(new URL(".", import.meta.url));
const run = promisify(execFile);
const [before, after] = process.argv.slice(2);
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const results = {};
for (const [label, path] of Object.entries({ before, after })) {
  const assets = new Map();
  for (const entry of await readdir(path, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const full = join(entry.parentPath, entry.name),
      url = full.slice(path.length);
    const ext = extname(full),
      compress = [".js", ".css", ".html"].includes(ext);
    const raw = await readFile(full);
    assets.set(url, {
      data: compress ? gzipSync(raw, { level: 6 }) : raw,
      type: types[ext] || "application/octet-stream",
      compress,
    });
  }
  const server = createServer((req, res) => {
    let path = new URL(req.url, "http://localhost").pathname;
    if (path.endsWith("/")) path += "index.html";
    const asset = assets.get(path);
    if (!asset) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "content-type": asset.type,
      "content-length": asset.data.length,
      ...(asset.compress ? { "content-encoding": "gzip" } : {}),
    });
    res.end(asset.data);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    const browser = await puppeteer.launch({
      executablePath: process.env.CHROME,
      headless: true,
      args: [
        "--no-sandbox",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    });
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      await page.emulateMediaFeatures([
        { name: "prefers-reduced-motion", value: "reduce" },
      ]);
      await page.goto(base + "/proof/?view=cabin&ink=contour");
      await page.waitForSelector(
        "rig-proof[data-view=cabin][data-ready=true]",
        { timeout: 60000 },
      );
      results[label] = await page.evaluate(() => {
        const scripts = performance
          .getEntriesByType("resource")
          .filter((e) => new URL(e.name).pathname.endsWith(".js"))
          .map((e) => ({
            path: new URL(e.name).pathname,
            encodedBodyBytes: e.encodedBodySize,
            transferredBytes: e.transferSize,
          }));
        return {
          scripts,
          totalScriptBodyBytes: scripts.reduce(
            (n, e) => n + e.encodedBodyBytes,
            0,
          ),
          totalScriptTransferBytes: scripts.reduce(
            (n, e) => n + e.transferredBytes,
            0,
          ),
        };
      });
      assert.equal(results[label].scripts.length, 2);
      assert.ok(results[label].totalScriptBodyBytes > 0);
    } finally {
      await browser.close();
    }
    if (label === "after") {
      results.increment =
        results.after.totalScriptTransferBytes -
        results.before.totalScriptTransferBytes;
      await writeFile(
        join(dir, "production-transfer.json"),
        JSON.stringify(results, null, 2) + "\n",
      );
      console.log("production transfer", results);
      const suite = fileURLToPath(
        new URL("../interactions.mjs", import.meta.url),
      );
      for (const ink of ["original", "contour"]) {
        const out = join(dir, ink, "interactions");
        for (const sub of ["desktop", "phone"])
          await mkdir(join(out, sub), { recursive: true });
        const result = await run(process.execPath, [suite, base, out], {
          env: { ...process.env, SOFTWARE: "1", INK: ink },
        });
        console.log(ink, result.stdout);
      }
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
}
