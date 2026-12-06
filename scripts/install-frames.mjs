// Publish a validated stage. Each catalog becomes visible only after all the
// files it names are complete. Readers holding the previous index can finish.
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { basename, join } from "node:path";

const [stage, destination = "public/frames"] = process.argv.slice(2);
if (!stage) throw Error("Usage: node scripts/install-frames.mjs STAGE [DESTINATION]");

const catalogs = ["proof-index.json", "index.json"];
const assets = new Set();
for (const name of catalogs) {
  const index = JSON.parse(readFileSync(join(stage, name), "utf8"));
  for (const [key, item] of Object.entries(index)) {
    for (const file of key === "flight" ? [item] : [item.file, item.record]) {
      if (typeof file !== "string" || basename(file) !== file || !/\.[0-9a-f]{12}\.(webp|json|mp4)$/.test(file))
        throw Error("Invalid frame asset in " + name + ": " + file);
      assets.add(file);
    }
  }
}

mkdirSync(destination, { recursive: true });
const temporary = mkdtempSync(join(destination, ".install-"));
try {
  // Stage both indexes and all payloads on the destination filesystem first.
  const files = [...assets, ...catalogs];
  for (const file of files) copyFileSync(join(stage, file), join(temporary, file));
  for (const file of files) renameSync(join(temporary, file), join(destination, file));
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
