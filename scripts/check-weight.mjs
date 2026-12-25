#!/usr/bin/env node
// The three weights of docs/technical-designs/the-scene.yml, `budgets`, and the
// fonts' own, held on a strict build. For every Rig page on the desk it adds up
// what the page names, compressed as tests/serve.mjs sends it, and fails over:
//
// - 150 kB for the page, its style and its picture, which is what comes before
//   the picture paints;
// - 55 kB for the fonts;
// - 450 kB for the script, with every chunk the page can come to ask for;
// - 1 MB for all of it and the data file, before the Rig can be used.
//
// The container's page has a small picture beside each of its steps for whoever
// has no Rig beside them. They are marked to load lazily, and a browser has them
// all before the Rig can be used, so they count toward the 1 MB unless the style
// hides them at every size of a desk's window (docs/technical-designs/frames.yml,
// `the-containers-step-pictures`). desk-style.mjs reads that from the built style.
//
// It also holds a desk picture to its limit, 142 kB for step 11 of the
// workspace container. It reports a phone's page too, which has no limit here:
// what it transfers may not grow, and `--against` says whether it has.
//
// The sums are from the files and not from a browser. tests/site/live-weight.spec.ts
// holds them to what Chromium transfers.
//
//   node scripts/check-weight.mjs [dist] [--against another dist] [--json file]
//
// The page and its style have 8 kB of the 150 in the feature document. The check
// says which pages are over that, and does not fail on it.
//
// scripts/check-dist.mjs runs it as the last step of a build.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";
import { hiddenOnDesk } from "./desk-style.mjs";

export const LIMITS = { painted: 150_000, fonts: 55_000, script: 450_000, usable: 1_000_000 };
const picture = (file) => (file.startsWith("container-step-11.") ? 142_000 : 120_000);
/** Only a desk asks for these chunks, and for what only they name. */
const LIVE = /^live\.[^/]+\.js$/, READER = /^reader\.[^/]+\.js$/;
/** A phone's page is set in the letters it has. The style names fonts for a desk. */
const FONT = /\.woff2$/;
/** The navigation spike's stand-in stages, which the site never asks for. */
const SPIKE = /^stage\.[^/]+\.js$/;
/** What the feature document gives the page and its style, of the 150 kB. */
export const WORDS = 8_000;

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
  /** Those files, and those they name in their turn. */
  function reached(text, skip) {
    const found = new Set(), next = names(text);
    for (let name; (name = next.pop()); ) {
      if (found.has(name) || skip.some((pattern) => pattern.test(name))) continue;
      found.add(name);
      if (!/\.(js|css)$/.test(name)) continue;
      if (!named.has(name)) named.set(name, names(readFileSync(join(dist, "_astro", name), "utf8")));
      next.push(...named.get(name));
    }
    return [...found].map((name) => `_astro/${name}`);
  }

  // A picture's record is named by its shot. Its hash is its own.
  const records = new Map(readdirSync(join(dist, "frames"))
    .filter((name) => /\.phone\.\d+\..+\.json$/.test(name)).map((name) => [name.split(".")[0], `frames/${name}`]));

  /** All the style a page has. */
  const styleOf = (text) => reached(text, []).filter((name) => name.endsWith(".css")).map((name) => readFileSync(join(dist, name), "utf8")).join("\n");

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
    const weights = (shown, more = [], skip = []) => {
      const files = reached(text, [SPIKE, ...skip]);
      const of = (type) => files.filter((name) => name.endsWith(type));
      const words = size(file) + sum(of(".css")), script = sum(of(".js")), fonts = sum(of(".woff2"));
      const painted = words + size(shown);
      return { words, picture: size(shown), painted, fonts, script, usable: painted + fonts + script + sum([data, ...more]) };
    };
    const directory = dirname(file);
    pages[directory === "." ? "/" : `/${directory}/`] = {
      picture: basename(desk),
      desk: weights(desk, hiddenOnDesk(styleOf(text), "still-small") ? [] : others),
      // The frames stage asks for its picture's record too.
      phone: weights(phone, [records.get(basename(phone).split(".")[0])], [LIVE, READER, FONT]),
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
  if (!readdirSync(join(dist, "_astro")).some((name) => LIVE.test(name))) failures.push("the live Rig's script has another name than live.*.js, and a phone's weight was taken with it");
  const words = Object.entries(pages).map(([address, { desk }]) => ({ address, bytes: desk.words })).sort((a, b) => b.bytes - a.bytes);
  const wordy = `page and style: ${words[0]?.bytes} bytes at most (${words[0]?.address}), and ${words.filter(({ bytes }) => bytes > WORDS).length} of ${words.length} pages over the ${WORDS} of the feature document`;
  return { pages, most, wordy, failures };
}
const SAYS = { painted: "page, style and picture", fonts: "fonts", script: "script", usable: "everything before the Rig can be used" };

const n = (bytes) => bytes.toLocaleString("en-GB");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const after = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const dist = resolve(args[0]?.startsWith("--") || !args[0] ? join(root, "dist") : args[0]);
  const { pages, most, wordy, failures } = checkWeight(dist);
  console.log(`${relative(process.cwd(), dist) || "."}: ${Object.keys(pages).length} Rig pages\n\nOn the desk, the most of any page:`);
  for (const [what, { bytes, address }] of Object.entries(most))
    console.log(`  ${SAYS[what].padEnd(38)} ${n(bytes).padStart(9)} of ${n(LIMITS[what]).padStart(9)}, ${n(LIMITS[what] - bytes).padStart(9)} left  (${address})`);
  console.log(`  ${wordy}`);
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
