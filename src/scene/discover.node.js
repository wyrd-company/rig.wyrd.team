import { sep } from "node:path";
import { readdir } from "node:fs/promises";
import { definitions } from "./registry.js";

export async function sceneDefinitions() {
  const root = new URL("./", import.meta.url);
  const files = (await readdir(root, { recursive: true }))
    .map((name) => name.split(sep).join("/"))
    .filter((name) => /^(levels|wires|views)\/.*\.scene\.js$/.test(name))
    .sort();
  const modules = await Promise.all(
    files.map((name) => import(new URL(name, root))),
  );
  return definitions(Object.fromEntries(files.map((path, i) => ["./" + path, modules[i].default])));
}
