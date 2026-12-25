// The manifest: every part as a list, in the panel.

import type { MakeView } from "./view.ts";

export const manifest: MakeView = () => ({ close: "close_manifest", pin: null });
