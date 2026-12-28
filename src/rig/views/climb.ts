// The climb: the four levels and the five landings, above the ground, and what
// stands round the view on the desk, which every view has.

import { LEVELS, LANDINGS } from "../routes.ts";
import type { MakeView, Rig } from "./view.ts";

const STOPS: readonly string[] = [...LEVELS, ...LANDINGS];

/** Keeps what stands round the view on the desk up to date. It is in files of its
 * own, which a phone never asks for. The page is whole without them: see rig.css. */
function furnish(rig: Rig) {
  // The navigation spike's pages have none of it.
  if (!document.body.classList.contains("rig-site")) return;
  const narrow = matchMedia("(max-width: 700px), (orientation: landscape) and (max-height: 500px)");
  const come = (widened?: Event) => {
    if (narrow.matches) return;
    // Until it keeps them, what leads away has its page loaded.
    const at = location.pathname, until = new AbortController();
    narrow.removeEventListener("change", come);
    rig.on("change", () => { if (location.pathname !== at) location.reload(); }, until.signal);
    void import("./climb/coming.ts").then(({ coming }) => coming(rig, !!widened, until), () => {});
  };
  narrow.addEventListener("change", come);
  come();
}

export const climb: MakeView = (rig) => {
  furnish(rig);
  return {
    close: null,
    pin: null,
    stop: (place) => (place.at === "climb" ? STOPS[place.station - 1] ?? null : null),
  };
};
