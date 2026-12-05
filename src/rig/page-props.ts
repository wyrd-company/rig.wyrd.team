// What the layout needs for each kind of Rig page: its address, title,
// description and frame.
import type { Rig } from "./content.ts";
import { frameFor } from "./content.ts";
import { addressOf } from "./routes.ts";

export type RouteType = "level" | "landing" | "part" | "wire";

export function routeProps(rig: Rig, type: RouteType, slug: string) {
  let address: string, name: string, description: string;
  if (type === "level" || type === "landing") {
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
  const frame = frameFor(address);
  return {
    address,
    title: `${name} — The Rig`,
    description,
    frame,
    frameAlt: `The Rig at ${name}`,
    cannotDraw: rig.site.states.cannot_draw.text,
  };
}
