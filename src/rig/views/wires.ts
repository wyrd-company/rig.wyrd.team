// A traced wire: its route in the panel. Its marks are its steps, each placed
// from the record's entry for that step (its fitting), as numbered links to
// the steps, the chosen one filled.

import type { Routes } from "../routes.ts";
import { stepOf } from "../shots.ts";
import { newPin } from "./markers.ts";
import type { View } from "./view.ts";

export const wire = (step: number | null, routes: Routes): View => ({
  close: "close_panel",
  step,
  stop: null,
  pin: {
    numbered: true,
    draw(mark, label, filled, layer) {
      const { wire, n } = stepOf(mark)!;
      const a = layer.tag(`marker-step-${n}`, () => newPin("a", "marker step-marker", String(n)));
      // Reuse the focused link even if the next picture shows another wire.
      const href = routes.addressOf({ wire }, `step-${n}`);
      if (a.getAttribute("href") !== href) a.href = href;
      a.setAttribute("aria-label", `Step ${n}: ${label}`);
      a.classList.toggle("filled", filled);
      return a;
    },
  },
});
