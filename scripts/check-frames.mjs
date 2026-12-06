#!/usr/bin/env node
// The build's second step: the accepted frames are present, and `shotFor`
// finds a frame and its marks for every Rig address and every step in both
// frame sets. Writes a report of what resolved and what did not, by set and
// by reason.
//
//   node scripts/check-frames.mjs [--report tests/results/shots.json] [--allow-unresolved]
//
// The frames are named by public/frames/index.json, which the renderer
// writes; it stands in for frames.lock.json until a lock exists. Each file
// it names must be present, and a file whose name carries a hash must match it.
//
// `--allow-unresolved` reports an address that does not resolve without
// failing. The proof's scene names 82 of the 173 parts, so the slice's build
// passes it; the design's build fails instead.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { shotFor, rigAddresses, stepAddresses, calloutProblems, shotKeys, wireShot, unlistedStandins, draftAllows } from "../src/rig/shots.ts";
import { site } from "../src/rig/routes.ts";
import { loadFrames } from "../src/rig/frames-store.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const allow = args.includes("--allow-unresolved");
const writeBaseline = args.includes("--write-baseline");

// Two committed lists hold the result to what has been looked at.
// frames.unresolved.json: while the scene is incomplete, the destinations and
// callouts a draft build may leave unresolved. A new one fails even a draft,
// and a drawn wire must resolve even if its camera clips every fitting.
// For older records without drawnWires, draftAllows checks for fitting keys.
// frames.standins.json: the destinations shown by a carrier and not by their
// own part, with the carrier. One not on the list fails every build.
const unresolvedFile = join(root, "frames.unresolved.json");
const standinsFile = join(root, "frames.standins.json");
const readJson = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : fallback);
const known = readJson(unresolvedFile, {});
const standins = readJson(standinsFile, {});
const reportPath = arg("--report", null);
const framesDir = resolve(arg("--frames", join(root, "public/frames")));

const read = (p) => yaml.load(readFileSync(join(root, "src/content/rig", p), "utf8"));
const parts = read("parts.yml");
const wireList = read("wires.yml");
const places = read("places.yml");
const wires = Object.fromEntries(Object.entries(wireList).map(([k, w]) => [k, w.steps.map((s) => s.at)]));

const failures = [];

// The frames are present, and each matches the hash in its name.
const frames = loadFrames(framesDir);
let files = 0;
for (const set of ["phone", "desk"]) {
  for (const key of shotKeys(set)) {
    const item = frames.files[set][key];
    if (!item) {
      failures.push(`frames: no accepted ${set} frame for ${key}`);
      continue;
    }
    for (const name of [item.file, item.record]) {
      const path = join(framesDir, name);
      if (!existsSync(path)) {
        failures.push(`frames: ${name} is named and missing`);
        continue;
      }
      files += 1;
      const want = /\.([0-9a-f]{12})\.(webp|json)$/.exec(name)?.[1];
      const got = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
      if (want && want !== got) failures.push(`frames: ${name} does not match its hash (${got})`);
    }
  }
}

// shotFor over every address and step, in both sets.
const data = { parts, wires, records: frames.records };
const addresses = rigAddresses(data);
const steps = stepAddresses(data);
const report = { addresses: addresses.length, steps: steps.length, files, sets: {} };
for (const set of ["phone", "desk"]) {
  const out = { resolved: 0, byCarrier: [], unresolved: {}, callouts: calloutProblems(places, set, data), shots: {} };
  for (const address of [...addresses, ...steps]) {
    const r = shotFor(address, set, data);
    out.shots[address] = r;
    if (r.problem) (out.unresolved[r.problem.reason] ??= []).push({ address, detail: r.problem.detail });
    else {
      out.resolved += 1;
      if (r.carrier) out.byCarrier.push({ address, carrier: r.carrier, shot: r.shot });
    }
  }
  report.sets[set] = out;
}

