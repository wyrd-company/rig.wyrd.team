#!/usr/bin/env node
// The build's last step: reads what was built. As
// docs/technical-designs/content-and-pages.yml, `the-check`, gives it, it
// fails when:
//
// - a path in dist is not in the table of `build-and-deploy`: a page for
//   each address, the 404 page, hashed script and style, hashed frames and
//   records, the data file, the sitemap and the headers (and the two
//   favicons, which the table does not list; see the spike's findings);
// - an address on the list was not built, or a page was built that is not
//   on the list, so nothing from the proof or the navigation spike passes;
// - a link inside the site names a page or file that was not built, or a
//   fragment that is not an id on that page;
// - a Rig page lacks its words element for its own address, its frame, or
//   its data attribute naming a built data file;
// - a page, a phone picture or the phone set is over its byte limit;
// - with --deploy, the build came from a tree with uncommitted changes;
// - a page links to an address outside the site that is not under a source
//   `src/content/rig/links.yml` marks public, or any file holds an address
//   under a source the file does not mark public, or under a source the notes
//   cite that the file does not list (`links-out`). Addresses are found as
//   text, not only as links, so an address left in a comment, an attribute or
//   a script fails too.
//
//   node scripts/check-dist.mjs [dist] [--deploy] [--json report.json] [--links file]
//
// `--links` reads another list than the checkout's (the suite's fixture).

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { dirname, join, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { rigAddresses } from "../src/rig/shots.ts";
import { site } from "../src/rig/routes.ts";
import { LIMITS as PICTURES, pictureLimit } from "./encode-frame.mjs";
import { addressesIn, bare, isOutside, isUnder, mayLink, readLinks, sourceOf, unlistedName } from "../src/rig/links.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const valueOf = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const dist = resolve(args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--json" && args[args.indexOf(a) - 1] !== "--links") ?? join(root, "dist"));
const linksFile = valueOf("--links") ? resolve(valueOf("--links")) : join(root, "src/content/rig/links.yml");
const OWN = "https://rig.wyrd.team";
const sources = readLinks(linksFile);
const deploy = args.includes("--deploy");
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;

/** Byte limits. The pictures' are the renderer's own; a
 * page's is this check's own, since no design gives one: a further view is
 * 160 kB for a picture (at most 150 kB), its record and its page, so a page
 * compressed is held to 10 kB. */
const LIMITS = { page: 10_000, ...PICTURES };
/** A page, its style and its desk picture together, and what of that the page
 * and its style may take, as the-scene.yml's `budgets` has them. The picture is the AVIF, which nearly every browser takes;
 * the WebP beside it is smaller, and has its own limit. */
const FIRST_PAINT = 150_000, PAGE_AND_STYLE = 12_000;

const ALLOWED = [
  /^(.+\/)?index\.html$/,
  /^404\.html$/,
  /^_astro\/[^/]+\.[A-Za-z0-9_-]{8}\.(js|css|woff2)$/,
  /^frames\/[^/]+\.(phone|desk)\.\d+\.[0-9a-f]{12}\.(webp|json)$/,
  /^frames\/[^/]+\.desk\.\d+\.[0-9a-f]{12}\.avif$/,
  /^rig\.[0-9a-f]{10}\.json$/,
  /^sitemap\.xml$/,
  /^_headers$/,
  /^favicon\.(svg|ico)$/,
];

const failures = [];
const fail = (s) => failures.push(s);

