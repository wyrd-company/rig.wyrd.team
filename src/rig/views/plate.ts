// A part's plate, in the panel, with the part marked in the picture.

import { newPin } from "./markers.ts";
import type { View } from "./view.ts";

export const plate: View = {
  close: "close_plate",
  step: null,
  stop: null,
  pin: {
    numbered: false,
    draw: (mark, _label, _filled, layer) => layer.tag(`marker-${mark}`, () => newPin("span", "marker")),
  },
};
