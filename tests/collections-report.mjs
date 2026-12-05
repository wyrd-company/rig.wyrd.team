#!/usr/bin/env node
// Reports what Astro's content layer stored for each collection in the
// spike's last build: how many entries, and their ids where there are few.
//   node tests/collections-report.mjs
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const astro = createRequire(realpathSync(join(root, "node_modules/astro/package.json")));
const { parse } = await import(astro.resolve("devalue"));
const store = parse(readFileSync(join(root, "node_modules/.navspike/root/node_modules/.astro/data-store.json"), "utf8"));
const version = JSON.parse(readFileSync(join(root, "node_modules/astro/package.json"), "utf8")).version;
const report = { astro: version, collections: {} };
for (const [name, entries] of store) {
  if (name.startsWith("astro:")) continue;
  const ids = [...entries.keys()];
  report.collections[name] = { entries: ids.length, ...(ids.length <= 10 ? { ids } : {}) };
}
const notes = store.get("notes");
report.notesRendered = [...notes.values()].every((e) => e.rendered?.html?.length > 0);
console.log(JSON.stringify(report, null, 2));
