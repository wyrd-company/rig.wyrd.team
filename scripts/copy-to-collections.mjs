#!/usr/bin/env node
// Writes the four Rig collections in src/content/rig/ from the accepted copy
// in design/copy/copy.yml, merged with the hand-written relations in
// src/content/relations.yml. The copy is never edited by hand to fit the
// collections: what moves, and how, is in this file.
//
//   node scripts/copy-to-collections.mjs          write the four files
//   node scripts/copy-to-collections.mjs --check  fail if they are stale
//
// It also proves nothing was dropped: every scalar in the copy must appear,
// unchanged, somewhere in the four files it writes.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import yaml from "js-yaml";
const { load, dump } = yaml;
import { onProblems } from "../src/rig/kinds.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const copy = load(readFileSync(join(root, "design/copy/copy.yml"), "utf8"));
const relations = load(readFileSync(join(root, "src/content/relations.yml"), "utf8"));

const fail = (message) => {
  console.error(`copy-to-collections: ${message}`);
  process.exitCode = 1;
};

// --- parts -----------------------------------------------------------------
// A plate keeps every field it has. `on` and `speaks_to` come from relations.
// Xolotl's reading page becomes its part's `page`.
const parts = {};
for (const [slug, plate] of Object.entries(copy.plates)) {
  const part = { ...plate };
  const rel = relations[slug];
  if (rel && "on" in rel) part.on = rel.on;
  if (rel?.also_on) part.also_on = rel.also_on;
  if (rel?.on_unknown) part.on_unknown = rel.on_unknown;
  if (rel?.reaches) part.reaches = rel.reaches;
  if (plate.kind === "light" && !rel?.reaches) fail(`${slug} is a light and names no part its line reaches`);
  if (rel?.reaches && plate.kind !== "light") fail(`${slug} has reaches and is not a light`);
  if (rel?.speaks_to) part.speaks_to = rel.speaks_to;
  if (!("on" in part) && !part.on_unknown) fail(`${slug} has neither on nor on_unknown in relations.yml`);
  if ("on" in part && part.on_unknown) fail(`${slug} has both on and on_unknown`);
  if (part.also_on && !part.on) fail(`${slug} has also_on and no on`);
  parts[slug] = part;
}
for (const [slug, reading] of Object.entries(copy.reading_pages ?? {})) {
  if (!parts[slug]) {
    fail(`reading page ${slug} names no part`);
    continue;
  }
  parts[slug].page = {
    heading: reading.heading,
    kicker: reading.kicker,
    body: reading.body,
    neighbours: reading.neighbours.map(({ slug, label }) => ({ slug, label })),
    foundation: reading.foundation_links.map(({ label, path }) => ({ label, source: path })),
    source: reading.source,
  };
}

// --- places ----------------------------------------------------------------
// Levels keep their slug. A landing's place is keyed by its short slug and
// names its part. A callout's text is its `label`, or its part's name where
// the copy's name for it is the part's own.
const callouts = (map) =>
  Object.entries(map).map(([part, c]) => {
    const out = { part };
    if (!parts[part]) fail(`callout ${part} names no part`);
    else if (c.name !== parts[part].name) out.label = c.name;
    if (c.name_short) out.label_short = c.name_short;
    out.line = c.line;
    out.source = c.source;
    return out;
  });
const places = {};
// The ground is the foot of the climb: a place like a level, with no callouts.
if (copy.ground) places.ground = { kind: "ground", ...copy.ground, callouts: [] };
for (const [slug, level] of Object.entries(copy.levels)) {
  const { callouts: map, ...rest } = level;
  places[slug] = { kind: "level", ...rest, callouts: callouts(map) };
}
for (const [partSlug, landing] of Object.entries(copy.landings)) {
  const short = partSlug.replace(/^landing-/, "");
  const { name, callouts: map, ...rest } = landing;
  if (!parts[partSlug]) fail(`landing ${partSlug} names no part`);
  places[short] = { kind: "landing", rig_name: name, ...rest, part: partSlug, callouts: map ? callouts(map) : [] };
}

