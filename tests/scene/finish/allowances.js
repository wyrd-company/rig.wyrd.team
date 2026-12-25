// The triangles each part may have, from the front matter of the level briefs,
// and each level's share of the Rig's, from the plan.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const design = new URL("../../../design/", import.meta.url);
/** The levels, by the names the briefs use, with what the parts list calls each. */
export const LEVELS = {
  "legs-and-keel": { title: "Legs and keel", level: "01" },
  cabins: { title: "Cabins", level: "02" },
  workbench: { title: "Workbench", level: "03" },
  rigging: { title: "Rigging", level: "04" },
  horizon: { title: "Horizon and plain", level: "horizon" },
};

/** Each part's allowance from the briefs that are there, and what is wrong with
 * them. `briefs` maps a file's name to its text. A brief with no front matter,
 * such as the rules, gives none. */
export function readAllowances(parts, briefs = briefFiles()) {
  const allowances = new Map(), problems = [], from = new Map();
  for (const [file, text] of Object.entries(briefs)) {
    const matter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
    if (!matter) continue;
    const { level, allowances: own = {} } = yaml.load(matter[1]) ?? {};
    if (!LEVELS[level]) { problems.push(`${file} names the level ${level}, which is not one of ${Object.keys(LEVELS).join(", ")}`); continue; }
    if (from.has(level)) problems.push(`${file} and ${from.get(level)} are both the brief of ${level}`);
    from.set(level, file);
    for (const [slug, figure] of Object.entries(own ?? {})) {
      if (!parts[slug]) problems.push(`${file} gives an allowance to ${slug}, which is not in the parts list`);
      else if (parts[slug].level !== LEVELS[level].level) problems.push(`${file} gives an allowance to ${slug}, which is on another level`);
      else if (!Number.isInteger(figure) || figure < 0) problems.push(`${file} gives ${slug} an allowance of ${figure}, which is not a number of triangles`);
      else allowances.set(slug, figure);
    }
  }
  return { allowances, problems };
}
function briefFiles() {
  const folder = new URL("briefs/", design);
  return Object.fromEntries(readdirSync(folder).filter(name => /^finish-.*\.md$/.test(name)).sort()
    .map(name => [name, readFileSync(new URL(name, folder), "utf8")]));
}

/** Each level's share, and the Rig's, from the plan's table with a column headed
 * "Its share". */
export function readShares(text = readFileSync(new URL("epics/the-parts-finished/epic.md", design), "utf8")) {
  const cells = line => line.split("|").slice(1, -1).map(cell => cell.replaceAll("*", "").trim());
  const lines = text.split(/\r?\n/), head = lines.findIndex(line => cells(line).includes("Its share"));
  if (head < 0) throw Error("The plan has no table of the levels' shares");
  const column = cells(lines[head]).indexOf("Its share"), rows = new Map();
  for (let i = head + 2; lines[i]?.startsWith("|"); i++) rows.set(cells(lines[i])[0], Number(cells(lines[i])[column].replaceAll(",", "")));
  const share = title => {
    if (!(rows.get(title) > 0)) throw Error("The plan gives no share for " + title);
    return rows.get(title);
  };
  return { levels: Object.fromEntries(Object.entries(LEVELS).map(([name, { title }]) => [name, share(title)])), rig: share("The Rig") };
}
