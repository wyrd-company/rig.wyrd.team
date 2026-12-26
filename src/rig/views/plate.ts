// A part's plate, in the panel, with the part marked in the picture. What a leg
// and a rack name, and what a visitor does with the picture itself, is the
// desk's, in desk.ts: a phone does not fetch it.

import { newPin } from "./markers.ts";
import type { Desk } from "./desk.ts";
import type { MakeView } from "./view.ts";

const PHONE = "(width <= 700px), (orientation: landscape) and (height <= 500px)";

export const plate: MakeView = (rig) => {
  let desk: Desk | null = null, asked = false;
  const phone = matchMedia(PHONE);
  /** The navigation spike's stand-ins have no picture to press or to name. */
  async function fetchDesk() {
    if (asked || phone.matches || !rig.data.shots) return;
    asked = true;
    desk = (await import("./desk.ts")).desk(rig);
    rig.layout();
  }
  phone.addEventListener("change", fetchDesk);
  void fetchDesk();
  return {
    close: "close_plate",
    pin: {
      numbered: false,
      draw: (mark, _label, _filled, layer) => layer.tag(`marker-${mark}`, () => newPin("span", "marker")),
    },
    pictured: (place) => desk?.pictured(place) ?? place,
    names: (layer, area) => desk?.names(layer, area),
    marks: () => desk?.marks(),
  };
};
