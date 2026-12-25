// The climb: the four levels and the five landings, above the ground.

import { LEVELS, LANDINGS } from "../routes.ts";
import type { MakeView } from "./view.ts";

const STOPS: readonly string[] = [...LEVELS, ...LANDINGS];

export const climb: MakeView = () => ({
  close: null,
  pin: null,
  stop: (place) => (place.at === "climb" ? STOPS[Math.round(place.station) - 1] ?? null : null),
});
