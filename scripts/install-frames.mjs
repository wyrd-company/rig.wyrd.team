// Publish a validated stage. Each catalog becomes visible only after all the
// files it names are complete. Readers holding the previous index can finish.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { basename, join } from "node:path";

const [stage, destination = "public/frames"] = process.argv.slice(2);
if (!stage) throw Error("Usage: node scripts/install-frames.mjs STAGE [DESTINATION]");

mkdirSync(destination, { recursive: true });
const temporary = mkdtempSync(join(destination, ".install-"));
try {
  // A clean checkout can render the site without the frozen proof assets.
  const catalogs = existsSync(join(stage, "proof-index.json")) ? ["proof-index.json", "index.json"] : ["index.json"];
  const assets = new Set();
  for (const name of catalogs) {
    const snapshot = join(temporary, name);
    copyFileSync(join(stage, name), snapshot);
    const index = JSON.parse(readFileSync(snapshot, "utf8"));
    for (const [key, item] of Object.entries(index)) {
      for (const file of key === "flight" ? [item] : [item.file, item.record, ...(item.fallback ? [item.fallback] : [])]) {
        if (!file || basename(file) !== file || [".", "..", ...catalogs].includes(file))
          throw Error("Invalid frame asset in " + name + ": " + file);
        assets.add(file);
      }
    }
  }
  for (const file of assets) copyFileSync(join(stage, file), join(temporary, file));
  for (const file of [...assets, ...catalogs]) renameSync(join(temporary, file), join(destination, file));
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
