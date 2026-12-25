// Loads the collections once and gives the pages and the data file the
// lookups they share. Server-side only.
//
// The lookups are made at a base: the site's pages load the Rig at the root
// (`loadRig(site)`), and the navigation spike's pages, which call `loadRig()`
// with nothing, keep theirs under /spike.

import { getCollection, getEntry } from "astro:content";
import { spike, site as siteRoutes, LEVELS, LANDINGS } from "./routes.ts";
import type { Routes } from "./routes.ts";
import { BUILD } from "./build.ts";
import { createHash } from "node:crypto";
import type { Source } from "./links.ts";
import { readSceneParts } from "../scene/parts.node.js";

export async function loadRig(routes: Routes = spike) {
  const [partList, placeList, wireList, noteList, linkList, site] = await Promise.all([
    getCollection("parts"),
    getCollection("places"),
    getCollection("wires"),
    getCollection("notes"),
    getCollection("links"),
    getEntry("interface", "site"),
  ]);
  if (!site) throw new Error("interface.yml has no `site` entry");
  const { addressOf } = routes;
  const links: Source[] = linkList.map((e) => ({ slug: e.id, ...e.data }));
  const parts = Object.fromEntries(partList.map((e) => [e.id, e.data]));
  const places = Object.fromEntries(placeList.map((e) => [e.id, e.data]));
  const wires = Object.fromEntries(wireList.map((e) => [e.id, e.data]));
  const levelByNumber = Object.fromEntries(
    placeList.filter((e) => e.data.kind === "level").map((e) => [e.data.number, e.id]),
  );
  const partAddress = (slug: string) => addressOf({ part: slug, kind: parts[slug]?.kind ?? "part" });
  const thingAddress = (slug: string) => (wires[slug] ? addressOf({ wire: slug }) : partAddress(slug));
  const thingName = (slug: string) => (wires[slug] ? `${wires[slug].name} wire` : (parts[slug]?.name ?? slug));
  const placeAddress = (slug: string) => {
    const kind = places[slug]?.kind;
    return kind === "ground" ? addressOf({ ground: true })
      : kind === "level" ? addressOf({ level: slug })
      : addressOf({ landing: slug });
  };
  return {
    routes, parts, places, wires, notes: noteList, links, site: site.data, levelByNumber,
    partList, placeList, wireList,
    partAddress, thingAddress, thingName, placeAddress,
  };
}
export type Rig = Awaited<ReturnType<typeof loadRig>>;

/** The spike's stops of the climb in order, as addresses. */
export const climbAddresses = spike.climb;

export { frameOf as frameFor } from "./routes.ts";

/** The Rig's data file: names and addresses for what the Rig needs before any
 * selection, named by a hash of its contents. `extra` is what the site's
 * frames stage adds: the frames and which one each address shows. */
export async function rigData(rig: Rig, extra: Record<string, unknown> = {}) {
  const data = {
    build: BUILD,
    // In the list's own order, which is where the scene puts a pod on its leg and
    // a tool on its rack. A collection comes in the order of its slugs.
    parts: Object.fromEntries(
      Object.keys(readSceneParts("src/content/rig/parts.yml")).map((slug) => [slug, rig.parts[slug]] as const).map(([slug, p]) => [
        slug,
        {
          name: p.name, level: p.level, kind: p.kind, on: p.on ?? null,
          ...(p.also_on ? { also_on: p.also_on } : {}),
          ...(p.on_unknown ? { on_unknown: p.on_unknown } : {}),
        },
      ]),
    ),
    places: Object.fromEntries(
      Object.entries(rig.places).map(([slug, p]) => [
        slug,
        {
          address: rig.placeAddress(slug),
          name: p.rig_name,
          ...(p.stack_name ? { stack: p.stack_name } : {}),
          altitude: p.altitude,
          sentence: p.sentence_short,
          callouts: p.callouts.map((c) => ({
            part: c.part,
            text: c.label ?? rig.parts[c.part].name,
            ...(c.label_short ? { phoneText: c.label_short } : {}),
            line: c.line,
            address: rig.partAddress(c.part),
          })),
        },
      ]),
    ),
    wires: Object.fromEntries(
      Object.entries(rig.wires).map(([slug, w]) => [slug, { name: w.name, address: rig.routes.addressOf({ wire: slug }), steps: w.steps.map((s) => s.at) }]),
    ),
    states: Object.fromEntries(Object.entries(rig.site.states).map(([k, v]) => [k, v.text])),
    controls: Object.fromEntries(Object.entries(rig.site.controls).map(([k, v]) => [k, v.label])),
    ...extra,
  };
  const json = JSON.stringify(data);
  const hash = createHash("sha256").update(json).digest("hex").slice(0, 10);
  return { json, hash, href: `${rig.routes.base}/rig.${hash}.json`, file: `rig.${hash}` };
}

/** A `source` field's passages, each with the note address it rests on. */
export function passages(source: string, routes: Routes = spike) {
  return source.split(/;\s*/).map((text) => {
    const m = /^docs\/foundation\/([A-Za-z0-9-]+)\.md(?:#([a-z0-9-]+))?/.exec(text);
    return { text, address: m ? routes.addressOf({ note: m[1].toLowerCase() }, m[2]) : null };
  });
}

export { LEVELS, LANDINGS, siteRoutes };
