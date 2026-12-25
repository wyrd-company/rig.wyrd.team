// A traced wire: its route in the panel. Its marks are its steps, each placed
// at the step's fitting, as numbered links to the steps, the chosen one filled.
// How the panel and the marks follow the pulse is the desk's, in wires/route.ts.

import { stepOf } from "../shots.ts";
import { newPin } from "./markers.ts";
import type { MakeView } from "./view.ts";
import { onDesk } from "./wide.ts";

export const wire: MakeView = (rig) => {
  const { routes } = rig;
  const desk = onDesk(rig, async (first) => (await import("./wires/route.ts")).route(rig, first));
  return {
    close: "close_panel",
    pin: {
      numbered: true,
      draw(mark, label, filled, layer) {
        const { wire, n } = stepOf(mark)!;
        const a = layer.tag(`marker-step-${n}`, () => newPin("a", "marker step-marker", String(n)));
        // Reuse the focused link even if the next picture shows another wire.
        const href = routes.addressOf({ wire }, `step-${n}`);
        if (a.getAttribute("href") !== href) a.href = href;
        a.setAttribute("aria-label", `Step ${n}: ${label}`);
        a.classList.toggle("filled", desk.part?.lit(n) ?? filled);
        // On the desk Tab goes through the same links in the panel alone.
        a.tabIndex = rig.stage?.set === "desk" ? -1 : 0;
        return a;
      },
    },
    names: (layer, area) => desk.part?.names(layer, area),
    enter: desk.enter,
  };
};
