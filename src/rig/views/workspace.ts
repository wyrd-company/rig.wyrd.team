// The workspace: the new cabin's plate, with the container's steps in it and
// the one control that plays them. Each step has a picture of its own, so none
// is marked. A stage that plays the sequence itself is asked to, by sequence.ts;
// over any other, step-player.ts shows one step's picture after another.

import { CABIN } from "../shots.ts";
import { StepPlayer } from "../step-player.ts";
import type { MakeView } from "./view.ts";

/** What the control does over a stage. */
export type Player = {
  /** What it does next, a key of the copy's controls, or null where nothing plays. */
  readonly control: string | null;
  press(): void;
  /** Another stage draws the Rig now. */
  replaced?(): void;
};

const nothing: Player = { control: null, press() {} };

export const workspace: MakeView = (rig) => {
  const goTo = (step: number) => rig.change({ type: "go", place: { at: "part", part: CABIN, step } });
  let label = "play_steps";
  let changed = () => {};
  // The place the stills' player asked for. Any other is the visitor's own.
  let asked = 0;
  const stills = new StepPlayer({
    show: (step) => { asked = step; goTo(step); asked = 0; },
    fetch: (step) => rig.stage?.prefetch?.({ at: "part", part: CABIN, step }),
    stopped: (step) => rig.navigator.nameStep(step),
    label: (key) => { label = key; changed(); },
  });
  const overStills: Player = {
    // Reduced motion has a still for each step, and nothing plays.
    get control() { return rig.stage && !rig.state.reducedMotion ? label : null; },
    press: () => stills.press(),
  };
  rig.on("arrive", () => stills.settled());

  return {
    close: "close_plate",
    pin: null,
    whole: true,
    enter(words, left) {
      const button = words.querySelector<HTMLButtonElement>("[data-play-steps]");
      if (!button) return;
      let player = nothing, { place } = rig.state;
      let running = new AbortController();
      changed = () => {
        const { control } = player;
        button.hidden = !control;
        if (control) button.textContent = rig.data.controls[control];
      };
      const take = async () => {
        running.abort();
        const { signal } = (running = new AbortController());
        const container = rig.stage?.container;
        player = container ? nothing : overStills;
        changed();
        if (!container) return;
        // Only a desk that draws the Rig has use for it.
        const { sequence } = await import("./sequence.ts");
        if (signal.aborted) return;
        player = sequence(rig, container, { changed: () => changed(), goTo, button }, signal);
        changed();
      };
      button.onclick = () => player.press();
      rig.on("stage", () => { player.replaced?.(); void take(); }, left);
      rig.on("change", () => {
        if (rig.state.reducedMotion || (rig.state.place !== place && !asked)) stills.leave();
        ({ place } = rig.state);
        changed();
      }, left);
      left.addEventListener("abort", () => {
        running.abort();
        stills.leave();
        changed = () => {};
      });
      void take();
    },
  };
};