const total = addresses.length + steps.length;
for (const [set, out] of Object.entries(report.sets)) {
  const counts = Object.entries(out.unresolved).map(([k, v]) => `${k} ${v.length}`).join(", ");
  console.log(`shotFor ${set}: ${out.resolved} of ${total} resolve (${out.byCarrier.length} by a carrier)${counts ? `; unresolved: ${counts}` : ""}`);
  for (const c of out.callouts) console.log(`  callout: ${c}`);
  // The scene decides which cables it draws independently of which fittings
  // project in front of the camera. Check the wire's own destination, where
  // shotFor requires every numbered fitting to be seen or off-picture.
  for (const wire of Object.keys(wires)) {
    const shot = wireShot(wire);
    if (!frames.records[set][shot]?.drawnWires?.includes(wire)) continue;
    const result = out.shots[site.addressOf({ wire })];
    if (result.problem) failures.push(`frames: ${set} ${shot} drew ${wire}: ${result.problem.reason}: ${result.problem.detail}`);
  }
  if (writeBaseline) continue;
  const listed = new Set(known[set]?.addresses ?? []);
  const listedCallouts = new Set(known[set]?.callouts ?? []);
  for (const [reason, list] of Object.entries(out.unresolved))
    for (const { address, detail } of list) {
      if (!allow) failures.push(`shotFor ${set} ${address}: ${reason}: ${detail}`);
      else if (!listed.has(address)) failures.push(`shotFor ${set} ${address}: newly unresolved, and not in frames.unresolved.json: ${reason}: ${detail}`);
      else if (!draftAllows(address, set, data, listed)) failures.push(`shotFor ${set} ${address}: its wire's shot records fittings now, so frames.unresolved.json no longer excuses it: ${reason}: ${detail}`);
    }
  for (const c of out.callouts) {
    if (!allow) failures.push(`callout ${c}`);
    else if (!listedCallouts.has(c)) failures.push(`callout ${c}: newly unseen, and not in frames.unresolved.json`);
  }
  for (const { address, carrier } of unlistedStandins(out.shots, standins[set]))
    failures.push(`shotFor ${set} ${address}: shown by its carrier ${carrier}, which frames.standins.json does not list`);
  const gone = [...listed].filter((a) => !Object.values(out.unresolved).some((list) => list.some((u) => u.address === a)));
  if (gone.length) console.log(`  ${gone.length} ${set} destinations in frames.unresolved.json now resolve and can come off it`);
}
if (writeBaseline && !failures.length) {
  const sorted = (list) => [...list].sort();
  writeFileSync(unresolvedFile, JSON.stringify(Object.fromEntries(Object.entries(report.sets).map(([set, out]) => [set, {
    addresses: sorted(Object.values(out.unresolved).flatMap((list) => list.map((u) => u.address))),
    callouts: sorted(out.callouts),
  }])), null, 2) + "\n");
  writeFileSync(standinsFile, JSON.stringify(Object.fromEntries(Object.entries(report.sets).map(([set, out]) => [set,
    Object.fromEntries(out.byCarrier.map((c) => [c.address, c.carrier]).sort(([a], [b]) => a.localeCompare(b))),
  ])), null, 2) + "\n");
  console.log("wrote frames.unresolved.json and frames.standins.json from the present result");
}

// The frame files the site uses: each set's picture and record for every
// shot some address or step shows.
const used = new Set();
for (const [set, out] of Object.entries(report.sets))
  for (const r of Object.values(out.shots)) {
    const f = frames.files[set][r.shot];
    if (f) used.add(f.file).add(f.record);
  }
report.used = [...used].sort();

if (reportPath) {
  mkdirSync(dirname(resolve(reportPath)), { recursive: true });
  const slim = { ...report, sets: Object.fromEntries(Object.entries(report.sets).map(([s, o]) => [s, { ...o, shots: undefined }])) };
  writeFileSync(resolve(reportPath), JSON.stringify(slim, null, 2) + "\n");
}

if (failures.length) {
  console.error(failures.slice(0, 50).join("\n"));
  if (failures.length > 50) console.error(`… and ${failures.length - 50} more`);
  process.exit(1);
}
console.log(`frames: ${files} files present and matching their names`);