// --- wires -----------------------------------------------------------------
// A step's `part` becomes `at`. The telemetry wire's loose-end callout is its
// `gap`, a callout on the step it ends at.
const wires = {};
for (const [slug, wire] of Object.entries(copy.wires)) {
  const { steps, loose_end_callout, ...rest } = wire;
  const out = { ...rest, steps: steps.map(({ part, ...step }) => ({ at: part, ...step })) };
  for (const step of out.steps)
    if (step.at !== "visitor" && !parts[step.at]) fail(`wire ${slug} step names ${step.at}, which is not a part`);
  if (loose_end_callout) {
    const end = out.steps.at(-1).at;
    out.gap = { part: end, label: loose_end_callout.name, line: loose_end_callout.line, source: loose_end_callout.source };
  }
  wires[slug] = out;
}

// --- interface -------------------------------------------------------------
// One entry under the key `site`. The survey block is derived: its date from
// the survey line's text, its revisions from every plate's `source_repo`.
const revisions = [...new Set(Object.values(copy.plates).flatMap((p) => p.source_repo))].sort();
const surveyDate = copy.states.survey_date.text.match(/\d{4}-\d{2}-\d{2}/)?.[0];
if (!surveyDate) fail("the survey line has no date");
const iface = {
  site: {
    page: copy.page,
    arrive: copy.arrive,
    manifest: copy.manifest,
    controls: copy.controls,
    states: copy.states,
    ...(copy.page_not_found ? { not_found: copy.page_not_found } : {}),
    survey: { date: surveyDate, revisions },
  },
};

// --- relations: slugs and the table of kinds -------------------------------
const known = new Set([...Object.keys(parts), ...Object.keys(wires)]);
for (const [slug, rel] of Object.entries(relations)) {
  if (!parts[slug]) fail(`relations names ${slug}, which is not a part`);
  if (rel.reaches && !parts[rel.reaches]) fail(`${slug} reaches ${rel.reaches}, which is not a part`);
  for (const s of rel.speaks_to ?? []) if (!known.has(s)) fail(`${slug} speaks to ${s}, which is not a part or a wire`);
}
for (const problem of onProblems(parts)) fail(problem);

// --- nothing dropped -------------------------------------------------------
const scalars = (value, out = []) => {
  if (value === null || typeof value !== "object") out.push(String(value));
  else for (const v of Object.values(value)) scalars(v, out);
  return out;
};
const written = new Set(scalars({ parts, places, wires, iface }));
const dropped = scalars(copy).filter((s) => !written.has(s));
if (dropped.length) fail(`${dropped.length} values in the copy are not in the collections: ${dropped.slice(0, 5).join(" | ")}`);

// --- write -----------------------------------------------------------------
const header = (what) =>
  `# Generated by scripts/copy-to-collections.mjs from design/copy/copy.yml\n# and src/content/relations.yml. Do not edit: ${what}\n`;
const files = {
  "parts.yml": header("the parts, keyed by slug.") + dump(parts, { lineWidth: -1 }),
  "places.yml": header("the levels and the landings, keyed by slug.") + dump(places, { lineWidth: -1 }),
  "wires.yml": header("the wires, keyed by slug.") + dump(wires, { lineWidth: -1 }),
  "interface.yml": header("the interface's words, one entry under `site`.") + dump(iface, { lineWidth: -1 }),
};
const dir = join(root, "src/content/rig");
const check = process.argv.includes("--check");
mkdirSync(dir, { recursive: true });
for (const [name, text] of Object.entries(files)) {
  const path = join(dir, name);
  if (check) {
    let current = "";
    try { current = readFileSync(path, "utf8"); } catch {}
    if (current !== text) fail(`${name} is stale; run node scripts/copy-to-collections.mjs`);
  } else writeFileSync(path, text);
}

const missingOn = Object.values(parts).filter((p) => !("on" in p)).length;
const missingSpeaks = Object.values(parts).filter((p) => !p.speaks_to).length;
console.log(
  `copy-to-collections: ${Object.keys(parts).length} parts, ${Object.keys(places).length} places, ` +
    `${Object.keys(wires).length} wires, 1 interface entry; ${scalars(copy).length} values carried, ${dropped.length} dropped; ` +
    `on not known for ${missingOn} parts, speaks_to missing for ${missingSpeaks}; ${revisions.length} source revisions.`,
);
