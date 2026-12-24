// The climb: the four levels and the five landings, above the ground.

import { LEVELS, LANDINGS } from "../routes.ts";
import type { View } from "./view.ts";

const STOPS: readonly string[] = [...LEVELS, ...LANDINGS];

export const climb = (station: number): View =>
  ({ close: null, step: null, stop: STOPS[Math.round(station) - 1] ?? null, pin: null });
