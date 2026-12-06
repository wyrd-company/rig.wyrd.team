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
      phoneTags: (type === "level" || type === "landing") ? phoneCallouts[slug]?.map(part => {
        const callout = rig.places[slug].callouts.find(c => c.part === part);
        if (!callout) throw Error(`Phone callout ${part} is missing from ${slug}`);
        return { href: rig.partAddress(part), text: callout.label_short ?? callout.label ?? rig.parts[part].name };
      }) : undefined,
      frameAlt: type === "ground" ? "The Rig on the plain at dusk" : `The Rig at ${name}`,
      dataHref: data.href,
      cannotDraw: rig.site.states.cannot_draw.text,
    },
  };
}
