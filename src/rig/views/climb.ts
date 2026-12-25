// The climb: the four levels and the five landings, above the ground, and what
// stands round the view on the desk, which every view has.

import { LEVELS, LANDINGS } from "../routes.ts";
import type { MakeView, Rig } from "./view.ts";

const STOPS: readonly string[] = [...LEVELS, ...LANDINGS];

/** Keeps what stands round the view on the desk up to date. It is a file of its
 * own, which a phone never asks for. The page is whole without it: see rig.css. */
function furnish(rig: Rig) {
  // The navigation spike's pages have none of it.
  if (!document.body.classList.contains("rig-site")) return;
  const wide = matchMedia("(min-width: 700.02px) and (not ((orientation: landscape) and (max-height: 500px)))");
  const come = () => {
    if (!wide.matches) return;
    wide.removeEventListener("change", come);
    // Until it is there, and where it cannot be had, a link is the browser's to
    // follow, and anything else that leads away has its page loaded.
    const at = location.pathname, until = new AbortController(), { signal } = until;
    document.addEventListener("click", (event) => {
      if ((event.target as Element).closest?.("a[href]")) event.stopImmediatePropagation();
    }, { capture: true, signal });
    rig.on("change", () => { if (location.pathname !== at) location.reload(); }, signal);
    void import("./climb/furniture.ts").then(({ furniture }) => {
      until.abort();
      furniture(rig);
    }, () => {});
  };
  wide.addEventListener("change", come);
  come();
}

export const climb: MakeView = (rig) => {
  furnish(rig);
  return {
    close: null,
    pin: null,
    stop: (place) => (place.at === "climb" ? STOPS[Math.round(place.station) - 1] ?? null : null),
  };
};
