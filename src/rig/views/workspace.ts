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
  /** Another stage draws the Rig now. It stops, with the step it was in named by
   * the state and the address, and gives that step where it can be carried on
   * from. */
  replaced(): number | null;
};

const nothing: Player = { control: null, press() {}, replaced: () => null };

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
    // Reduced motion has a still for each step, and nothing plays. The navigation
    // spike's stand-ins have none.
    get control() { return rig.stage && rig.data.shots && !rig.state.reducedMotion ? label : null; },
    press: () => stills.press(),
    replaced() {
      const { at } = stills;
      if (at) rig.navigator.nameStep(at);
      stills.leave();
      return at;
    },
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
      /** Hands the control to what plays over the stage there is. The pictures
       * carry on from `step`. The live sequence has no way to. */
      const take = async (step: number | null = null) => {
        running.abort();
        const { signal } = (running = new AbortController());
        const container = rig.stage?.container;
        player = container ? nothing : overStills;
        if (!container && step) stills.stand(step);
        changed();
        if (!container) return;
        // A phone does not fetch it. A stage that plays by itself came with it.
        const { sequence } = await import("../live.ts");
        if (signal.aborted) return;
        player = sequence(rig, container, { changed: () => changed(), goTo, button }, signal);
        changed();
      };
      button.onclick = () => player.press();
      rig.on("stage", () => {
        // The pictures' player goes on over another set of pictures.
        if (player === overStills && rig.stage && !rig.stage.container) return changed();
        void take(player.replaced());
      }, left);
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