// Every file in dist.
const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else files.push(relative(dist, path).split("\\").join("/"));
  }
};
walk(dist);
const fileSet = new Set(files);
// The proof's and the spike's routes first, one line for each.
for (const top of ["proof", "spike"]) {
  const theirs = files.filter((f) => f.startsWith(`${top}/`));
  if (theirs.length) fail(`dist holds ${theirs.length} files under /${top}/, the ${top}'s: ${theirs.slice(0, 3).join(", ")}${theirs.length > 3 ? ", …" : ""}`);
}
for (const f of files) if (!/^(proof|spike)\//.test(f) && !ALLOWED.some((re) => re.test(f))) fail(`${f} is not on the table of what dist may hold`);

// The address list: the 189 Rig addresses and the seven notes.
const read = (p) => yaml.load(readFileSync(join(root, "src/content/rig", p), "utf8"));
const parts = read("parts.yml");
const wires = Object.fromEntries(Object.keys(read("wires.yml")).map((w) => [w, []]));
const rig = rigAddresses({ parts, wires });
const notes = readdirSync(join(root, "docs/foundation")).filter((f) => f.endsWith(".md"))
  .map((f) => site.addressOf({ note: f.replace(/\.md$/, "").toLowerCase() }));
const addresses = new Set([...rig, ...notes]);
const pageOf = (address) => `${address.slice(1)}index.html`;
const pages = files.filter((f) => f.endsWith("index.html")).map((f) => `/${f.slice(0, -"index.html".length)}`);
for (const a of addresses) if (!fileSet.has(pageOf(a))) fail(`${a} is on the list and was not built`);
for (const p of pages) if (!addresses.has(p) && !/^\/(proof|spike)\//.test(p)) fail(`${p} was built and is not on the address list`);
if (!fileSet.has("404.html")) fail("404.html was not built");

// Parse every page: its ids, its links, and what a Rig page must hold.
const html = new Map();
const ids = new Map();
for (const f of [...files.filter((f) => f.endsWith(".html"))]) {
  const text = readFileSync(join(dist, f), "utf8");
  html.set(f, text);
  ids.set(f, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
}
let links = 0, anchors = 0, outside = 0, shownOut = 0, heaviest = 0;
const outsideFailures = new Map();
const target = (path) => {
  if (path.endsWith("/")) return pageOf(path);
  return path.slice(1);
};
for (const [f, text] of html) {
  const here = f === "404.html" ? "/404.html" : `/${f.slice(0, -"index.html".length)}`;
  const urls = [
    ...[...text.matchAll(/\s(?:href|src|data-rig)="([^"]*)"/g)].map((m) => m[1]),
    ...[...text.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(/\s+/)[0])),
  ];
  for (const raw of urls) {
    if (!raw) continue;
    if (isOutside(raw.replace(/&amp;/g, "&"))) {
      const address = raw.replace(/&amp;/g, "&");
      if (!isUnder(address, OWN) && !mayLink(sources, address)) {
        const source = sourceOf(sources, address);
        const what = source ? `${source.name}, which links.yml does not mark public` : `a source links.yml does not list (on ${bare(address).split(/[/?#]/)[0]})`;
        const key = `${here} links outside the site to ${what}`;
        outsideFailures.set(key, (outsideFailures.get(key) ?? 0) + 1);
        outside += 1;
      } else if (!isUnder(address, OWN)) shownOut += 1;
      continue;
    }
    const url = new URL(raw.replace(/&amp;/g, "&"), `https://site${here}`);
    const file = target(url.pathname);
    links += 1;
    if (url.pathname.startsWith("/spike/") || url.pathname.startsWith("/proof/")) fail(`${here} links to ${raw}, the spike's or the proof's`);
    if (!fileSet.has(file)) {
      fail(`${here} links to ${raw}, which was not built`);
      continue;
    }
    if (url.hash && file.endsWith(".html")) {
      anchors += 1;
      if (!ids.get(file)?.has(decodeURIComponent(url.hash.slice(1)))) fail(`${here} links to ${raw}, and ${url.pathname} has no id ${url.hash.slice(1)}`);
    }
  }
  // A Rig page: its words for its own address, its frame and its data.
  if (rig.includes(here)) {
    const words = new RegExp(`<article[^>]*\\sdata-words[^>]*\\sdata-address="${here.replace(/[/.]/g, "\\$&")}"`).test(text)
      || new RegExp(`<article[^>]*\\sdata-address="${here.replace(/[/.]/g, "\\$&")}"[^>]*\\sdata-words`).test(text);
    if (!words) fail(`${here} has no words element for its address`);
    if (!/<img[^>]*\sdata-frame-img/.test(text)) fail(`${here} has no frame`);
    // Every picture is one element: the AVIF as a typed source a browser may
    // pass over, and a WebP it falls to. A browser fetches one of them.
    const pictures = text.match(/<picture>.*?<\/picture>/gs) ?? [];
    if (!pictures.length || !pictures.every((p) => /<source type="image\/avif" srcset="[^"]+\.desk\.[^"]+\.avif"/.test(p) && /<img[^>]*\ssrc="[^"]+\.desk\.[^"]+\.webp"/.test(p)))
      fail(`${here} has a picture without its AVIF or its WebP`);
    const data = /<the-rig[^>]*\sdata-rig="\/(rig\.[0-9a-f]+\.json)"/.exec(text)?.[1];
    if (!data || !fileSet.has(data)) fail(`${here} has no data attribute naming a built data file`);
  }
  const size = gzipSync(text).length;
  if (size > LIMITS.page) fail(`${here} is ${size} bytes compressed, over ${LIMITS.page}`);
  if (rig.includes(here)) {
    const styles = [...text.matchAll(/<link[^>]*\srel="stylesheet"[^>]*>/g)].map((m) => /\shref="\/([^"]+)"/.exec(m[0])?.[1]);
    const picture = /<source type="image\/avif" srcset="\/([^"]+)"/.exec(text)?.[1];
    if ([...styles, picture].every((f) => fileSet.has(f))) {
      const words = size + styles.reduce((n, f) => n + gzipSync(readFileSync(join(dist, f))).length, 0);
      const first = words + statSync(join(dist, picture)).size;
      if (words > PAGE_AND_STYLE) fail(`${here} is ${words} bytes with its style, over ${PAGE_AND_STYLE}`);
      if (first > FIRST_PAINT) fail(`${here} is ${first} bytes with its style and its desk picture, over ${FIRST_PAINT}`);
      heaviest = Math.max(heaviest, first);
    }
  }
}

for (const [key, n] of outsideFailures) fail(n === 1 ? key : `${key} (${n} links)`);

