// The workspace: the new cabin's plate, with the container's steps in it and
// the one control that plays them. Each step has a picture of its own, so none
// is marked. A stage that plays the sequence itself is asked to, by sequence.ts;
// over any other, step-player.ts shows one step's picture after another. What
// the desk has besides is in workspace/container.ts.

import type { Place } from "../routes.ts";
import { CABIN } from "../shots.ts";
import { StepPlayer } from "../step-player.ts";
import type { MakeView } from "./view.ts";
import { onDesk } from "./wide.ts";

/** The place that records the step a play has stopped in. */
export type Stopped = Extract<Place, { at: "part" }> & { step: number };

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

export const workspace: MakeView = (rig) => {
  const at = (step: number): Stopped => ({ at: "part", part: CABIN, step });
  /** Names a step in the address, unless Back has taken that to another page
   * whose words are still to come. */
  function name(step: number) {
    if (location.pathname === rig.routes.addressFromPlace({ ...at(step), step: null })) rig.navigator.nameStep(step);
  }
  let label = "play_steps";
  let changed = () => {};
  // The place the stills' player asked for. Any other is the visitor's own.
  let asked = 0;
  const stills = new StepPlayer({
    show: (step) => { asked = step; rig.change({ type: "go", place: at(step) }); asked = 0; },
    fetch: (step) => rig.stage?.prefetch?.(at(step)),
    stopped: name,
    label: (key) => { label = key; changed(); desk.part?.changed(); },
  });
  const overStills: Player = {
    // Reduced motion has a still for each step, and nothing plays. The navigation
    // spike's stand-ins have none.
    get control() { return rig.stage && rig.data.shots && !rig.state.reducedMotion ? label : null; },
    press: () => stills.press(),
    replaced() {
      const step = stills.at;
      if (step) name(step);
      stills.leave();
      return step;
    },
  };
  rig.on("arrive", () => stills.settled());
  const desk = onDesk(rig, async () => (await import("./workspace/container.ts")).container(rig, () => {
    const { container } = rig.stage ?? {};
    return container ? container.mode === "playing" : stills.playing;
  }));

  return {
    close: "close_plate",
    pin: null,
    whole: true,
    names: (layer, area) => desk.part?.names(layer, area),
    press: () => !!desk.part?.press(),
    enter(words, left) {
      const button = words.querySelector<HTMLButtonElement>("[data-play-steps]");
      if (!button) return;
      let player: Player, { place } = rig.state;
      let running = new AbortController();
      changed = () => {
        const { control } = player, words = control && rig.data.controls[control];
        if (words && button.textContent !== words) button.textContent = words;
        rig.reveal(button, !!words);
      };
      /** Hands the control to what plays over the stage there is. The pictures
       * carry on from `step`. The live sequence has no way to. */
      const take = (step: number | null = null) => {
        running.abort();
        const { signal } = (running = new AbortController());
        const { container, steps } = rig.stage ?? {};
        if (container && steps) {
          const record = (stop: Stopped) => { name(stop.step); rig.change({ type: "go", place: stop }); };
          player = steps(rig, container, { changed: () => changed(), record, button }, signal);
        } else {
          player = overStills;
          if (step) stills.stand(step);
        }
        changed();
      };
      button.onclick = () => player.press();
      rig.on("stage", () => {
        // The pictures' player goes on over another set of pictures.
        if (player === overStills && rig.stage && !rig.stage.container) return changed();
        take(player.replaced());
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
      take();
      desk.enter(words, left);
    },
  };
};
