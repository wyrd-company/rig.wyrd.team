// <the-rig>: upgrades a Rig page. It loads the Rig's data file, starts the
// stage host and the navigator, and from then on owns moving between the
// site's addresses without reloading. Until it runs, and if it cannot, every
// link on the page works as a link.
//
// It holds the state and hands itself to the views, as `Rig` in views/view.ts
// says. A view needs nothing added here.

import { routesAt } from "./routes.ts";
import type { Base, Place, Routes } from "./routes.ts";
import { opening, reduce } from "./state.ts";
import type { State, TourEvent } from "./state.ts";
import { StageHost } from "./host.ts";
import type { Stages } from "./host.ts";
import { Tour } from "./tour.ts";
import { keptIn } from "./slide.ts";
import { shotOf } from "./views/view.ts";
import type { Events, Rig, RigData } from "./views/view.ts";
import { Navigator } from "./navigator.ts";
import { FramesStage } from "./frames-stage.ts";
import type { FramesData } from "./frames-stage.ts";
import type { PartsList } from "../scene/contracts.ts";

/** Whether the browser gives a WebGL 2 context, asked before the scene is fetched. */
function draws() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

export class TheRig extends HTMLElement implements Rig {
  data!: RigData;
  routes!: Routes;
  state!: State;
  host!: StageHost;
  tour!: Tour;
  navigator!: Navigator;

  get stage() { return this.host?.stage ?? null; }
  get words() { return this.tour.current(); }
  get foot() { return this.tour.foot; }

  async connectedCallback() {
    if (this.navigator) return;
    const routes = (this.routes = routesAt((this.dataset.base ?? "/spike") as Base));
    // Until the navigator runs, Back is the browser's. It can go to an entry of
    // this same page, made before a reload, and then changes the address alone.
    // The page of that address is loaded, as a link's is until then.
    const starting = new AbortController();
    const elsewhere = () => {
      const words = document.querySelector<HTMLElement>("article[data-words]");
      if (!words || words.dataset.address === location.pathname) return false;
      location.reload();
      return true;
    };
    window.addEventListener("popstate", elsewhere, { signal: starting.signal });
    const place = routes.placeFromAddress(new URL(location.href));
    if (elsewhere() || !place || !this.dataset.rig) return;
    try {
      this.data = await (await fetch(this.dataset.rig)).json();
    } catch {
      return void dispatchEvent(new Event("rig:failed")); // the page stays a Read surface
    }
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    this.state = opening(place, motion.matches);
    motion.addEventListener("change", () => this.change({ type: "reduced-motion", reduced: motion.matches }));

    const stages = this.dataset.host === "spike" ? (await import("./stage.ts")).standIns : this.stages();
    const tour = (this.tour = new Tour(this));
    const host = (this.host = new StageHost(
      tour.frame,
      () => this.state,
      (choice, why) => {
        this.dataset.stage = choice;
        this.dataset.stages = String(host.created);
        tour.focus.through(() => {
          tour.staged(choice, why);
          this.tell("stage");
        });
      },
      stages,
      () => tour.whole,
    ));
    host.onLayout = (moving) => tour.layout(moving);
    host.onArrive = () => { tour.layout(); this.tell("arrive"); };
    host.onPicture = () => { tour.drew(); this.tell("picture"); };
    host.watch(tour.panel);
    this.navigator = new Navigator(tour, this.data, this.dataset.build ?? this.data.build, (next: Place) => {
      this.change({ type: "go", place: next });
      // The words may have opened a panel, or closed one.
      host.resize();
    }, routes);
    // Links are the browser's until there is a stage to show a place on.
    await host.start();
    starting.abort();
    this.navigator.start();
    this.dataset.ready = "";
  }

  /** The site's two stages, each showing a place as the build's table has it. */
  private stages(): Stages {
    const { data, routes } = this;
    const pictured = (place: Place) => this.tour.pictured(place);
    const kept = (place: Place) => keptIn(data, routes, place);
    const pictures = { ...routes, addressFromPlace: (place: Place) => routes.addressFromPlace(pictured(place)) };
    return {
      frames: (container, set) => new FramesStage(container, set, data as unknown as FramesData, pictures, data.states.drawing, kept),
      live: async (container, box, drew, lost, unwanted) => {
        if (!draws()) throw Error("The browser gives no WebGL 2 context");
        const { liveStage } = await import("./live.ts");
        unwanted.throwIfAborted();
        const running = await liveStage(container, {
          parts: data.parts as PartsList,
          viewOf: (place) => shotOf(data, routes, pictured(place))!.desk[0],
          kept,
          state: () => this.state,
          box, drew, lost, unwanted,
        });
        const { stage } = running;
        stage.onturn = () => this.change({ type: "turn", yaw: stage.yaw });
        stage.onpress = (part) => { if (!this.tour.pressed(part)) this.tell("press", part); };
        return running;
      },
    };
  }

  change(event: TourEvent) {
    const next = reduce(this.state, event);
    if (next === this.state) return;
    this.state = next;
    this.tour.focus.through(() => {
      this.host.change();
      this.tour.changed();
      this.tell("change");
    });
  }

  on<What extends keyof Events>(what: What, hear: (told: Events[What]) => void, left?: AbortSignal) {
    this.addEventListener(`rig:${what}`, (event) => hear((event as CustomEvent).detail), { signal: left });
  }

  private tell(what: keyof Events, detail?: string | null) {
    this.dispatchEvent(new CustomEvent(`rig:${what}`, { detail }));
  }

  light(step: number | null) { this.tour.lightStep(step); }
  reveal(control: HTMLElement, shown: boolean) { this.tour.reveal(control, shown); }
  layout() { this.tour.layout(); }
  draw() { this.host.draw(); }
}

customElements.define("the-rig", TheRig);
