import { cpSync, mkdirSync, readdirSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";

// Keep the lock, the sources it names and the installed catalogue together.
// Fixtures can change any of them without touching the checkout.
export function copyBuildFixture(copy) {
  for (const path of [
    "frames.lock.json", "frames.standins.json", "frames.toolchain.json", "DESIGN.md", "Taskfile.yml",
    "scripts", "src", "docs/foundation", "design/copy", "public",
    "astro.config.mjs", "package.json", "pnpm-lock.yaml", "tsconfig.json",
  ]) cpSync(path, join(copy, path), { recursive: true });
  mkdirSync(join(copy, "node_modules"));
  for (const name of readdirSync("node_modules"))
    if (!name.startsWith(".") || name === ".bin") symlinkSync(resolve("node_modules", name), join(copy, "node_modules", name), "dir");
}
