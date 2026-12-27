#!/usr/bin/env node
// What a phone downloads over a whole visit, upright and on its side, with script and
// with script off. For a change to anything a phone can reach: check-weight.mjs weighs
// each page by itself, as it is opened, and does not see a chunk that is asked for on
// the way to another. Both kinds of phone matter: a style that takes over from script
// makes the one lighter and the other heavier.
//
// A phone's browser opens the front page and goes on through the addresses by links,
// as a visitor does, without loading a page again. With script off it loads each. At
// each it waits until the picture is there, and until nothing is on its way or still to
// be fetched ahead. Every file counts once, at the size that tests/serve.mjs sends it in
// and without its headers.
//
//   node scripts/phone-visit.mjs [dist] [--against another dist] [address...]
//
//   dist          a built site, or `dist` where none is named
//   --against     another build, such as the epic's. It then names every file that
//                 grew, shrank, came or went. The hash in a file's name is not a
//                 difference, unless several files are the same but for theirs
//   address...    where the visit goes after the front page, in this order, such as
//                 `/wires/events/ /wires/events/#step-3 /`, with `/` for the way home.
//                 VISIT, below, where there is none
//
// It needs the Chromium that Playwright installs, and has no limit to hold: what a
// phone transfers may not grow. A page's own bytes can differ by a few between two
// builds that are the same but for a hash in it. tests/site/build-phone-visit.spec.ts
// holds what it counts.

import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

/** Each kind of page, and the two whose desk has the most that a phone has not: a wire
 * and the workspace container, each with a step. */
export const VISIT = [
  "/levels/legs-and-keel/", "/levels/cabins/", "/parts/new-cabin/", "/parts/new-cabin/#step-5", "/parts/dagu/",
  "/wires/events/", "/wires/events/#step-3", "/wires/skills/", "/wires/telemetry/", "/parts/clickhouse/",
  "/levels/workbench/", "/parts/t3-code/", "/manifest/", "/landings/own/", "/",
];
export const WAYS = { upright: { width: 390, height: 844 }, "on its side": { width: 844, height: 390 } };
const KINDS = { "in all": () => true, "without pictures": (name) => !name.endsWith(".webp"), pages: (name) => name.endsWith("/"), style: (name) => name.endsWith(".css"), script: (name) => name.endsWith(".js"), data: (name) => name.endsWith(".json") };
/** How long nothing has to happen before a page is done, in milliseconds. */
const QUIET = 600;

/** What the command is asked for. An address starts at the site's root, and so does a
 * build that is named by its whole path: that one is a folder with `_astro` in it. */
export function asked(args) {
  const built = (path) => existsSync(join(path, "_astro")), rest = [...args], at = rest.indexOf("--against");
  const against = at < 0 ? null : (rest.splice(at, 2)[1] ?? "");
  const dist = rest.length && (!rest[0].startsWith("/") || built(rest[0])) ? rest.shift() : fileURLToPath(new URL("../dist", import.meta.url));
  for (const site of [dist, against]) if (site !== null && !built(site)) throw Error(`"${site}" is not a built site`);
  for (const address of rest) if (!address.startsWith("/")) throw Error(`"${address}" is not an address: it starts with no "/"`);
  return { dist: resolve(dist), against: against && resolve(against), addresses: rest.length ? rest : VISIT };
}

/** Keeps count of what a page has still to do when it is idle, such as fetching ahead. */
function watchIdle() {
  const waiting = (window.idleStill = new Set()), { requestIdleCallback: ask, cancelIdleCallback: drop } = window;
  window.requestIdleCallback = (run, options) => {
    const id = ask.call(window, (deadline) => { waiting.delete(id); run(deadline); }, options);
    waiting.add(id);
    return id;
  };
  window.cancelIdleCallback = (id) => { waiting.delete(id); drop.call(window, id); };
}

/** Where a page is, against where the visit has got to. A phone on its side has no
 * stage, and has its picture in the page. */
function arrival(address) {
  const words = document.querySelector(`[data-words][data-address="${location.pathname}"]`), { stage, data } = document.querySelector("the-rig");
  if (location.pathname + location.hash !== address || !words) return { there: false };
  const [shot] = (stage && data.shots[address]?.[stage.set]) ?? [], { settled, failed, shot: shown } = stage?.status ?? {};
  return { there: !shot || (settled && !failed && shown === shot), failed: !!failed, idle: window.idleStill.size === 0 };
}

/** Serves a built site as the suites have it, and gives its address to `use`. */
async function served(dist, use) {
  const free = createServer().listen(0, "127.0.0.1");
  await once(free, "listening");
  const { port } = free.address();
  await new Promise((done) => free.close(done));
  const server = spawn(process.execPath, [fileURLToPath(new URL("../tests/serve.mjs", import.meta.url)), dist, String(port)], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    const [said] = await Promise.race([once(server.stdout, "data"), once(server, "exit").then(([code]) => { throw Error(`the server ended with ${code}`); })]);
    if (!String(said).startsWith("serving")) throw Error(`the server says ${said}`);
    return await use(`http://127.0.0.1:${port}`);
  } finally {
    server.kill();
  }
}

/** The files that a phone is sent on its way, by their whole path, with the bytes of
 * each. */
