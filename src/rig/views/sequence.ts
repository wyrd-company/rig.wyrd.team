// The workspace's control over a stage that plays the container's steps itself:
// the live one. The step is the sequence's while it plays, and the state's and
// the address's once it has stopped, as the-scene.yml, `the-stage`, says.

import type { Sequence } from "../stage.ts";
import type { Rig } from "./view.ts";
import type { Player } from "./workspace.ts";

type Hands = {
  /** What the control does next may be another thing now. */
  changed(): void;
  goTo(step: number): void;
  /** The control itself. */
  button: HTMLElement;
};

export function sequence(rig: Rig, container: Sequence, { changed, goTo, button }: Hands, left: AbortSignal): Player {
  let { mode, step } = container;
  // The press that paused it was on the control, which must not then play it.
  let spent = false;
  function stopped() {
    rig.navigator.nameStep(step);
    goTo(step);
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
