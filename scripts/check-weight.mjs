#!/usr/bin/env node
// The three weights of docs/technical-designs/the-scene.yml, `budgets`, and the
// fonts' own, held on a strict build. For every Rig page on the desk it adds up
// what the page names, compressed as tests/serve.mjs sends it, and fails over:
//
// - 150 kB for the page, its style and its picture, which is what comes before
//   the picture paints, 12 kB of it for the page and its style;
// - 55 kB for the fonts;
// - 450 kB for the script, with every chunk the page can come to ask for;
// - 1 MB for all of it and the data file, before the Rig can be used.
//
// The container's page has a small picture beside each of its steps for whoever
// has no Rig beside them. They are marked to load lazily, and a browser has them
// all before the Rig can be used, so they count toward the 1 MB unless the style
// is one that desk-style.mjs knows to hide them on every desk
// (docs/technical-designs/frames.yml, `the-containers-step-pictures`).
//
// It also holds a desk picture to its limit, 138 kB, and 140 for step 11 of the
// workspace container. It reports a phone's page too, which has no limit here:
// what it transfers may not grow, and `--against` says whether it has.
//
// The sums are from the files and not from a browser. tests/site/live-weight.spec.ts
// holds them to what Chromium transfers.
//
//   node scripts/check-weight.mjs [dist] [--against another dist] [--json file]
//
// scripts/check-dist.mjs runs it as the last step of a build.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";
import { hiddenOnDesk, wordsOf } from "./desk-style.mjs";

export const LIMITS = { words: 12_000, painted: 150_000, fonts: 55_000, script: 450_000, usable: 1_000_000 };
const picture = (file) => (file.startsWith("container-step-11.") ? 140_000 : 138_000);
/** The one chunk that a phone asks for once the page is there. Every other that is
 * imported as it is needed is a desk's, and so are the fonts that the style names. */
const ELEMENT = /^the-rig\.[^/]+\.js$/;
/** The navigation spike's stand-in stages, which the site never asks for. */
const SPIKE = /^stage\.[^/]+\.js$/;

