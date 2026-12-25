// The workspace's control over a stage that plays the container's steps itself:
// the live one. A step has one owner at a time. While the sequence plays it is
// the sequence's, and the list follows it. When the sequence stops by itself, or
// is paused, the step is recorded in the state and the address, and is theirs.
// Any other change of place is the visitor's, and the stage holds what it says.

import { CABIN } from "../shots.ts";
import type { Sequence } from "../stage.ts";
import type { Rig } from "./view.ts";
import type { Player, Stopped } from "./workspace.ts";

type Hands = {
  /** What the control does next may be another thing now. */
  changed(): void;
  /** Puts the step a play has stopped in into the state and the address. */
  record(stopped: Stopped): void;
  /** The control itself. */
  button: HTMLElement;
};

export function sequence(rig: Rig, container: Sequence, { changed, record, button }: Hands, left: AbortSignal): Player {
  let { mode, step } = container, { place } = rig.state;
  // The press that paused it was on the control, which must not then play it.
  let spent = false;
  function stopped() {
    const stop: Stopped = { at: "part", part: CABIN, step };
    container.recorded(stop);
    place = stop;
    record(stop);
  }
  function follow() {
    if (container.step !== step) rig.light((step = container.step));
    const was = mode;
    mode = container.mode;
    if (was === "playing" && mode !== "playing") stopped();
    changed();
  }
  // A visitor who reaches for anything has stopped watching.
  function reach(event: Event) {
    spent = false;
    if (container.mode !== "playing") return;
    container.pause();
    spent = event.target === button;
    follow();
  }
  document.addEventListener("pointerdown", reach, { capture: true, signal: left });
  document.addEventListener("keydown", reach, { capture: true, signal: left });
  rig.on("picture", follow, left);
  rig.on("change", () => {
    if (rig.state.place === place) return follow();
    // The visitor has gone somewhere, as with Back. That ends a play, and it has
    // not stopped anywhere to be recorded.
    ({ place } = rig.state);
    ({ mode, step } = container);
    changed();
  }, left);
  return {
    get control() { return container.control; },
    press() {
      if (spent) {
        spent = false;
        return;
      }
      container.press();
      // It plays from the view's own angle, and turns back to it by itself.
      rig.change({ type: "turn", yaw: 0 });
      rig.draw();
      follow();
    },
    replaced() {
      if (mode === "playing") stopped();
      return mode === "playing" || mode === "paused" ? step : null;
    },
  };
}