// The links out, as text: no file may hold an address under a source that is
// not marked public, whether as a link, an attribute, a comment or a word.
// What is looked for is each such source's address prefix, and for a source
// the notes cite that the file does not list, its host and, for GitHub, its
// owner and repository. Addresses are compared without their scheme and in
// lower case.
const needles = new Map();
for (const s of sources) if (!s.public) needles.set(bare(s.prefix), s.name);
const cited = [
  ...readdirSync(join(root, "docs/foundation")).filter((f) => f.endsWith(".md")).flatMap((f) => addressesIn(readFileSync(join(root, "docs/foundation", f), "utf8"))),
  ...Object.values(parts).map((p) => p.docs).filter(Boolean),
];
for (const a of cited) if (!sourceOf(sources, a)) needles.set(bare(unlistedName(a)), `a source links.yml does not list (on ${bare(a).split(/[/?#]/)[0]})`);
const TEXT = /\.(html|json|xml|txt|svg|js|mjs|css|webmanifest|map)$|(^|\/)_headers$/;
let held = 0;
// Hosts that appear in a file as a name and not as an address to follow.
const NAMESPACES = new Set(["w3.org", "sitemaps.org"]);
const strays = new Map();
for (const f of files.filter((f) => TEXT.test(f))) {
  const text = f.endsWith(".html") ? html.get(f) : readFileSync(join(dist, f), "utf8");
  const plain = text.replace(/&amp;/g, "&").replace(/\\\//g, "/");
  const lower = plain.toLowerCase();
  // Any address with a scheme, anywhere in the file, is the site's own, under a
  // source marked public, or a namespace: so a source nobody listed has none.
  for (const m of plain.matchAll(/https?:\/\/[^\s"'<>)\\\]]+/g)) {
    const address = m[0].replace(/[.,;:]+$/, "");
    const host = bare(address).split(/[/?#:]/)[0];
    if (isUnder(address, OWN) || mayLink(sources, address) || NAMESPACES.has(host)) continue;
    const key = `${f} holds an address on ${host}, which is not under a source links.yml marks public`;
    strays.set(key, (strays.get(key) ?? 0) + 1);
  }
  for (const [needle, name] of needles) {
    const n = lower.split(needle).length - 1;
    if (n) {
      held += n;
      fail(`${f} holds ${n} address${n === 1 ? "" : "es"} under ${name}, which links.yml does not mark public`);
    }
  }
}

for (const [key, n] of strays) fail(n === 1 ? key : `${key} (${n} addresses)`);

// The frames: every picture against its own limit, and the phone set. On the
// desk that is the AVIF and the WebP a browser without AVIF is given instead.
let phoneSet = 0;
for (const f of files) {
  const [, id, set] = /^frames\/([^/.]+\.(phone|desk)\.\d+)\..+\.(?:avif|webp)$/.exec(f) ?? [];
  if (!id) continue;
  const size = statSync(join(dist, f)).size;
  if (set === "phone") phoneSet += size;
  if (size > pictureLimit(id)) fail(`${f} is ${size} bytes, over ${pictureLimit(id)}`);
}
if (phoneSet > LIMITS.phoneSet) fail(`the phone set is ${phoneSet} bytes, over ${LIMITS.phoneSet}`);

// The build's identity.
const build = /<meta name="rig-build" content="([^"]+)"/.exec(html.get("index.html") ?? "")?.[1] ?? "";
// A deployment's build names its commit and nothing else: not `unversioned`,
// not a tree with uncommitted changes.
if (deploy && !/^[0-9a-f]{7,40}$/.test(build ?? "")) fail(`the build ${build || "(none)"} is not from a clean checkout of a commit`);

const bytes = files.reduce((n, f) => n + statSync(join(dist, f)).size, 0);
const pageSizes = [...html].map(([f, t]) => [f, gzipSync(t).length]).sort((a, b) => b[1] - a[1]);
const report = {
  build,
  files: files.length,
  pages: pages.length,
  bytes,
  links,
  anchors,
  byKind: {
    html: files.filter((f) => f.endsWith(".html")).length,
    astro: files.filter((f) => f.startsWith("_astro/")).length,
    frames: files.filter((f) => f.startsWith("frames/")).length,
    framesBytes: files.filter((f) => f.startsWith("frames/")).reduce((n, f) => n + statSync(join(dist, f)).size, 0),
  },
  phoneSet,
  linksOut: { sourcesPublic: sources.filter((s) => s.public).map((s) => s.slug), shown: shownOut, addressesHeldOfNonPublic: held },
  largestPages: pageSizes.slice(0, 5),
  failures,
};
if (jsonOut) writeFileSync(resolve(jsonOut), JSON.stringify(report, null, 2) + "\n");
console.log(`check-dist: ${files.length} files, ${pages.length} pages, ${(bytes / 1e6).toFixed(2)} MB; ${links} links and ${anchors} anchors checked; ${shownOut} links out shown, ${sources.filter((s) => s.public).length} of ${sources.length} sources public, ${held} non-public addresses held; phone set ${phoneSet} bytes; heaviest desk page with its style and picture ${heaviest} bytes; build ${build}`);
if (failures.length) {
  console.error(failures.slice(0, 60).join("\n"));
  if (failures.length > 60) console.error(`… and ${failures.length - 60} more`);
  process.exit(1);
}