/** The styles that the scripts bring, as they are written. */
const RIG = join(dirname(fileURLToPath(import.meta.url)), "../src/rig");
const BROUGHT = readdirSync(RIG, { recursive: true }).filter((name) => name.endsWith(".ts"))
  .flatMap((name) => [...readFileSync(join(RIG, name), "utf8").matchAll(/from "([^"]+\.css)\?inline"/g)].map(([, css]) => readFileSync(join(RIG, dirname(name), css), "utf8")));

/** What each Rig page of a built site transfers, by address. */
export function weigh(dist) {
  const sent = new Map();
  /** A file's bytes on the wire. */
  function size(path) {
    if (!sent.has(path)) {
      const body = readFileSync(join(dist, path));
      sent.set(path, /\.(html|js|css|json)$/.test(path)
        ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length : body.length);
    }
    return sent.get(path);
  }
  const sum = (paths) => [...paths].reduce((total, path) => total + size(path), 0);

  const assets = readdirSync(join(dist, "_astro"));
  const named = new Map();
  /** The built scripts, styles and fonts that a text names. */
  const names = (text) => assets.filter((name) => text.includes(name));
  const textOf = (name) => readFileSync(join(dist, "_astro", name), "utf8");
  /** Those files, and those they name in their turn. */
  function reached(text) {
    const found = new Set(), next = names(text);
    for (let name; (name = next.pop()); ) {
      if (found.has(name) || SPIKE.test(name)) continue;
      found.add(name);
      if (!/\.(js|css)$/.test(name)) continue;
      if (!named.has(name)) named.set(name, names(textOf(name)));
      next.push(...named.get(name));
    }
    return [...found].map((name) => `_astro/${name}`);
  }
  /** The files of the page itself, what its scripts import before they run, and the
   * Rig's element with the same: all that a phone asks for of these. */
  function phones(text) {
    const found = new Set(), next = [...names(text), ...assets.filter((name) => ELEMENT.test(name))];
    for (let name; (name = next.pop()); ) {
      if (found.has(name)) continue;
      found.add(name);
      if (name.endsWith(".js")) next.push(...[...textOf(name).matchAll(/(?:\bfrom|\bimport)\s*"\.\/([^"]+)"/g)].map(([, file]) => file));
    }
    return [...found].map((name) => `_astro/${name}`);
  }

  // A picture's record is named by its shot. Its hash is its own.
  const records = new Map(readdirSync(join(dist, "frames"))
    .filter((name) => /\.phone\.\d+\..+\.json$/.test(name)).map((name) => [name.split(".")[0], `frames/${name}`]));

  /** The style a page has, in its files and in itself. */
  const styles = (text) => [...reached(text).filter((name) => name.endsWith(".css")).map((name) => readFileSync(join(dist, name), "utf8")),
    ...[...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css)];

  const pages = {};
  for (const file of readdirSync(dist, { recursive: true }).filter((file) => basename(file) === "index.html")) {
    const text = readFileSync(join(dist, file), "utf8");
    const data = /<the-rig[^>]*\sdata-rig="\/([^"]+)"/.exec(text)?.[1];
    const still = /<source[^>]*\ssrcset="\/([^"]+)"[^>]*>\s*<img[^>]*\sdata-frame-img[^>]*?\ssrc="\/([^"]+)"/.exec(text);
    // A note has neither, and nor does a page of the spike or the proof. A Rig
    // page that lacks one is check-dist's to report, by the list of addresses.
    if (!data || !still) continue;
    const [, phone, desk] = still;
    const others = new Set([...text.matchAll(/<img[^>]*\sdata-frame-img[^>]*?\ssrc="\/([^"]+)"/g)].map(([, src]) => src));
    others.delete(desk);
    const weights = (shown, more, files) => {
      const of = (type) => files.filter((name) => name.endsWith(type));
      const words = size(file) + sum(of(".css")), script = sum(of(".js")), fonts = sum(of(".woff2"));
      const painted = words + size(shown);
      return { words, picture: size(shown), painted, fonts, script, usable: painted + fonts + script + sum([data, ...more]) };
    };
    const directory = dirname(file), record = records.get(basename(phone).split(".")[0]);
    pages[directory === "." ? "/" : `/${directory}/`] = {
      picture: basename(desk),
      desk: weights(desk, others.size && hiddenOnDesk(styles(text), wordsOf(text, "still-small"), BROUGHT) ? [] : others, reached(text)),
      // The frames stage asks for its picture's record too.
      phone: weights(phone, [record], phones(text)),
      /** Each file that a phone asks for, with its bytes. */
      phoneFiles: Object.fromEntries([file, phone, record, data, ...phones(text)].map((path) => [path, size(path)])),
    };
  }
  return pages;
}

/** What of a built site is over its limit, and a line that says where it stands. */
export function checkWeight(dist) {
  const pages = weigh(dist), failures = [];
  const most = Object.fromEntries(Object.keys(LIMITS).map((what) => [what, { bytes: 0, address: "" }]));
  for (const [address, { desk }] of Object.entries(pages))
    for (const [what, limit] of Object.entries(LIMITS)) {
      if (desk[what] > most[what].bytes) most[what] = { bytes: desk[what], address };
      if (desk[what] > limit) failures.push(`${address} has ${desk[what]} bytes of ${SAYS[what]}, over ${limit}`);
    }
  for (const name of readdirSync(join(dist, "frames")).filter((name) => /\.desk\.\d+\..+\.webp$/.test(name))) {
    const { size } = statSync(join(dist, "frames", name));
    if (size > picture(name)) failures.push(`frames/${name} is ${size} bytes, over ${picture(name)}`);
  }
  if (!Object.keys(pages).length) failures.push("no Rig page was weighed");
  if (!readdirSync(join(dist, "_astro")).some((name) => ELEMENT.test(name))) failures.push("the Rig's element has another name than the-rig.*.js, and a phone's weight is without it");
  return { pages, most, failures };
}
const SAYS = { words: "page and style", painted: "page, style and picture", fonts: "fonts", script: "script", usable: "everything before the Rig can be used" };

const n = (bytes) => bytes.toLocaleString("en-GB");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const after = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const dist = resolve(args[0]?.startsWith("--") || !args[0] ? join(root, "dist") : args[0]);
  const { pages, most, failures } = checkWeight(dist);
  console.log(`${relative(process.cwd(), dist) || "."}: ${Object.keys(pages).length} Rig pages\n\nOn the desk, the most of any page:`);
  for (const [what, { bytes, address }] of Object.entries(most))
    console.log(`  ${SAYS[what].padEnd(38)} ${n(bytes).padStart(9)} of ${n(LIMITS[what]).padStart(9)}, ${n(LIMITS[what] - bytes).padStart(9)} left  (${address})`);
  const against = after("--against");
  if (against) {
    const before = weigh(resolve(against));
    const grown = Object.keys(pages).map((address) => ({ address, was: before[address]?.phone, is: pages[address].phone })).filter(({ was }) => was);
    const change = ({ was, is }) => is.usable - was.usable;
    console.log(`\nOn a phone, against ${relative(process.cwd(), resolve(against))}: ${grown.filter((page) => change(page) > 0).length} of ${grown.length} pages grew. Each without its picture, and the change:`);
    for (const page of grown.sort((a, b) => change(b) - change(a)).filter((page, i, all) => i < 3 || i >= all.length - 1 || page.address === "/"))
      console.log(`  ${page.address.padEnd(38)} ${n(page.was.usable - page.was.picture).padStart(9)} → ${n(page.is.usable - page.is.picture).padStart(9)}, ${change(page) > 0 ? "+" : ""}${n(change(page))}`);
  }
  if (after("--json")) writeFileSync(resolve(after("--json")), JSON.stringify({ limits: LIMITS, most, pages, failures }, null, 2) + "\n");
  if (failures.length) {
    console.error(failures.slice(0, 40).join("\n"));
    process.exit(1);
  }
}
