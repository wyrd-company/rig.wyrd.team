// The part of a view that only a desk has. It is a chunk of its own, which a
// phone never asks for.

import type { Rig } from "./view.ts";

const NARROW = "(width <= 700px), (orientation: landscape) and (height <= 500px)";

export type Wide = {
  /** As a view's: its words are on the page. */
  enter?(words: HTMLElement, left: AbortSignal): void;
};

/** Fetches it with `load`, as the page starts on a desk or once the window is a
 * desk's. `first` says that it was one from the start. */
export function onDesk<Part extends Wide>(rig: Rig, load: (first: boolean) => Promise<Part>) {
  let part: Part | null = null, asked = false;
  let entered: [HTMLElement, AbortSignal] | null = null;
  const narrow = matchMedia(NARROW);
  async function fetch(first: boolean) {
    // The navigation spike's stand-ins have no picture to say anything of.
    if (asked || narrow.matches || !rig.data.shots) return;
    asked = true;
    part = await load(first);
    if (entered && !entered[1].aborted) part.enter?.(...entered);
    rig.layout();
  }
  narrow.addEventListener("change", () => void fetch(false));
  void fetch(true);
  return {
    get part() { return part; },
    enter(words: HTMLElement, left: AbortSignal) {
      entered = [words, left];
      part?.enter?.(words, left);
    },
  };
}
