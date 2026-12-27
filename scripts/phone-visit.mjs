#!/usr/bin/env node
// What a phone downloads over a whole visit, upright and on its side. For a change
// to anything a phone can reach: check-weight.mjs weighs each page by itself, as it
// is opened, and does not see a chunk that is asked for on the way to another.
//
// A phone's browser opens the front page and goes on through the addresses by links,
// as a visitor does, without loading a page again. Every file it asks for counts
// once, compressed as tests/serve.mjs sends it and without its headers.
//
//   node scripts/phone-visit.mjs [dist] [--against another dist] [address...]
//
//   dist          a built site, or `dist` where none is named
//   --against     another build, such as the epic's. It then names every file that
//                 grew, shrank, came or went. A chunk's hash is left out of its name
//   address...    where the visit goes after the front page, in this order, such as
//                 `/wires/events/ /wires/events/#step-3`. VISIT, below, where none is
//
// It needs the Chromium that Playwright installs, and has no limit to hold: what a
// phone transfers may not grow. Its figures are of files, so two builds of one commit
// give the same. A file's own bytes can differ by a few where only a hash in it does.

import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";
import { chromium } from "@playwright/test";

/** Each kind of page, and the two whose desk has the most that a phone has not: a wire
 * and the workspace container, each with a step. */
const VISIT = [
  "/levels/legs-and-keel/", "/levels/cabins/", "/parts/new-cabin/", "/parts/new-cabin/#step-5", "/parts/dagu/",
  "/wires/events/", "/wires/events/#step-3", "/wires/skills/", "/wires/telemetry/", "/parts/clickhouse/",
  "/levels/workbench/", "/parts/t3-code/", "/manifest/", "/landings/own/", "/",
];
const WAYS = { upright: { width: 390, height: 844 }, "on its side": { width: 844, height: 390 } };
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
const KINDS = { "in all": () => true, "without pictures": (name) => !name.endsWith(".webp"), pages: (name) => name.endsWith("/"), style: (name) => name.endsWith(".css"), script: (name) => name.endsWith(".js"), data: (name) => name.endsWith(".json") };

const size = (file) => {
  const body = readFileSync(file);
  return /\.(html|js|css|json)$/.test(file) ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length : body.length;
};
/** A file's name without the hash of what is in it. */
const plain = (path) => path.replace(/^(\/_astro\/.+)\.[\w-]{8}(\.\w+)$/, "$1$2").replace(/^\/rig\.[0-9a-f]+\.json$/, "/rig.json");

/** The files that a phone asks for on its way, by name, with the bytes of each. */
export async function visit(browser, dist, screen, addresses = VISIT) {
  const fileOf = (path) => {
    const file = join(dist, decodeURIComponent(path), path.endsWith("/") ? "index.html" : "");
    return existsSync(file) && statSync(file).isFile() ? file : null;
  };
  const server = createServer((request, response) => {
    const file = fileOf(new URL(request.url, "http://localhost").pathname);
    response.writeHead(file ? 200 : 404, { "content-type": TYPES[extname(file ?? "")] ?? "application/octet-stream" });
    response.end(file && readFileSync(file));
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const context = await browser.newContext({ viewport: screen, screen, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  try {
    const page = await context.newPage(), site = `http://127.0.0.1:${server.address().port}`, asked = new Set();
    page.on("request", (request) => { if (request.url().startsWith(site)) asked.add(new URL(request.url()).pathname); });
    // What is fetched ahead, or once the page has nothing else to do, is of the visit too.
    const settled = async () => { await page.waitForLoadState("networkidle"); await page.waitForTimeout(700); };
    await page.goto(site);
    await page.waitForFunction(() => document.querySelector("the-rig")?.navigator);
    await settled();
    const began = await page.evaluate(() => performance.timeOrigin);
    for (const address of addresses) {
      await page.evaluate((address) => {
        const link = Object.assign(document.createElement("a"), { href: address });
        document.body.append(link);
        link.click();
        link.remove();
      }, address);
      await page.waitForFunction((address) => location.pathname + location.hash === address && document.querySelector(`[data-words][data-address="${location.pathname}"]`), address);
      await settled();
    }
    if ((await page.evaluate(() => performance.timeOrigin)) !== began) throw Error("a page was loaded again on the way, so this is no visit within the Rig");
    const missing = [...asked].filter((path) => !fileOf(path));
    if (missing.length) throw Error(`the site has no ${missing.join(", ")}`);
    // Two chunks can have one name but for their hash, and count as one file.
    const files = {};
    for (const path of asked) files[plain(path)] = (files[plain(path)] ?? 0) + size(fileOf(path));
    return files;
  } finally {
    await context.close();
    server.close();
  }
}

const n = (bytes) => bytes.toLocaleString("en-GB"), signed = (bytes) => (bytes > 0 ? "+" : "") + n(bytes);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf("--against");
  const [against] = at < 0 ? [] : args.splice(at, 2).slice(1);
  if (at >= 0 && !against) throw Error("--against needs a built site");
  const addresses = args.filter((arg) => arg.startsWith("/") && !existsSync(arg)), [named] = args.filter((arg) => !addresses.includes(arg));
  const dist = resolve(named ?? fileURLToPath(new URL("../dist", import.meta.url)));
  const browser = await chromium.launch();
  try {
    for (const [way, screen] of Object.entries(WAYS)) {
      const [is, was] = await Promise.all([dist, ...(against ? [resolve(against)] : [])].map((site) => visit(browser, site, screen, addresses.length ? addresses : VISIT)));
      const sum = (files, of) => Object.entries(files).reduce((total, [name, bytes]) => total + (of(name) ? bytes : 0), 0);
      console.log(`A phone ${way}, ${Object.keys(is).length} files${was ? `, against ${against}` : ""}:`);
      for (const [kind, of] of Object.entries(KINDS)) console.log(`  ${kind.padEnd(18)} ${n(sum(is, of)).padStart(11)}${was ? `  ${signed(sum(is, of) - sum(was, of)).padStart(8)}` : ""}`);
      if (was) {
        const changed = [...new Set([...Object.keys(is), ...Object.keys(was)])].map((name) => ({ name, by: (is[name] ?? 0) - (was[name] ?? 0), what: !(name in was) ? "  new" : !(name in is) ? "  gone" : "" }));
        for (const { name, by, what } of changed.filter(({ by, what }) => by || what).sort((a, b) => b.by - a.by)) console.log(`    ${signed(by).padStart(8)}  ${name}${what}`);
      }
      console.log("");
    }
  } finally {
    await browser.close();
  }
}
