// The workspace: the new cabin's plate, with the container's steps in it. Each
// step has a picture of its own, so none is marked. step-player.ts plays them.

import type { View } from "./view.ts";

export const workspace = (step: number | null): View =>
  ({ close: "close_plate", step, stop: null, pin: null });
