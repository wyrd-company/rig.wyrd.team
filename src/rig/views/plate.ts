// A part's plate, in the panel, with the part marked in the picture. What a leg
// and a rack name, and what a visitor does with the picture itself, is the
// desk's: desk.ts adds that to this view as it comes, and a phone does not fetch it.

import { newPin } from "./markers.ts";
import type { MakeView, View } from "./view.ts";

export const plateView: View = {
  close: "close_plate",
  pin: {
    numbered: false,
    draw: (mark, _label, _filled, layer) => layer.tag(`marker-${mark}`, () => newPin("span", "marker")),
  },
};
export const plate: MakeView = () => plateView;
