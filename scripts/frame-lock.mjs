import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, posix, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { load } from "js-yaml";
import { colors } from "../src/proof/tokens.js";
import { shotKeys, WIDTH } from "../src/rig/shots.ts";
import { readSceneParts } from "../src/scene/parts.node.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(join(root, path));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// The renderer uses the generated, flat palette for materials and shaders.
// Check it before capture so a new lock cannot record an outdated palette.
function palette() {
  const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(read("DESIGN.md").toString());
  if (!frontMatter) throw Error("Missing design tokens in DESIGN.md");
  const expected = {};
  for (const [group, value] of Object.entries(load(frontMatter[1]).colors)) {
    if (typeof value === "string") expected[group] = value;
    else for (const [key, color] of Object.entries(value)) expected[group + "-" + key] = color;
  }
  if (!isDeepStrictEqual(expected, colors))
    throw Error("Palette mismatch. Update src/proof/tokens.js from the colors in DESIGN.md before rendering both frame sets.");
  return colors;
}

// Follow the local imports of the capture page and the Node renderer. Scene
// installers are discovered by glob in the browser and by name in Node.
function captureSources() {
  const paths = new Set();
  function visit(path) {
    if (paths.has(path) || path === "scripts/frame-lock.mjs") return;
    paths.add(path);
    const imports = /^\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?\bfrom\s*)?["'](\.[^"']+)["']/gm;
    for (const [, specifier] of read(path).toString().matchAll(imports))
      visit(posix.join(posix.dirname(path), specifier));
  }
  visit("scripts/frames.mjs");
  visit("src/pages/proof/render/_capture.astro");
  for (const file of readdirSync(join(root, "src/scene"), { recursive: true })) {
    const path = file.split(sep).join("/");
    if (/^(levels|wires|views)\/.*\.scene\.js$/.test(path)) visit("src/scene/" + path);
  }
  return paths;
}

export function frameInputs() {
  const sources = {
    "DESIGN.md": hash(JSON.stringify(palette())),
    "src/content/rig/parts.yml": hash(JSON.stringify(readSceneParts())),
  };
  const paths = captureSources();
  paths.add("frames.toolchain.json");
  for (const font of Object.keys(JSON.parse(read("frames.toolchain.json")).fonts))
    paths.add("public/proof/fonts/" + font);
  const { dependencies, devDependencies } = load(read("pnpm-lock.yaml").toString()).importers["."];
  const packages = { ...dependencies, ...devDependencies };
  sources["pnpm-lock.yaml"] = hash(JSON.stringify(["astro", "three", "js-yaml", "puppeteer-core", "sharp"].map(name => packages[name].version)));
  for (const path of [...paths].sort()) sources[path] = hash(read(path));
  return { inputs: hash(JSON.stringify(sources)), sources };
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
    return !file || file.picture !== index[name]?.file || file.record !== index[name]?.record || file.fallback !== index[name]?.fallback;
  });
  if (stale.length || shots.length !== lock.files.length)
    throw Error(`Frame catalogue differs from frames.lock.json. ${restore}\nStale shots:\n  ${stale.join("\n  ") || "the shot list"}`);
}
