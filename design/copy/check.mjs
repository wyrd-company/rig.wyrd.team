// Checks design/copy/copy.yml: length limits, required rows, and that every
// `source` names a foundation note and a heading that exist.
// Run from the repository root:  yq -o=json design/copy/copy.yml | node design/copy/check.mjs
import fs from 'node:fs';

const d = JSON.parse(fs.readFileSync(0, 'utf8'));
const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const errors = [];
const limit = (where, text, max) => { if (text && words(text) > max) errors.push(`${where}: ${words(text)} words, limit ${max}`); };
const need = (where, obj, keys) => { for (const k of keys) if (!obj[k]) errors.push(`${where}: no ${k}`); };

limit('arrive.sentence', d.arrive.sentence, 28);
if (d.page.description.length > 155) errors.push(`page.description: ${d.page.description.length} characters, limit 155`);
for (const [k, v] of Object.entries(d.levels)) {
  need(`levels.${k}`, v, ['rig_name', 'stack_name', 'sentence', 'sentence_short', 'source']);
  limit(`levels.${k}.sentence`, v.sentence, 32);
  limit(`levels.${k}.sentence_short`, v.sentence_short, 16);
  if (Object.keys(v.callouts).length > 7) errors.push(`levels.${k}: more than 7 callouts`);
  for (const [c, x] of Object.entries(v.callouts)) {
    need(`levels.${k}.callouts.${c}`, x, ['name', 'line', 'source']);
    limit(`levels.${k}.callouts.${c}.line`, x.line, 9);
    if (x.name_short) limit(`levels.${k}.callouts.${c}.name_short`, x.name_short, 3);
    if (!d.plates[c]) errors.push(`levels.${k}.callouts.${c}: no plate`);
  }
}
for (const [k, v] of Object.entries(d.landings)) {
  need(`landings.${k}`, v, ['name', 'who_acts', 'sentence', 'sentence_short', 'leaves_behind', 'source']);
  limit(`landings.${k}.sentence`, v.sentence, 28);
  limit(`landings.${k}.sentence_short`, v.sentence_short, 16);
  limit(`landings.${k}.leaves_behind`, v.leaves_behind, 8);
  if (v.callouts) {
    if (Object.keys(v.callouts).length > 7) errors.push(`landings.${k}: more than 7 callouts`);
    for (const [c, x] of Object.entries(v.callouts)) {
      need(`landings.${k}.callouts.${c}`, x, ['name', 'line', 'source']);
      limit(`landings.${k}.callouts.${c}.line`, x.line, 9);
      if (x.name_short) limit(`landings.${k}.callouts.${c}.name_short`, x.name_short, 3);
      if (!d.plates[c]) errors.push(`landings.${k}.callouts.${c}: no plate`);
    }
  }
}
for (const [k, v] of Object.entries(d.wires)) {
  limit(`wires.${k}.title`, v.title, 8);
  limit(`wires.${k}.sentence`, v.sentence, 24);
  (v.steps ?? []).forEach((s, i) => { limit(`wires.${k}.steps[${i}].title`, s.title, 4); limit(`wires.${k}.steps[${i}].line`, s.line, 14); });
}
const kinds = new Set(['leg', 'pod', 'landmark', 'structure', 'group', 'module', 'crate', 'key', 'hoist', 'rack', 'tool', 'extension', 'landing', 'lantern', 'pennant', 'light']);
const names = new Map();
for (const [k, v] of Object.entries(d.plates)) {
  need(`plates.${k}`, v, ['level', 'kind', 'kicker', 'name', 'sentence', 'carried_by', 'source']);
  if (!kinds.has(v.kind)) errors.push(`plates.${k}: unknown kind ${v.kind}`);
  limit(`plates.${k}.sentence`, v.sentence, 26);
  for (const r of ['what_it_is', 'carried_by', 'wired_to']) limit(`plates.${k}.${r}`, v[r], 16);
  if (names.has(v.name)) errors.push(`plates.${k}: shares the name "${v.name}" with ${names.get(v.name)}`);
  names.set(v.name, k);
}
for (const [k, v] of Object.entries(d.controls)) limit(`controls.${k}`, v.label, 3);
for (const [k, v] of Object.entries(d.states)) limit(`states.${k}`, v.text, 16);
for (const [k, v] of Object.entries(d.reading_pages)) limit(`reading_pages.${k}`, v.body, 150);

// every wire step is at a plate, or is the visitor
for (const [k, v] of Object.entries(d.wires)) for (const s of v.steps ?? []) if (s.part !== 'visitor' && !d.plates[s.part]) errors.push(`wires.${k}: step at "${s.part}", which has no plate`);

// sources
const sources = [];
const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) (k === 'source' ? sources.push(v) : walk(v)); };
walk(d);
const slug = (h) => h.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/\s+/g, '-');
const headings = new Map();
const refs = sources.flatMap((s) => s.split(/;\s*/));
for (const ref of refs) {
  const file = ref.match(/^[^# (]+/)[0];
  if (!fs.existsSync(file)) { errors.push(`source: ${file} does not exist`); continue; }
  if (!ref.includes('#') || !file.endsWith('.md')) continue;
  if (!headings.has(file)) headings.set(file, new Set(fs.readFileSync(file, 'utf8').split('\n').filter((l) => /^#+ /.test(l)).map((l) => slug(l.replace(/^#+ /, '')))));
  const anchor = ref.split('#')[1].trim();
  if (!headings.get(file).has(anchor)) errors.push(`source: ${file} has no heading "${anchor}"`);
}

console.log(`${Object.keys(d.plates).length} plates, ${refs.length} source references, ${errors.length} errors`);
for (const e of errors) console.log('  ' + e);
process.exit(errors.length ? 1 : 0);
