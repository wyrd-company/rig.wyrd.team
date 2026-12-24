import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { shotKeys, WIDTH } from "../src/rig/shots.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// The stage still draws with the proof's primitives, shaders and cameras.
// Walk the source trees so that adding or removing a scene installer counts.
function sources(dir) {
  return readdirSync(join(root, dir), { recursive: true })
    .filter(path => /\.(m?js|ts|css|woff2)$/.test(path) && !/\.(test|browser|integration)\.mjs$/.test(path))
    .map(path => dir + "/" + path.split(sep).join("/"));
}

export function frameInputs() {
  const paths = [
    ...sources("src/scene"), ...sources("src/proof"), ...sources("public/proof/fonts"),
    "src/rig/shots.ts", "src/rig/close-views.ts", "src/rig/frame-fit.ts", "src/rig/routes.ts", "src/rig/kinds.ts",
    "src/content/rig/parts.yml", "src/pages/proof/render/_capture.astro",
    "scripts/frames.mjs", "scripts/encode-frame.mjs", "frames.toolchain.json", "pnpm-lock.yaml",
  ];
  const design = readFileSync(join(root, "DESIGN.md"), "utf8");
  const tokens = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(design);
  if (!tokens) throw Error("Missing design tokens in DESIGN.md");
  const sourcesByPath = { "DESIGN.md": hash(tokens[1]) };
  for (const path of paths.sort()) sourcesByPath[path] = hash(readFileSync(join(root, path)));
  return { inputs: hash(JSON.stringify(sourcesByPath)), sources: sourcesByPath };
}

// Only an explicit candidate check reads a staged lock. Selecting a different
// catalogue with --frames must never change what a strict build accepts.
export function checkFrameLock(dir, candidate = false) {
  const path = join(candidate ? dir : root, "frames.lock.json");
  const remedy = "Re-render phone and desk with task frames:render, review both sets, then run task frames:install.";
  if (!existsSync(path)) throw Error(`Missing ${candidate ? "candidate " : ""}frames.lock.json. ${remedy}`);
  const lock = JSON.parse(readFileSync(path, "utf8"));
  const { inputs, sources } = frameInputs();
  if (inputs !== lock.inputs) {
    const paths = new Set([...Object.keys(sources), ...Object.keys(lock.sources ?? {})]);
    const changed = [...paths].filter(name => sources[name] !== lock.sources?.[name]).sort();
    throw Error(`Stale frames. ${remedy}\nInputs changed since capture:\n  ${changed.join("\n  ") || "frames.lock.json"}`);
  }

  const catalog = join(dir, "index.json");
  const restore = `Install the catalogue matching frames.lock.json. ${remedy}`;
  if (!existsSync(catalog)) throw Error(`Missing frame catalogue. ${restore}`);
  const index = JSON.parse(readFileSync(catalog, "utf8"));
  const id = (key, set) => `${key}.${set}.${WIDTH[set]}`;
  const files = new Map(lock.files.map(file => [id(file.key, file.set), file]));
  const shots = ["phone", "desk"].flatMap(set => shotKeys(set).map(key => id(key, set)));
  const stale = shots.filter(name => {
    const file = files.get(name);
    return !file || file.picture !== index[name]?.file || file.record !== index[name]?.record;
  });
  if (stale.length || shots.length !== lock.files.length)
    throw Error(`Frame catalogue differs from frames.lock.json. ${restore}\nStale shots:\n  ${stale.join("\n  ") || "the shot list"}`);
}
