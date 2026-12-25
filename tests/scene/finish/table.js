// The finish table: each part's measures, held against the rules and printed.
import { accepted } from "./accepted.js";
import { LEVELS } from "./allowances.js";
import { BARE } from "./measure.js";

/** What the same body may measure differently by the arithmetic alone: a
 * hundred-thousandth of the picture, and a thousandth of a pixel. */
export const SAME = { bare: 0.00001, step: 0.001, flat: 0.001 };

const figure = { bare: (value, more = 0) => (100 * value).toFixed(1 + more) + "%", step: (value, more = 0) => value.toFixed(2 + more) };
figure.flat = figure.step;
/** A figure as it is printed, with more places where it would read the same as
 * the one it is over. */
function shown(what, value, than) {
  let more = 0;
  while (value > than && more < 6 && figure[what](value, more) === figure[what](than, more)) more++;
  return figure[what](value, more);
}

/** What a part's measures come to: `ok`, `accepted` where it misses a limit by
 * no more than it did when the operator accepted it, or `short`. Nothing is
 * rounded before it is compared. */
export function judge(slug, count, allowance, sets, exceptions = accepted) {
  const missed = new Set();
  let excused = false;
  const hold = (what, set, value, limit) => {
    if (value <= limit) return { text: shown(what, value, Infinity), mark: "" };
    const once = exceptions[slug]?.[what]?.[set], worse = once === undefined || value > once + SAME[what];
    if (worse) missed.add(what); else excused = true;
    return {
      text: shown(what, value, worse && once !== undefined && once > limit ? once : limit),
      mark: (worse ? "!" : "") + (once === undefined ? "" : `, accepted at ${figure[what](once)}`),
    };
  };
  const marks = Object.fromEntries(Object.entries(sets).map(([set, { bare, step, longest, flat }]) => [set, {
    bare: bare && hold("bare", set, bare.share, BARE),
    step: step && hold("step", set, step.step, step.limit),
    longest: longest && hold("step", set, longest.step, longest.limit),
    // Flats that are not declared are over any limit.
    flat: flat && hold("flat", set, flat.step, -1),
  }]));
  const over = allowance !== undefined && count > allowance;
  if (over) missed.add("triangles");
  return { verdict: missed.size ? "short" : excused ? "accepted" : "ok", missed: [...missed], marks, over };
}

const number = value => value.toLocaleString("en-GB");
const seen = view => view ? [String(Math.round(view.size)), view.view] : ["-", "not seen"];

const where = ({ view, radius, sides }) => `${view}, radius ${Math.round(radius)}, ${sides} sides`;

/** The table as text, level by level, and whether anything in it is short. */
export function print({ parts, counts, results, allowances, problems, shares }, { exceptions } = {}) {
  const lines = [], totals = {}, verdicts = { ok: 0, accepted: 0, short: 0 };
  let failed = problems.length > 0;
  for (const [name, { title, level }] of Object.entries(LEVELS)) {
    const all = Object.keys(parts).filter(slug => parts[slug].level === level), chosen = all.filter(slug => results.has(slug));
    totals[name] = all.reduce((sum, slug) => sum + counts.get(slug), 0);
    if (!chosen.length) continue;
    const rows = [["part", "", "triangles", "", "allowance", "set", "", "nearest view", "", "nearest in paint", "", "bare face", "", "longest curve step", "", "most of its limit", "shaded flat"]];
    for (const slug of chosen) {
      const sets = results.get(slug), allowance = allowances.get(slug);
      const { verdict, marks, over } = judge(slug, counts.get(slug), allowance, sets, exceptions);
      verdicts[verdict]++;
      failed ||= verdict === "short";
      for (const [i, [set, { nearest, paint, bare, step, longest, flat }]] of Object.entries(sets).entries()) rows.push([
        ...i ? ["", "", "", "", ""] : [slug, verdict, number(counts.get(slug)), over ? "!" : "", allowance === undefined ? "none yet" : number(allowance)],
        set, ...seen(nearest), ...seen(paint),
        ...bare ? [marks[set].bare.text + marks[set].bare.mark, bare.view] : ["-", ""],
        ...longest ? [`${marks[set].longest.text} of ${longest.limit}${marks[set].longest.mark}`, where(longest)] : ["-", ""],
        ...!step ? ["-", ""] : step.step === longest.step && step.view === longest.view ? ["the same", ""] : [`${marks[set].step.text} of ${step.limit}${marks[set].step.mark}`, where(step)],
        flat ? `${marks[set].flat.text} off${marks[set].flat.mark}  ${where(flat)}` : "",
      ]);
    }
    const right = new Set([2, 4, 6, 8, 10, 12, 14]), widths = rows[0].map((_, i) => Math.max(...rows.map(row => row[i].length)));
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
