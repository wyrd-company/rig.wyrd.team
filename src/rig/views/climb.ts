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
  const come = (widened?: Event) => {
    if (!wide.matches) return;
    wide.removeEventListener("change", come);
    // Until it keeps them, and where it cannot be had, a link is the browser's to
    // follow, and anything else that leads away has its page loaded. A step of what
    // is shown is the navigator's, which has to know how many there are to close it.
    const at = location.pathname, until = new AbortController(), { signal } = until;
    document.addEventListener("click", (event) => {
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (link && !(link.pathname === at && link.hash.startsWith("#step-"))) event.stopImmediatePropagation();
    }, { capture: true, signal });
    rig.on("change", () => { if (location.pathname !== at) location.reload(); }, signal);
    // A page that has just been widened is not where its visitor has gone.
    const visitor = { gone: !widened };
    for (const what of ["wheel", "pointerdown", "keydown"]) document.addEventListener(what, () => { visitor.gone = true; }, { capture: true, passive: true, signal });
    void import("./climb/furniture.ts").then(({ furnished }) => furnished(rig, visitor, until), () => {});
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
