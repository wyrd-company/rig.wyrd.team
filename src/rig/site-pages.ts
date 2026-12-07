// What each of the site's pages gives the layout: its address, title,
// description, the stills of its frame in both sets, and the data file's
// address. Server-side only.

import { loadRig, rigData } from "./content.ts";
import type { Rig } from "./content.ts";
import { site } from "./routes.ts";
import { stillsFor, framesData } from "./site.ts";
import { phoneCallouts } from "../scene/views/phone-callouts.ts";
import { CABIN, CABIN_STEPS } from "./shots.ts";

export type SiteType = "ground" | "level" | "landing" | "part" | "wire" | "manifest";

export const loadSite = () => loadRig(site);

/** The site's data file: the Rig's names and addresses, and for the frames
 * stage which shot each address shows. */
export const siteData = (rig: Rig) => rigData(rig, framesData(rig));

// Label positions on the open sky or ground around the four full landing stills.
// Percentages refer to the whole phone picture, which the read page never crops.
const landingTagSpots: Readonly<Record<string, Readonly<Record<string, readonly [number, number]>>>> = {
  frame: { "operators-and-agents": [46, 38], "lantern-designing": [100, 61], "kaizen-locker": [0, 68] },
  prove: {
    "operators-and-agents": [52, 30], "lantern-executing": [0, 41.5], "lantern-boat": [32, 58.5],
    "lantern-public-assets": [76, 64], "lantern-reporting": [100, 35.75],
  },
  review: { "operators-and-agents": [45, 34.5], "lantern-review": [0, 62], "lantern-standards": [20, 68], "plumb-line": [100, 40.5] },
  merge: { "operators-and-agents": [33, 37], "instruction-pennants": [25, 59], "skills-repository": [74, 24] },
};

function stillTags(rig: Rig, slug: string) {
  const { callouts } = rig.places[slug];
  const parts = phoneCallouts[slug] ?? callouts.map(c => c.part);
  return parts.map(part => {
    const callout = callouts.find(c => c.part === part);
    if (!callout) throw Error(`Phone callout ${part} is missing from ${slug}`);
    return {
      href: rig.partAddress(part),
      text: callout.label_short ?? callout.label ?? rig.parts[part].name,
      spot: landingTagSpots[slug]?.[part],
    };
  });
}

export async function sitePage(type: SiteType, slug = "") {
  const rig = await loadSite();
  const { addressOf } = site;
  let address: string, name: string, description: string;
  if (type === "ground") {
    address = addressOf({ ground: true });
    name = rig.site.arrive.title;
    description = rig.site.page.description;
  } else if (type === "manifest") {
    address = addressOf({ manifest: true });
    name = rig.site.manifest.title;
    description = rig.site.manifest.sentence;
  } else if (type === "level" || type === "landing") {
    const place = rig.places[slug];
    address = type === "level" ? addressOf({ level: slug }) : addressOf({ landing: slug });
    name = place.stack_name ? `${place.rig_name} · ${place.stack_name}` : place.rig_name;
    description = place.sentence_short;
  } else if (type === "part") {
    const part = rig.parts[slug];
    address = rig.partAddress(slug);
    name = part.name;
    description = part.sentence;
  } else {
    const wire = rig.wires[slug];
    address = addressOf({ wire: slug });
    name = wire.title;
    description = wire.sentence;
  }
  const data = await siteData(rig);
  const stepStills = type === "part" && slug === CABIN
    ? Array.from({ length: CABIN_STEPS }, (_, i) => stillsFor(rig, `${address}#step-${i + 1}`))
    : undefined;
  return {
    rig,
    address,
    stepStills,
    page: {
      title: type === "ground" ? rig.site.page.title : `${name} — The Rig`,
      description,
      stills: stillsFor(rig, address),
      phoneTags: type === "ground" ? stillTags(rig, "ground")
        : type === "level" || type === "landing" ? stillTags(rig, slug) : undefined,
      frameAlt: type === "ground" ? "The Rig on the plain at dusk" : `The Rig at ${name}`,
      dataHref: data.href,
      cannotDraw: rig.site.states.cannot_draw.text,
    },
  };
}
