import { readFileSync } from "node:fs";
import { load } from "js-yaml";

// Read at build time. Only the fields that affect a drawing cross into the
// browser. The plate copy and the YAML parser stay with the content build.
export function readSceneParts() {
  const path = new URL("../content/rig/parts.yml", import.meta.url);
  const parts = load(readFileSync(path, "utf8"));
  return Object.fromEntries(
    Object.entries(parts).map(([slug, p]) => [
      slug,
      {
        name: p.name,
        kind: p.kind,
        level: p.level,
        on: p.on,
        also_on: p.also_on,
        on_unknown: p.on_unknown,
      },
    ]),
  );
}
