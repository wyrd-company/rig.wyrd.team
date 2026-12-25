// The climb: the four levels and the five landings, above the ground, and what
// stands round the view on the desk, which every view has.

import { LEVELS, LANDINGS } from "../routes.ts";
import type { MakeView, Rig } from "./view.ts";

const STOPS: readonly string[] = [...LEVELS, ...LANDINGS];

/** The control that Back or Forward returns the keyboard to. */
export type Entry = { focus: string | null };

/** Keeps what stands round the view on the desk up to date. It is a file of its
 * own, which a phone never asks for. The page is whole without it: see rig.css. */
function furnish(rig: Rig) {
  // The navigation spike's pages have none of it.
  if (!document.body.classList.contains("rig-site")) return;
  const wide = matchMedia("(min-width: 700.02px) and (not ((orientation: landscape) and (max-height: 500px)))");
  // Heard before the navigator hears of it, which has the entry without its
  // control while it changes the words.
  const entry: Entry = { focus: null };
  window.addEventListener("popstate", ({ state }) => { entry.focus = state?.focus ?? null; });
  const come = () => {
    if (!wide.matches) return;
    wide.removeEventListener("change", come);
    void import("./climb/furniture.ts").then(({ furniture }) => furniture(rig, entry));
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
