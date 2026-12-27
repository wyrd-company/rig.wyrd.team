// What a desk has of a wire and of the container, added to both views as it comes. It
// comes with desk.ts, before a desk's stage is made, and a phone fetches none of it. A
// phone's own file is not to grow for any of this. So all of it is added from here, to
// what the tour and the host have, and what these need of that file is what is there.

import { container } from "./workspace/container.ts";
import { route } from "./wires/route.ts";
import type { TheRig } from "../the-rig.ts";
import { keepClear } from "./beside.ts";
import type { Rig, View } from "./view.ts";

/** Adds a desk's part to a view. */
function extend(rig: Rig, view: View, { enter, ...rest }: Partial<View> & Required<Pick<View, "enter">>, shown: boolean) {
  const own = view.enter;
  Object.assign(view, rest, {
    enter(words, left) {
      own?.(words, left);
      enter(words, left);
    },
  } satisfies Partial<View>);
  // The words can be there already, in a window that has just become a desk's.
  const { words } = rig, left = new AbortController();
  if (!shown || !words) return;
  enter(words, left.signal);
  rig.on("change", () => { if (rig.words !== words) left.abort(); }, left.signal);
}

/** A picture that is to be seen whole is given an area of its own shape, where the style
 * has the page's own picture: see workspace/container.css. */
function seenWhole({ host, tour }: TheRig) {
  const box = host.box.bind(host);
  host.box = () => {
    const given = box(), whole = tour.whole && host.choice !== "frames-phone";
    tour.frame.toggleAttribute("data-whole", whole);
    if (!whole) return given;
    const { top, height } = tour.frame.querySelector(".still")!.getBoundingClientRect(), from = top - tour.frame.getBoundingClientRect().top;
    return { ...given, clear: { ...given.clear, top: from, bottom: given.height - from - height } };
  };
}

export function wide(rig: Rig) {
  const { place } = rig.state, page = rig as unknown as TheRig, { tour } = page, { wire, workspace } = tour["views"];
  seenWhole(page);
  keepClear(tour["markers"], tour["layer"].root);
  extend(rig, wire, route(rig, wire.pin!), place.at === "wire");
  extend(rig, workspace, container(rig), place.at === "part" && !!rig.words?.querySelector("[data-play-steps]"));
}
