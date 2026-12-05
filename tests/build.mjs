#!/usr/bin/env node
// Builds the spike's pages into a directory of their own, from a copy of the
// checkout that leaves out the proof's routes. The proof is being changed by
// other work at the same time, and one of its pages failing must not stop
// the spike's build; nothing in the spike imports the proof.
//
//   node tests/build.mjs [outDir]    default node_modules/.navspike/dist

import { cpSync, mkdirSync, rmSync, symlinkSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const work = join(root, "node_modules/.navspike");
const copy = join(work, "root");
const out = resolve(process.argv[2] ?? join(work, "dist"));

execFileSync("node", [join(root, "scripts/copy-to-collections.mjs"), "--check"], { stdio: "inherit" });

// Of the routes, only the spike's: the proof's are being changed by other
// work, and the site's own routes at the root read the rendered frames,
// which the spike's suite must not depend on.
const pages = join(root, "src/pages");
const spikePages = join(pages, "spike");
const keep = (src) => {
  if (src === join(root, "src/proof") || src.startsWith(join(root, "src/proof") + "/")) return false;
  if (src.startsWith(pages + "/")) return src === spikePages || src.startsWith(spikePages + "/");
  return true;
};

rmSync(copy, { recursive: true, force: true });
mkdirSync(copy, { recursive: true });
for (const path of ["astro.config.mjs", "package.json", "tsconfig.json", "src", "docs/foundation"])
  cpSync(join(root, path), join(copy, path), {
    recursive: true,
    filter: keep,
  });
// The copy gets its own node_modules folder of links to the checkout's
// packages, so Astro's content cache (node_modules/.astro) is the copy's own
// and never the dev server's.
mkdirSync(join(copy, "node_modules"));
for (const name of readdirSync(join(root, "node_modules")))
  if (!name.startsWith(".astro") && !name.startsWith(".navspike") && !name.startsWith(".vite"))
    symlinkSync(join(root, "node_modules", name), join(copy, "node_modules", name));

rmSync(out, { recursive: true, force: true });
execFileSync(join(root, "node_modules/.bin/astro"), ["build", "--root", copy, "--outDir", out], {
  stdio: "inherit",
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
});
console.log(`spike built into ${out}`);
