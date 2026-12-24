import { readFileSync } from "node:fs";
import { load } from "js-yaml";

/** The words the inspection page shows of the container's steps: each with its
 * heading, and the labels of the control that plays them. */
export function readContainerSteps(folder = new URL("../content/rig/", import.meta.url)) {
  const read = name => load(readFileSync(typeof folder === "string" ? `${folder}/${name}.yml` : new URL(`${name}.yml`, folder), "utf8"));
  const { controls } = read("interface").site;
  return {
    name: read("parts")["new-cabin"].name,
    steps: read("parts")["new-cabin"].steps.map(({ group, title, line }) => ({ group, title, line })),
    controls: Object.fromEntries(["play_steps", "pause_steps", "resume_steps", "replay_steps", "stand_still", "walk_on"].map(key => [key, controls[key].label])),
  };
}

// Read at build time. Only the fields that affect a drawing cross into the
// browser. The plate copy and the YAML parser stay with the content build.
export function readSceneParts(path = new URL("../content/rig/parts.yml", import.meta.url)) {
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
