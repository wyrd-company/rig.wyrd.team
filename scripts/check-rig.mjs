#!/usr/bin/env node
// The build's first step: the content, the relations and the routes agree.
// A part of docs/technical-designs/content-and-pages.yml, `the-check`:
//
// - the collections are what the copy and the relations generate;
// - two parts do not share a name;
// - a callout, a `speaks_to`, a neighbour or a wire's step names a part or a
//   wire, `visitor` excepted;
// - a frame record names parts, the visitor or a numbered step of its own wire;
// - `on` keeps the table of kinds, names a part, and forms no cycle, and
//   every part has `on` or `on_unknown`.
//
// Registration is strict by default and reported for each level.
// Each route follows its written steps and names its cabin fitting and open end.
//
// The links out: `src/content/rig/links.yml` lists by hand the sources that
// may be linked. This check reads it, lists every outside address in the
// foundation notes by source with a count (a source the file does not list is
// named and counted, not failed: it is shown as text), counts the plates'
// source rows by source, and fails on a `docs` address that is not under a
// source the file marks public, or on a file that does not parse.
//
//   node scripts/check-rig.mjs [--links file] [--frames directory] [--list] [--strict]
//
// `--links` reads another list than the checkout's (the suite's fixture);
// `--frames` reads frame records from another directory;
// `--list` prints every distinct outside address under its source.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { onProblems } from "../src/rig/kinds.ts";
import { stepMark, wireShot } from "../src/rig/shots.ts";
import { cabinPorts, inspectRoutes, stepWaypoint } from "../src/scene/routes.js";
import { inspectSpans } from "../src/scene/fittings.js";
import { sceneDefinitions } from "../src/scene/discover.node.js";
import { registry, unknownDefinitions } from "../src/scene/registry.js";
import { addressesIn, bySource, linkProblems, readLinks, sourceNamed } from "../src/rig/links.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const argPath = (name, fallback) => args.includes(name) ? resolve(args[args.indexOf(name) + 1]) : join(root, fallback);
const linksFile = argPath("--links", "src/content/rig/links.yml");
const framesDir = argPath("--frames", "public/frames");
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
const stepsByShot = new Map();
for (const [slug, wire] of Object.entries(wires)) {
  stepsByShot.set(wireShot(slug), new Set(wire.steps.map((_, i) => stepMark(slug, i + 1))));
  for (const s of wire.steps) if (s.at !== "visitor" && !parts[s.at]) problems.push(`${slug}'s step ${s.title} is at ${s.at}, which is not a part`);
  if (wire.gap && !parts[wire.gap.part]) problems.push(`${slug}'s gap names ${wire.gap.part}, which is not a part`);
}
// The registry can be checked before any frames have been rendered.
if (args.includes("--frames") || existsSync(framesDir)) {
  const index = JSON.parse(readFileSync(join(framesDir, "index.json"), "utf8"));
  for (const [name, item] of Object.entries(index)) {
    if (name === "flight" && typeof item === "string") continue;
    const match = /^(.+)\.(phone|desk)\.\d+$/.exec(name);
    if (!match || !item?.record) {
      problems.push("Invalid indexed frame: " + name);
      continue;
    }
    const [, shot, set] = match;
    const record = JSON.parse(readFileSync(join(framesDir, item.record), "utf8"));
    const steps = stepsByShot.get(shot);
    for (const key of Object.keys(record.parts)) {
      if (key !== "visitor" && !Object.hasOwn(parts, key) && !steps?.has(key))
        problems.push(`${set} ${shot}: unknown frame key ${key}`);
    }
  }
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

const defs = await sceneDefinitions();
const registered = registry(parts, defs);
function reportOmitted(subject, missing) {
  const message = `${subject} omitted; waiting for ${[...missing].join(", ")}`;
  problems.push(message);
}
for (const name of Object.keys(wires))
  if (!defs.routes.has(name)) problems.push(`Missing scene route: ${name}`);
for (const [name, route] of defs.routes) {
  const wire = wires[name];
  if (!wire) {
    problems.push(`Unknown scene route: ${name}`);
    continue;
  }
  if (route.steps.length !== wire.steps.length)
    problems.push(`${name} has ${route.steps.length} scene steps for ${wire.steps.length} written steps`);
  for (const [i, { at }] of wire.steps.entries()) {
    const point = stepWaypoint(route, i + 1);
    if ((point?.at ?? point?.ground ?? point?.open) !== at || (at === "visitor" && point?.ground !== at))
      problems.push(`${name}/${i + 1} needs a waypoint at ${at}`);
    const [cable, index] = Array.isArray(route.steps[i]) ? route.steps[i] : [];
    const before = route.steps[i - 1];
    if (point && before && cable) {
      const [lastCable, lastIndex] = Array.isArray(before) ? before : [Infinity];
      if (cable < lastCable || (cable === lastCable && index <= lastIndex))
        problems.push(`${name}/${i + 1} must follow the preceding step along the cables`);
    }
  }
  const port = cabinPorts[name];
  const cabin = stepWaypoint(route, route.cabin);
  if (!port || route.cabin !== port.step || !cabin || cabin.at !== port.waypoint.at ||
      cabin.open !== port.waypoint.open || cabin.fitting !== port.waypoint.fitting || cabin.offset)
    problems.push(`${name} must meet its cabin fitting ${port?.name} at step ${port?.step}`);
  const openEnds = [];
  for (const [c, cable] of route.cables.entries()) {
    if (cable.length < 2) problems.push(`${name} cable ${c + 1} needs two or more waypoints`);
    for (const [i, point] of cable.entries()) {
      if (point.ground && point.ground !== "visitor")
        problems.push(`${name} cable ${c + 1} names unknown ground point ${point.ground}`);
      if (point.at && !Object.hasOwn(parts, point.at))
        problems.push(`${name} cable ${c + 1} names unknown part ${point.at}`);
      if (point.open) {
        if (i !== cable.length - 1) problems.push(`${name} cable ${c + 1} continues past open end ${point.open}`);
        else openEnds.push(point.open);
      }
    }
  }
  if (wire.gap ? (openEnds.length !== 1 || openEnds[0] !== wire.gap.part) : openEnds.length)
    problems.push(wire.gap ? `${name} needs exactly one open cable end at ${wire.gap.part}` : `${name} has an open cable end without a written gap`);
}
try {
  for (const [wire, missing] of inspectRoutes(defs, registered).pending)
    reportOmitted("Wire " + wire, missing);
} catch (error) {
  problems.push(error.message);
}
for (const { slug, name, missing } of inspectSpans(registered))
  if (missing.size) reportOmitted(`Span ${slug}.${name}`, missing);
const unregistered = Object.keys(parts).filter(slug => !registered.has(slug));
for (const slug of defs.fallbacks.keys()) {
  const entry = registered.get(slug);
  if (entry?.carriers.every(carrier => registered.has(carrier)))
    problems.push(slug + " still defines a standing position after its carriers registered");
}
const strangers = unknownDefinitions(parts, defs);
if (strangers.length) problems.push("Unknown scene parts: " + strangers.join(", "));
if (unregistered.length)
  problems.push("Missing scene registrations: " + unregistered.join(", "));

console.log(`check-rig: ${Object.keys(parts).length} parts, ${Object.keys(places).length} places, ${Object.keys(wires).length} wires, ${notes.length} notes`);
for (const level of new Set(Object.values(parts).map(p => p.level))) {
  const slugs = Object.keys(parts).filter(s => parts[s].level === level);
  console.log(`check-rig: ${level}: ${slugs.filter(s => registered.has(s)).length} of ${slugs.length} parts registered`);
}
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
