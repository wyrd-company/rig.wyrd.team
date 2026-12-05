import { readdir } from "node:fs/promises";
import { definitions } from "./registry.js";

export async function sceneDefinitions() {
  const root = new URL("./", import.meta.url);
  const files = (await readdir(root, { recursive: true }))
    .filter((name) => /^(levels|wires|views)\/.*\.scene\.js$/.test(name))
    .sort();
  const modules = await Promise.all(
    files.map((name) => import(new URL(name, root))),
  );
  return definitions(modules.map((module) => module.default));
}
