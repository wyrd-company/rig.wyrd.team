// The finish table: each part's measures, held against the rules and printed.
import { accepted } from "./accepted.js";
import { LEVELS } from "./allowances.js";
import { BARE } from "./measure.js";

// A part is judged on the figures it prints.
const share = bare => bare ? Math.round(bare.share * 1000) / 1000 : 0;
const pixels = step => step ? Math.round(step.step * 100) / 100 : 0;
// One more in the last printed figure is rounding, and not a part got worse.
const last = { bare: 1000, step: 100 };
const figure = { bare: value => (100 * value).toFixed(1) + "%", step: value => value.toFixed(2) };

/** What a part's measures come to: `ok`, `accepted` where it misses a limit by
 * no more than it did when the operator accepted it, or `short`. */
export function judge(slug, count, allowance, sets, exceptions = accepted) {
  const missed = new Set();
  let excused = false;
  const hold = (what, set, value, limit) => {
    if (value <= limit) return "";
    const once = exceptions[slug]?.[what]?.[set] ?? 0;
    if (once && Math.round(value * last[what]) <= Math.round(once * last[what]) + 1) { excused = true; return `, accepted at ${figure[what](once)}`; }
    missed.add(what);
    return "!";
  };
  const marks = Object.fromEntries(Object.entries(sets).map(([set, { bare, step }]) =>
    [set, { bare: hold("bare", set, share(bare), BARE), step: hold("step", set, pixels(step), step?.limit ?? 0) }]));
  const over = allowance !== undefined && count > allowance;
  if (over) missed.add("triangles");
  return { verdict: missed.size ? "short" : excused ? "accepted" : "ok", missed: [...missed], marks, over };
}

const number = value => value.toLocaleString("en-GB");
const seen = view => view ? [String(Math.round(view.size)), view.view] : ["-", "not seen"];

/** The table as text, level by level, and whether anything in it is short. */
export function print({ parts, counts, results, allowances, problems, shares }, { exceptions } = {}) {
  const lines = [], totals = {}, verdicts = { ok: 0, accepted: 0, short: 0 };
  let failed = problems.length > 0;
  for (const [name, { title, level }] of Object.entries(LEVELS)) {
    const all = Object.keys(parts).filter(slug => parts[slug].level === level), chosen = all.filter(slug => results.has(slug));
    totals[name] = all.reduce((sum, slug) => sum + counts.get(slug), 0);
    if (!chosen.length) continue;
    const rows = [["part", "", "triangles", "", "allowance", "set", "", "nearest view", "", "nearest in paint", "", "bare face", "", "curve step", ""]];
    for (const slug of chosen) {
      const sets = results.get(slug), allowance = allowances.get(slug);
      const { verdict, marks, over } = judge(slug, counts.get(slug), allowance, sets, exceptions);
      verdicts[verdict]++;
      failed ||= verdict === "short";
      for (const [i, [set, { nearest, paint, bare, step, flat }]] of Object.entries(sets).entries()) rows.push([
        ...i ? ["", "", "", "", ""] : [slug, verdict, number(counts.get(slug)), over ? "!" : "", allowance === undefined ? "none yet" : number(allowance)],
        set, ...seen(nearest), ...seen(paint),
        bare ? figure.bare(share(bare)) + marks[set].bare : "-", bare?.view ?? "",
        step ? `${figure.step(pixels(step))} of ${step.limit}${marks[set].step}` : "-",
        step ? `${step.view}, radius ${Math.round(step.radius)}, ${step.sides} sides` : "",
        flat ? `shaded flat: ${flat.view}, radius ${Math.round(flat.radius)}, ${flat.sides} sides${flat.judged ? "" : `, ${figure.step(pixels(flat))} off`}` : "",
      ]);
    }
    const right = new Set([2, 4, 6, 8, 10, 12]), widths = rows[0].map((_, i) => Math.max(...rows.map(row => row[i].length)));
    lines.push(title, "");
    for (const row of rows) lines.push(row.map((cell, i) => right.has(i) ? cell.padStart(widths[i]) : cell.padEnd(widths[i])).join("  ").trimEnd());
    if (chosen.length === all.length) {
      const over = totals[name] > shares.levels[name];
      failed ||= over;
      lines.push("", `${title}: ${number(totals[name])} of ${number(shares.levels[name])} triangles${over ? " !" : ""}`);
    }
    lines.push("");
  }
  if (results.size === Object.keys(parts).length) {
    const total = Object.values(totals).reduce((a, b) => a + b, 0), over = total > shares.rig;
    failed ||= over;
    lines.push(`The Rig: ${number(total)} of ${number(shares.rig)} triangles${over ? " !" : ""}`);
  }
  lines.push(`${results.size} ${results.size === 1 ? "part" : "parts"}: ${verdicts.ok} ok, ${verdicts.accepted} accepted as it is, ${verdicts.short} short`);
  for (const problem of problems) lines.push("! " + problem);
  return { text: lines.join("\n"), failed };
}
