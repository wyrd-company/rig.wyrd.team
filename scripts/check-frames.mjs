#!/usr/bin/env node
// The build's second step: the accepted frames are present, and `shotFor`
// finds a frame and its marks for every Rig address and every step in both
// frame sets. Writes a report of what resolved and what did not, by set and
// by reason.
//
//   node scripts/check-frames.mjs [--report tests/results/shots.json]
//
// The catalogue must match the committed lock. Use --candidate --frames STAGE
// to check a fresh render against its own lock before installing it.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { shotFor, rigAddresses, stepAddresses, calloutProblems, shotKeys, wireShot, unlistedStandins } from "../src/rig/shots.ts";
import { site } from "../src/rig/routes.ts";
import { loadFrames } from "../src/rig/frames-store.ts";
import { checkFrameLock } from "./frame-lock.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
// A carrier must have been reviewed for this address and frame set.
const standins = JSON.parse(readFileSync(join(root, "frames.standins.json"), "utf8"));
const reportPath = arg("--report", null);
const framesDir = resolve(arg("--frames", join(root, "public/frames")));
try {
  checkFrameLock(framesDir, args.includes("--candidate"));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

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
    if (set === "desk" && !item.fallback) failures.push(`frames: the desk frame for ${key} has no WebP for a browser that cannot show it`);
    for (const name of [item.file, item.record, item.fallback].filter(Boolean)) {
      const path = join(framesDir, name);
      if (!existsSync(path)) {
        failures.push(`frames: ${name} is named and missing`);
        continue;
      }
      files += 1;
      const want = /\.([0-9a-f]{12})\.(avif|webp|json)$/.exec(name)?.[1];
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
  for (const [reason, list] of Object.entries(out.unresolved))
    for (const { address, detail } of list)
      failures.push(`shotFor ${set} ${address}: ${reason}: ${detail}`);
  for (const problem of out.callouts) failures.push(`callout ${problem}`);
  for (const { address, carrier } of unlistedStandins(out.shots, standins[set]))
    failures.push(`shotFor ${set} ${address}: shown by its carrier ${carrier}, which frames.standins.json does not list`);
}

// The frame files the site uses: each set's picture and record for every
// shot some address or step shows.
const used = new Set();
for (const [set, out] of Object.entries(report.sets))
  for (const r of Object.values(out.shots)) {
    const f = frames.files[set][r.shot];
    if (f) for (const name of [f.file, f.record, f.fallback].filter(Boolean)) used.add(name);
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
