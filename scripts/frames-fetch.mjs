#!/usr/bin/env node
// `pnpm frames:fetch`: makes public/frames hold exactly the accepted frames,
// as docs/technical-designs/frames.yml, `accepted-frames`, describes it. A
// deployment runs this first: a fresh checkout holds no frames, and a
// deployment renders none.
//
// It reads frames.lock.json, the committed list of accepted pictures and
// records by name and hash, checks each file that is present against its
// hash, and fetches the ones that are missing from the frame store.
//
// Neither the lock nor the store exists yet: no frames have been accepted,
// and where they are kept awaits the operator. Until both do, this fails and
// says so, which is what keeps a deployment from publishing pictures nobody
// accepted. It renders nothing and asks the network nothing.

import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const lockPath = join(root, "frames.lock.json");
const fail = (message) => {
  console.error(`frames:fetch: ${message}`);
  process.exit(1);
};

if (!existsSync(lockPath))
  fail("there is no frames.lock.json. No frames have been accepted yet, so there is nothing a deployment may publish. See docs/technical-designs/frames.yml, accepted-frames.");

const lock = JSON.parse(readFileSync(lockPath, "utf8"));
const missing = [];
for (const { picture, record, fallback } of lock.files ?? []) {
  for (const name of [picture, record, fallback].filter(Boolean)) {
    const path = join(root, "public/frames", name);
    if (!existsSync(path)) {
      missing.push(name);
      continue;
    }
    const want = /\.([0-9a-f]{12})\.(avif|webp|json)$/.exec(name)?.[1];
    const got = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12);
    if (want && want !== got) fail(`${name} does not match the hash in its name (${got})`);
  }
}
if (missing.length)
  fail(`${missing.length} accepted frames are not in public/frames (${missing.slice(0, 3).join(", ")}…), and the frame store they are fetched from is not set up yet.`);
console.log(`frames:fetch: ${(lock.files ?? []).reduce((n, f) => n + (f.fallback ? 3 : 2), 0)} accepted files present and matching their names`);