export function visit(browser, dist, screen, addresses = VISIT, script = true) {
  return served(dist, async (site) => {
    const context = await browser.newContext({ viewport: screen, screen, deviceScaleFactor: 2, isMobile: true, hasTouch: true, javaScriptEnabled: script });
    try {
      await context.addInitScript(watchIdle);
      const page = await context.newPage(), files = new Map(), under = new Set(), wrong = [];
      const ours = (request) => request.url().startsWith(site), path = (request) => new URL(request.url()).pathname;
      let last = Date.now();
      page.on("request", (request) => { if (ours(request)) { under.add(request); last = Date.now(); } });
      const over = (request) => { under.delete(request); last = Date.now(); };
      page.on("requestfinished", over);
      page.on("requestfailed", (request) => { over(request); if (ours(request)) wrong.push(`${path(request)}: ${request.failure()?.errorText}`); });
      page.on("response", (response) => {
        if (!ours(response.request())) return;
        if (!response.ok()) return void wrong.push(`${path(response.request())}: ${response.status()}`);
        files.set(path(response.request()), Number(response.headers()["content-length"]));
      });
      /** Waits until the page is where it is going and has been quiet for a while. */
      async function settled(address) {
        const late = Date.now() + 30_000;
        for (;;) {
          const { there, idle, failed } = script ? await page.evaluate(arrival, address) : { there: page.url() === site + address, idle: true };
          if (failed || wrong.length) throw Error(`at ${address}: ${wrong.join(", ") || "its picture failed"}`);
          if (!there || !idle || under.size) last = Date.now();
          else if (Date.now() - last > QUIET) return;
          if (Date.now() > late) throw Error(`at ${address}: ${!there ? "the visit does not arrive" : `it is never quiet, with ${[...under].map(path).join(", ") || "something to do when idle"}`}`);
          await page.waitForTimeout(50);
        }
      }
      await page.goto(`${site}/`);
      if (!script) {
        await settled("/");
        for (const address of addresses) {
          await page.goto(site + address);
          await settled(address);
        }
        return files;
      }
      await page.waitForFunction(() => document.querySelector("the-rig")?.navigator);
      await settled("/");
      const began = await page.evaluate(() => performance.timeOrigin);
      for (const address of addresses) {
        await page.evaluate((address) => {
          const link = Object.assign(document.createElement("a"), { href: address });
          document.body.append(link);
          link.click();
          link.remove();
        }, address);
        await settled(address);
      }
      if ((await page.evaluate(() => performance.timeOrigin)) !== began) throw Error("a page was loaded again on the way, so this is no visit within the Rig");
      return files;
    } finally {
      await context.close();
    }
  });
}

/** A path without the hash of what is in the file. */
const plain = (path) => path.replace(/^(\/_astro\/.+)\.[\w-]{8}(\.\w+)$/, "$1$2").replace(/^(\/rig)\.[0-9a-f]+(\.json)$/, "$1$2").replace(/^(\/frames\/.+)\.[0-9a-f]{12}(\.\w+)$/, "$1$2");

/** What is different from one visit's files to another's. A file is the same one where
 * its path is, or where each has one of its name but for the hash. Any other came or
 * went, and has its whole path. */
export function changes(is, was) {
  const now = Map.groupBy(is.keys(), plain), then = Map.groupBy(was.keys(), plain), found = [];
  for (const name of new Set([...now.keys(), ...then.keys()])) {
    const [came, went] = [now.get(name) ?? [], then.get(name) ?? []];
    if (came.length === 1 && went.length === 1) found.push({ name, by: is.get(came[0]) - was.get(went[0]), what: "" });
    else for (const path of new Set([...came, ...went]))
      found.push({ name: path, by: (is.get(path) ?? 0) - (was.get(path) ?? 0), what: !was.has(path) ? "new" : !is.has(path) ? "gone" : "" });
  }
  return found.filter(({ by, what }) => by || what).sort((a, b) => b.by - a.by);
}

const n = (bytes) => bytes.toLocaleString("en-GB"), signed = (bytes) => (bytes > 0 ? "+" : "") + n(bytes);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { dist, against, addresses } = asked(process.argv.slice(2));
  console.log(`The visit: / ${addresses.join(" ")}\n`);
  const browser = await chromium.launch();
  try {
    const sum = (files, of) => [...files].reduce((total, [name, bytes]) => total + (of(name) ? bytes : 0), 0);
    for (const script of [true, false]) for (const [way, screen] of Object.entries(WAYS)) {
      const [is, was] = await Promise.all([dist, ...(against ? [against] : [])].map((site) => visit(browser, site, screen, addresses, script)));
      console.log(`A phone ${way}${script ? "" : ", script off"}, ${is.size} files${was ? `, against ${was.size} of ${against}` : ""}:`);
      for (const [kind, of] of Object.entries(KINDS)) console.log(`  ${kind.padEnd(18)} ${n(sum(is, of)).padStart(11)}${was ? `  ${signed(sum(is, of) - sum(was, of)).padStart(8)}` : ""}`);
      for (const { name, by, what } of was ? changes(is, was) : []) console.log(`    ${signed(by).padStart(8)}  ${name}${what && `  ${what}`}`);
      console.log("");
    }
  } finally {
    await browser.close();
  }
}
