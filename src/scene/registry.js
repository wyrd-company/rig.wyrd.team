import { KINDS } from "../rig/kinds.ts";
import { defaultBodies, defaultPlacements, fittingNames } from "./defaults.js";

const kindOwner = {
  leg: "legs-and-keel", pod: "legs-and-keel", light: "horizon",
  group: "cabins", module: "cabins", crate: "cabins", key: "cabins",
  rack: "workbench", tool: "workbench", hoist: "workbench", extension: "workbench",
  landing: "rigging", lantern: "rigging", pennant: "rigging",
};

export function definitions(modules) {
  const includes = [],
    bodies = new Map(),
    placements = new Map(),
    fallbacks = new Map();
  const defaults = new Map();
  const rules = new Map();
  const routes = new Map(),
    views = new Map(),
    points = new Map();
  const define = (table) => (name, value) => {
    if (table.has(name)) throw Error("Duplicate scene definition: " + name);
    table.set(name, value);
  };
  const api = {
    include: (matches) => includes.push(matches),
    defineBody: define(bodies),
    placePart: define(placements),
    placeUntilCarried: define(fallbacks),
    defineRoute: define(routes),
    defineView: define(views),
    definePoint: define(points),
  };
  for (const [path, install] of Object.entries(modules)) {
    const defineKind = (table) => (kind, value) => {
      if (kind === "structure" || kind === "landmark")
        throw Error(kind + " spans levels; define its body and placement by slug");
      if (!kindOwner[kind] || !path.startsWith("./levels/" + kindOwner[kind] + "/"))
        throw Error(kind + " belongs in levels/" + kindOwner[kind]);
      define(table)(kind, value);
    };
    install({ ...api, defineDefault: defineKind(defaults), definePlacement: defineKind(rules) });
  }
  for (const kind of KINDS) {
    if (!defaults.has(kind)) defaults.set(kind, defaultBodies[kind]);
    if (!rules.has(kind)) rules.set(kind, defaultPlacements[kind]);
  }
  return {
    includes,
    bodies,
    placements,
    fallbacks,
    defaults,
    rules,
    routes,
    views,
    points,
  };
}

export function unknownDefinitions(parts, defs) {
  const explicit = new Set([...defs.bodies.keys(), ...defs.placements.keys(), ...defs.fallbacks.keys()]);
  return [...explicit].filter(slug => !Object.hasOwn(parts, slug));
}

// The renderer and the build check enumerate exactly the same instances.
// Indices belong to slugs, including when two carriers mount the same part.
export function registry(parts, defs) {
  const entries = new Map();
  for (const [slug, data] of Object.entries(parts)) {
    const part = { ...data, slug };
    if (!defs.includes.some((matches) => matches(part))) continue;
    const body = defs.bodies.get(slug) ?? defs.defaults.get(part.kind);
    if (!body) throw Error("No body for " + slug);
    for (const name of fittingNames[part.kind]) {
      if (!body.fittings[name]) throw Error(slug + " lacks fitting " + name);
    }
    entries.set(slug, {
      part,
      body,
      id: entries.size + 1,
      carriers: [part.on ?? null, ...(part.also_on ?? [])],
    });
  }
  if (entries.size > 4096) throw Error("Scene exceeds 4096 parts");
  return entries;
}
