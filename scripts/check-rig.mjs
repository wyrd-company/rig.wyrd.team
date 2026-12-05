#!/usr/bin/env node
// The build's first step: the content, the relations and the routes agree.
// A part of docs/technical-designs/content-and-pages.yml, `the-check`:
//
// - the collections are what the copy and the relations generate;
// - two parts do not share a name;
// - a callout, a `speaks_to`, a neighbour or a wire's step names a part or a
//   wire, `visitor` excepted;
// - `on` keeps the table of kinds, names a part, and forms no cycle, and
//   every part has `on` or `on_unknown`.
//
// Two of the design's rules wait on the scene: a part with no registration
// in the scene is reported here and does not fail, because the proof's
// scene names 82 of the 173 parts; and a wire's steps are not compared with
// the scene's routes, which the proof does not export as data.
//
// The links out: `src/content/rig/links.yml` lists by hand the sources that
// may be linked. This check reads it, lists every outside address in the
// foundation notes by source with a count (a source the file does not list is
// named and counted, not failed: it is shown as text), counts the plates'
// source rows by source, and fails on a `docs` address that is not under a
// source the file marks public, or on a file that does not parse.
//
//   node scripts/check-rig.mjs [--links file] [--list]
//
// `--links` reads another list than the checkout's (the suite's fixture);
// `--list` prints every distinct outside address under its source.

import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { onProblems } from "../src/rig/kinds.ts";
import { loadFrames } from "../src/rig/frames-store.ts";
import { addressesIn, bySource, linkProblems, readLinks, sourceNamed } from "../src/rig/links.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const linksFile = args.includes("--links") ? resolve(args[args.indexOf("--links") + 1]) : join(root, "src/content/rig/links.yml");
const read = (p) => yaml.load(readFileSync(join(root, "src/content/rig", p), "utf8"));

execFileSync("node", [join(root, "scripts/copy-to-collections.mjs"), "--check"], { stdio: "inherit", cwd: root });

const parts = read("parts.yml");
const places = read("places.yml");
const wires = read("wires.yml");
const problems = [];
const isThing = (s) => !!parts[s] || !!wires[s];

const names = new Map();
for (const [slug, p] of Object.entries(parts)) {
  if (names.has(p.name)) problems.push(`${slug} and ${names.get(p.name)} share the name ${p.name}`);
  names.set(p.name, slug);
  if (p.on === undefined && !p.on_unknown) problems.push(`${slug} has neither on nor on_unknown`);
  for (const s of p.speaks_to ?? []) if (!isThing(s)) problems.push(`${slug} speaks to ${s}, which is not a part or a wire`);
  for (const n of p.page?.neighbours ?? []) if (!isThing(n.slug)) problems.push(`${slug}'s page names ${n.slug}, which is not a part or a wire`);
}
problems.push(...onProblems(parts));
for (const [slug, place] of Object.entries(places)) {
  for (const c of place.callouts) if (!parts[c.part]) problems.push(`${slug}'s callout names ${c.part}, which is not a part`);
  if (place.part && !parts[place.part]) problems.push(`${slug} names its part ${place.part}, which is not a part`);
}
for (const [slug, wire] of Object.entries(wires)) {
  for (const s of wire.steps) if (s.at !== "visitor" && !parts[s.at]) problems.push(`${slug}'s step ${s.title} is at ${s.at}, which is not a part`);
  if (wire.gap && !parts[wire.gap.part]) problems.push(`${slug}'s gap names ${wire.gap.part}, which is not a part`);
}
const notes = readdirSync(join(root, "docs/foundation")).filter((f) => f.endsWith(".md"));

// The links out.
let links = [];
try {
  links = readLinks(linksFile);
} catch (e) {
  problems.push(e.message);
}
problems.push(...linkProblems(links, parts));
const addresses = notes.flatMap((n) => addressesIn(readFileSync(join(root, "docs/foundation", n), "utf8")));
const groups = bySource(links, addresses);
const rows = Object.values(parts).flatMap((p) => p.source_repo);
const rowsOf = (name) => rows.filter((r) => r.split(" · ")[0] === name).length;
const unlistedRows = [...new Set(rows.map((r) => r.split(" · ")[0]))].filter((n) => !sourceNamed(links, n));

// The scene's registry, as far as the frames' records show it.
const named = new Set();
const frames = loadFrames(join(root, "public/frames"));
for (const set of ["phone", "desk"]) for (const r of Object.values(frames.records[set])) for (const k of Object.keys(r.parts)) named.add(k);
const unregistered = Object.keys(parts).filter((s) => !named.has(s));
const strangers = [...named].filter((s) => s !== "visitor" && !parts[s]);
if (strangers.length) problems.push(`the scene registers ${strangers.join(", ")}, which the parts list does not have`);

console.log(`check-rig: ${Object.keys(parts).length} parts, ${Object.keys(places).length} places, ${Object.keys(wires).length} wires, ${notes.length} notes`);
console.log(`check-rig: the scene names ${Object.keys(parts).length - unregistered.length} of ${Object.keys(parts).length} parts; ${unregistered.length} have no registration (reported, not failed)`);
console.log(`check-rig: ${addresses.length} addresses outside the site in the notes, ${links.filter((s) => s.public).length} of ${links.length} listed sources marked public`);
for (const g of groups) {
  console.log(`check-rig:   ${g.name}: ${g.count} (${g.addresses.size} distinct), ${g.listed ? (g.public ? "public: shown as links" : "not public: shown as text") : "NOT IN links.yml: shown as text"}${g.listed ? `, ${rowsOf(g.name)} plate source rows` : ""}`);
  if (args.includes("--list")) for (const a of [...g.addresses].sort()) console.log(`check-rig:     ${a}`);
}
for (const name of unlistedRows) console.log(`check-rig:   ${name}: ${rowsOf(name)} plate source rows, NOT IN links.yml: shown as text`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
