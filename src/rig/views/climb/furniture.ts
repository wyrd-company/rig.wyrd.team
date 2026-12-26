// What stands round the view on the desk: the modes, the altimeter, the wire
// legend and a stop's own words. Page.astro makes them and rig.css puts them
// where they stand, before this runs. This keeps them up to date as the visitor
// goes from place to place, over either stage, and opens the rest of a stop's
// words as a plate.

import { LANDINGS, LEVELS } from "../../routes.ts";
import type { Rig } from "../view.ts";
import { NOT_DESK, plain, stopPlate } from "./stop-plate.ts";

const STOPS: readonly string[] = ["ground", ...LEVELS, ...LANDINGS];
const LEVEL_OF: Record<string, string> = { "01": LEVELS[0], "02": LEVELS[1], "03": LEVELS[2], "04": LEVELS[3] };

/** Takes the furniture over once there is a stage, and not from under a visitor
 * who has gone down to the words below the picture: when they are at the top of
 * the page again. `until` ends what the page did without it. */
export function furnished(rig: Rig, visitor: { readonly gone: boolean }, until: AbortController) {
  const { signal } = until;
  function begin() {
    if (!rig.stage || NOT_DESK.matches || (visitor.gone && scrollY > 0)) return;
    until.abort();
    furniture(rig);
  }
  rig.on("stage", begin, signal);
  window.addEventListener("scroll", begin, { passive: true, signal });
  begin();
}

function furniture(rig: Rig) {
  const { body } = document, { data, routes } = rig;
  const all = (name: string) => [...document.querySelectorAll<HTMLAnchorElement>(`nav > [data-${name}]`)];
  const modes = all("mode"), levels = all("level"), wires = all("wire");
  const climb = modes.find((link) => link.dataset.mode === "climb")!;
  const mark = (links: HTMLElement[], name: string, current: string | null) => {
    for (const link of links) {
      if (link.dataset[name] === current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };

  function follow() {
    const { place } = rig.state;
    const stop = place.at === "climb" ? STOPS[Math.round(place.station)] : null;
    if (stop) {
      // It stays the one behind a part, a wire or the manifest that is opened.
      body.dataset.stop = stop;
      climb.href = routes.addressFromPlace(place);
    }
    // A part is on the climb: Climb closes it.
    mark(modes, "mode", place.at === "part" ? "climb" : place.at);
    mark(wires, "wire", place.at === "wire" ? place.wire : null);
    mark(levels, "level", place.at === "part" ? LEVEL_OF[data.parts[place.part]?.level] ?? "ground"
      : stop && (LANDINGS as readonly string[]).includes(stop) ? "rigging" : stop);
  }

  const plate = stopPlate(rig);
  rig.on("change", follow);
  follow();
  // From here on the rest of a stop's words are in its plate, and the page is as
  // high as the window.
  body.dataset.round = "";
  // In a narrow window the altimeter moves down by the height of the status line,
  // and what is on the picture keeps clear of the altimeter.
  const status = document.querySelector<HTMLElement>(".rig-status")!;
  new ResizeObserver(() => {
    body.style.setProperty("--status", `${status.offsetHeight}px`);
    rig.layout();
  }).observe(status);
  // Climb does what closing does. A link to the place that is shown leads
  // nowhere, and makes no entry in the history: it brings the authored view back.
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>(".modes a, .altimeter a");
    if (!link || !plain(event)) return;
    const { place } = rig.state;
    if (link === climb && place.at !== "climb") rig.navigator.close();
    else if (link.pathname === location.pathname && place.at !== "wire") {
      plate.close();
      rig.change({ type: "turn", yaw: 0 });
    } else return;
    event.preventDefault();
  }, true);
}
