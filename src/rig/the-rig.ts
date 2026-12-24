// <the-rig>: upgrades a Rig page. It loads the Rig's data file, starts the
// stage host and the navigator, and from then on owns moving between the
// site's addresses without reloading. Until it runs, and if it cannot, every
// link on the page works as a link.

import type { Place } from "./routes.ts";
import { routesAt } from "./routes.ts";
import type { Base } from "./routes.ts";
import type { State } from "./stage.ts";
import { StageHost } from "./host.ts";
import { Tour } from "./tour.ts";
import type { RigData } from "./tour.ts";
import { Navigator } from "./navigator.ts";
import { FramesStage } from "./frames-stage.ts";
import type { FramesData } from "./frames-stage.ts";
import { StepPlayer } from "./step-player.ts";
import { CABIN } from "./shots.ts";

type Event = { type: "go"; place: Place };

/** The only code that changes the state. */
export function reduce(state: State, event: Event): State {
  switch (event.type) {
    case "go":
      return { ...state, place: event.place, yaw: 0 };
  }
}

export class TheRig extends HTMLElement {
  state: State | null = null;
  host: StageHost | null = null;
  navigator: Navigator | null = null;
  tour: Tour | null = null;

  async connectedCallback() {
    if (this.navigator) return;
    const routes = routesAt((this.dataset.base ?? "/spike") as Base);
    const place = routes.placeFromAddress(new URL(location.href));
    if (!place || !this.dataset.rig) return;
    let data: RigData;
    try {
      data = await (await fetch(this.dataset.rig)).json();
    } catch {
      return; // the page stays a Read surface
    }
    this.state = {
      place,
      yaw: 0,
      walking: false,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    };
    const frames = this.dataset.host === "frames" && data.frames && data.shots
      ? (container: HTMLElement, set: "phone" | "desk") =>
          new FramesStage(container, set, data as unknown as FramesData, routes, data.states.drawing)
      : null;
    const frame = document.querySelector<HTMLElement>("[data-frame]")!;
    const tour = (this.tour = new Tour(data, () => this.host!, routes));
    this.host = new StageHost(
      frame,
      () => this.state!,
      (choice, why) => {
        this.dataset.stage = choice;
        this.dataset.stages = String(this.host!.created);
        tour.staged(choice, why);
        offer();
      },
      frames ? "frames" : "spike",
      frames,
    );
    this.host.onLayout = moving => tour.layout(moving);
    // The container's stills, played by one press. A visitor who has asked for
    // reduced motion picks each one, and nothing plays.
    const at = (step: number): Place => ({ at: "part", part: CABIN, step });
    const control = () => tour.current()?.querySelector<HTMLButtonElement>("[data-play-steps]") ?? null;
    const show = (next: Place) => {
      this.state = reduce(this.state!, { type: "go", place: next });
      this.host?.stage?.show(this.state, 0);
      tour.layout();
    };
    const player = frames && !this.state.reducedMotion ? new StepPlayer({
      show: (step) => { tour.light(at(step)); show(at(step)); },
      fetch: (step) => { const { stage } = this.host!; if (stage instanceof FramesStage) stage.prefetch(at(step)); },
      stopped: (step) => this.navigator!.nameStep(step),
      label: (key) => { const button = control(); if (button) button.textContent = data.controls[key]; },
    }) : null;
    const offer = () => {
      const button = control();
      if (!button || !player) return;
      button.hidden = !(this.host?.stage instanceof FramesStage);
      button.onclick = () => player.press();
    };
    this.host.onSettle = () => { tour.settled(); player?.settled(); };
    this.host.watch(tour.panel);
    this.navigator = new Navigator(tour, data, this.dataset.build ?? data.build, (next) => {
      player?.leave();
      show(next);
      offer();
    }, routes);
    this.host.start();
    this.navigator.start();
    this.dataset.ready = "";
  }
}

customElements.define("the-rig", TheRig);
