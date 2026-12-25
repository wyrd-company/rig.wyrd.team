#!/usr/bin/env node
// `pnpm build`: the one way the site is built, on a laptop and in the
// deployment, as docs/technical-designs/content-and-pages.yml,
// `build-and-deploy`, describes it. Four steps, in order, stopping at the
// first that fails:
//
//   1. check-rig     the content, the relations and the routes agree
//   2. check-frames  the accepted frames are present, and `shotFor` finds a
//                    frame for every Rig address and step in both sets
//   3. astro build   from a copy of the checkout that leaves out the proof's
//                    and the navigation spike's routes unless asked for, with
//                    only the frames the addresses use
//   4. check-dist    every link and anchor, the byte limits, and that nothing
//                    is in dist that is not on the address list
//
//   node scripts/build.mjs [--out dist] [--with proof,spike] [--deploy] [--links file] [--frames directory]
//
//   node scripts/build.mjs --inspect node_modules/.rigbuild/inspection
//
// After the strict build passes, write a separate, non-deployable copy
// with the proof routes. Only the strict output goes to check-dist.
// Give both outputs as direct paths without symlinks in either path.
// The inspection page reads its starting pace from src/scene/pace.js.
// Run node --test tests/inspection-build.test.mjs with frames installed.
//
// `--with` builds the proof's or the spike's routes as well, as the
// development address does; check-dist then fails, as it would a deployment.
// `--deploy` refuses a build from a tree with uncommitted changes.
// `--links` builds with another list of the sources that may be linked than
// src/content/rig/links.yml, for the suite's fixtures: the two checks read it
// too, and the checkout's own file is not touched. A build for deployment
// takes none.
// --frames selects the catalog for both checks, the asset copy and Astro.
// Needs nothing but Node and the installed packages.

import { cpSync, mkdirSync, rmSync, symlinkSync, readdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { lstatSync, readFileSync } from "node:fs";
import { checkFrameLock } from "./frame-lock.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const out = resolve(arg("--out", join(root, "dist")));
const withRoutes = new Set((arg("--with", "") || "").split(",").filter(Boolean));
const deploy = args.includes("--deploy");
const inspect = args.includes("--inspect") ? arg("--inspect") : null;

// Either build replaces its output tree. A link followed during preflight
// can disappear with that tree, changing where the other path leads.
// Check every existing component before either build can remove anything.
function hasSymlink(path) {
  for (let current = path; current !== dirname(current); current = dirname(current)) {
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) return true;
  }
  return false;
}

function overlap(a, b) {
  const left = join(a, sep), right = join(b, sep);
  return left.startsWith(right) || right.startsWith(left);
}

if (inspect !== null) {
  if (!inspect || inspect.startsWith("-") || deploy || withRoutes.size)
    throw Error("Use --inspect <directory> without --deploy or --with");
  const dest = resolve(inspect);
  if (overlap(out, dest) || hasSymlink(out) || hasSymlink(dest))
    throw Error("The strict and inspection outputs must be separate directories with no symlinks in either path");
}
const linksArg = arg("--links", null);
const linksFile = linksArg ? resolve(linksArg) : null;
if (linksFile && deploy) {
  console.error("--links is for the suite's fixtures; a build for deployment uses src/content/rig/links.yml");
  process.exit(1);
}
const framesDir = resolve(arg("--frames", join(root, "public/frames")));
const framesFlag = ["--frames", framesDir];
const linksFlag = linksFile ? ["--links", linksFile] : [];
const work = join(root, "node_modules/.rigbuild", out.replace(/[^a-z0-9]+/gi, "-"));
const copy = join(work, "root");
const shotsReport = join(work, "shots.json");

const step = (name, fn) => {
  const t = Date.now();
  console.log(`\n▶ ${name}`);
  fn();
  console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`);
};
const node = (script, extra = []) => execFileSync("node", [join(root, "scripts", script), ...extra], { stdio: "inherit", cwd: root });

// The build's identity: the commit, marked where the tree has changes.
const git = (...a) => execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim();
let build = "unversioned";
try {
  build = git("rev-parse", "--short=12", "HEAD") + (git("status", "--porcelain") ? "-dirty" : "");
} catch {}

try {
  // check-rig also reads records. Diagnose stale inputs before those records
  // can report unknown parts from a different version of the scene.
  checkFrameLock(framesDir);
  step("check-rig", () => node("check-rig.mjs", [...linksFlag, ...framesFlag]));
  step("check-frames", () => node("check-frames.mjs", [
    ...framesFlag, "--report", shotsReport,
  ]));

  astroBuild(out, withRoutes);
  step("check-dist", () => node("check-dist.mjs", [out, ...(deploy ? ["--deploy"] : []), ...linksFlag]));
  if (inspect) astroBuild(resolve(inspect), new Set(["proof"]));
  console.log(`\nbuilt ${build} into ${out}`);
} catch (e) {
  console.error(`\nbuild failed${e?.message && !e.status ? `: ${e.message}` : ""}`);
  process.exit(1);
}

function astroBuild(out, withRoutes) {
  step(`astro build → ${relative(root, out) || "."}${withRoutes.size ? ` (with ${[...withRoutes].join(", ")})` : ""}`, () => {
    rmSync(copy, { recursive: true, force: true });
    mkdirSync(copy, { recursive: true });
    const leaveOut = [
      // The scene is built from modules in src/proof, so they stay. Its pages
      // and its public files do not.
      ...(withRoutes.has("proof") ? [] : ["src/pages/proof", "public/proof"]),
      ...(withRoutes.has("spike") ? [] : ["src/pages/spike"]),
      "public/frames", "public/storyboards",
    ].map((p) => join(root, p));
    for (const path of ["astro.config.mjs", "package.json", "tsconfig.json", "src", "docs/foundation", "public"])
      cpSync(join(root, path), join(copy, path), {
        recursive: true,
        filter: (src) => !leaveOut.some((p) => src === p || src.startsWith(p + "/")),
      });
    if (withRoutes.has("proof")) {
      mkdirSync(join(copy, "design/copy"), { recursive: true });
      copyFileSync(join(root, "design/copy/copy.yml"), join(copy, "design/copy/copy.yml"));
    }
    // Only the frames the addresses use: the pictures and records the
    // site's data file names, as check-frames computed them.
    const shots = JSON.parse(readFileSync(shotsReport, "utf8"));
    mkdirSync(join(copy, "public/frames"), { recursive: true });
    for (const name of shots.used) copyFileSync(join(framesDir, name), join(copy, "public/frames", name));
    if (withRoutes.has("proof")) cpSync(framesDir, join(copy, "public/frames"), { recursive: true });
    if (linksFile) copyFileSync(linksFile, join(copy, "src/content/rig/links.yml"));
    // The copy's own node_modules of links, so Astro's content cache is its
    // own and never the dev server's.
    mkdirSync(join(copy, "node_modules"));
    for (const name of readdirSync(join(root, "node_modules")))
      if (!name.startsWith(".")) symlinkSync(join(root, "node_modules", name), join(copy, "node_modules", name));
    rmSync(out, { recursive: true, force: true });
    // Astro runs in the copy, so its caches and temporary files are the
    // copy's; the frames' index and records are read from the checkout.
    execFileSync(join(root, "node_modules/.bin/astro"), ["build", "--root", copy, "--outDir", out], {
      stdio: "inherit",
      cwd: copy,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", RIG_BUILD: build, RIG_FRAMES: framesDir },
    });
  });
}
