// The one scheme of addresses. Every link on the site's pages, the Rig's
// element and the checks go through this module. Plain TypeScript with no
// imports, so the browser bundle, the Astro pages and Node scripts share it.
//
// The scheme is one function of a base: the site's addresses are at the root
// (`site`), and the navigation spike keeps its copy of them under `/spike`
// (`spike`). The bare names exported at the end are the spike's, because the
// spike's pages, which this slice does not edit, import them directly. The
// site's code never imports them; it takes `site`, or the routes its page
// was rendered at (`routesAt`), and the check of `dist` fails on any
// `/spike/` address in the built site.

/** The climb, in order: the ground, the four levels, the five landings. */
export const LEVELS = ["legs-and-keel", "cabins", "workbench", "rigging"] as const;
export const LANDINGS = ["frame", "own", "prove", "review", "merge"] as const;

export type Thing =
  | { ground: true }
  | { manifest: true }
  | { level: string }
  | { landing: string }
  | { part: string; kind: string }
  | { wire: string }
  | { note: string };

export type Place =
  | { at: "climb"; station: number }
  | { at: "part"; part: string; step: number | null }
  | { at: "wire"; wire: string; step: number | null }
  | { at: "manifest"; filter: string };

export type Base = "" | "/spike";

const LANDING_PART = /^landing-/;
const SLUG = "([a-z0-9]+(?:-[a-z0-9]+)*)";

/** The address of a step: a fragment of its thing's address. */
export const stepId = (n: number) => `step-${n}`;

/** The scheme at a base. */
export function routesAt(base: Base) {
  /** The address of a thing, with an optional fragment (without its `#`). */
  function addressOf(thing: Thing, fragment?: string): string {
    let path: string;
    if ("ground" in thing) path = "/";
    else if ("manifest" in thing) path = "/manifest/";
    else if ("level" in thing) path = `/levels/${thing.level}/`;
    else if ("landing" in thing) path = `/landings/${thing.landing}/`;
    else if ("part" in thing)
      path = thing.kind === "landing"
        ? `/landings/${thing.part.replace(LANDING_PART, "")}/`
        : `/parts/${thing.part}/`;
    else if ("wire" in thing) path = `/wires/${thing.wire}/`;
    // The notes' front page, README.md, is /notes/ on the site. The spike
    // published it at /spike/notes/readme/ and keeps that address.
    else if (thing.note === "readme" && base === "") path = "/notes/";
    else path = `/notes/${thing.note}/`;
    return base + path + (fragment ? `#${fragment}` : "");
  }

  const patterns: [RegExp, (slug: string, step: number | null) => Place | null][] = [
    [new RegExp(`^${base}/$`), () => ({ at: "climb", station: 0 })],
    [new RegExp(`^${base}/levels/${SLUG}/$`), (s) => {
      const i = LEVELS.indexOf(s as (typeof LEVELS)[number]);
      return i < 0 ? null : { at: "climb", station: 1 + i };
    }],
    [new RegExp(`^${base}/landings/${SLUG}/$`), (s) => {
      const i = LANDINGS.indexOf(s as (typeof LANDINGS)[number]);
      return i < 0 ? null : { at: "climb", station: 5 + i };
    }],
    [new RegExp(`^${base}/parts/${SLUG}/$`), (part, step) => ({ at: "part", part, step })],
    [new RegExp(`^${base}/wires/${SLUG}/$`), (wire, step) => ({ at: "wire", wire, step })],
    [new RegExp(`^${base}/manifest/$`), () => ({ at: "manifest", filter: "" })],
  ];

  /** The place an address shows, or null where it is not a Rig address (a
   * note, an address outside the site, a form the scheme does not have). */
  function placeFromAddress(url: URL): Place | null {
    const step = /^#step-(\d+)$/.exec(url.hash);
    for (const [pattern, make] of patterns) {
      const m = pattern.exec(url.pathname);
      if (m) return make(m[1] ?? "", step ? Number(step[1]) : null);
    }
    return null;
  }

  /** The address of a place. A landing's part has its landing's address. */
  function addressFromPlace(place: Place): string {
    switch (place.at) {
      case "climb": {
        const s = Math.round(place.station);
        if (s <= 0) return addressOf({ ground: true });
        if (s <= 4) return addressOf({ level: LEVELS[s - 1] });
        return addressOf({ landing: LANDINGS[Math.min(s, 9) - 5] });
      }
      case "part":
        return addressOf(
          { part: place.part, kind: LANDING_PART.test(place.part) ? "landing" : "part" },
          place.step ? stepId(place.step) : undefined,
        );
      case "wire":
        return addressOf({ wire: place.wire }, place.step ? stepId(place.step) : undefined);
      case "manifest":
        return addressOf({ manifest: true });
    }
  }

  /** The address of a foundation note's file, as the notes link to each
   * other: `homelab.md#x` becomes `/notes/homelab/#x`, and `README.md`
   * becomes `/notes/`. Null for anything that is not a note. */
  function noteAddress(href: string): string | null {
    const m = /^(?:\.\/)?([A-Za-z0-9-]+)\.md(#.*)?$/.exec(href);
    if (!m) return null;
    return addressOf({ note: m[1].toLowerCase() }) + (m[2] ?? "");
  }

  /** The stops of the climb in order, as addresses. */
  const climb = [
    addressOf({ ground: true }),
    ...LEVELS.map((level) => addressOf({ level })),
    ...LANDINGS.map((landing) => addressOf({ landing })),
  ];

  return { base, addressOf, placeFromAddress, addressFromPlace, noteAddress, climb };
}
export type Routes = ReturnType<typeof routesAt>;

/** The site's addresses, at the root. */
export const site = routesAt("");
/** The navigation spike's copy of them, under /spike. */
export const spike = routesAt("/spike");

/** The routes a page at this address was rendered at. */
export const routesFor = (pathname: string): Routes =>
  pathname === "/spike" || pathname.startsWith("/spike/") ? spike : site;

// --- The navigation spike's names ------------------------------------------
// Imported directly by src/pages/spike/, which this slice leaves as it was.

export const PREFIX = spike.base;
export const { addressOf, placeFromAddress, addressFromPlace, noteAddress } = spike;

/** The spike's stand-in frame for an address: one picture per Rig address,
 * named by it. The site uses `shotFor` and the rendered frames instead. */
export function frameOf(address: string) {
  const path = address.split("#")[0];
  const key = path.slice(PREFIX.length).replace(/^\/|\/$/g, "").replace(/\//g, "-") || "ground";
  return { src: `${PREFIX}/frames/${key}.svg`, width: 1600, height: 900, key };
}
