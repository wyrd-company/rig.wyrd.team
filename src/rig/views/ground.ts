// The ground: the first stop of the climb, and the site's front page.

import type { MakeView } from "./view.ts";

export const ground: MakeView = () => ({ close: null, pin: null, stop: () => "ground" });
