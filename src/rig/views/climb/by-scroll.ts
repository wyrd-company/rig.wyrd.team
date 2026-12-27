// The climb by scroll on the desk: docs/features/the-climb.yml. The page's place, which
// is scroll.ts's, goes from here to everything that says where the visitor is.
//
// - The live stage has the place itself, with its fraction, and its camera goes after it.
//   That is climb.js's, in src/scene/live/. Nothing else hears of a place between two.
// - The state has the nearest stop, and with it the picture's paint and names, the
//   altimeter and the names at the bottom left. The frames stage is told of it once it
//   has been the nearest for a moment, so that a quick scroll asks for one picture.
// - The address, the title and the words are the navigator's, and follow once the page
//   is still.
//
// A place that the visitor chooses goes the other way: it is in the state first, and the
// page is put where that stop has it.

import { LANDINGS, LEVELS } from "../../routes.ts";
import type { Place } from "../../routes.ts";
import type { LiveStage } from "../../../scene/live/contracts.ts";
import type { Outcome } from "../../navigator.ts";
import type { Rig } from "../view.ts";
import { climbScroll } from "./scroll.ts";
import { NOT_DESK } from "./stop-plate.ts";
import { STILL, nearest, pauses } from "./values.ts";
import style from "./climb.css?inline";

export const STOPS: readonly string[] = ["ground", ...LEVELS, ...LANDINGS];

/** How far the page may still move, in windows of scrolling, before what was chosen is
 * given up. Less is taken for what was left of an earlier push. */
const GIVES_UP = 0.05 - 1e-9;

type Hears = {
  /** Another stop is the nearest one now. */
  comes(stop: string): void;
};

export function climbByScroll(rig: Rig, { comes }: Hears) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets.push(sheet);
  // What a screen reader is told of, politely.
  const told = document.createElement("p");
  told.className = "stop-said";
  told.setAttribute("role", "status");
  document.body.append(told);
  const { data, navigator } = rig;
  const live = () => (rig.stage?.kind === "live" ? (rig.stage as unknown as LiveStage) : null);
  const addressOf = (stop: number) => data.places[STOPS[stop]].address;

  /** The nearest stop, and the last that was told of. */
  let near = 0, said = 0;
  /** The places that the page came to, and nobody chose. */
  const passed = new WeakSet<Place>();
  /** What the visitor has chosen and has not come yet: where the page stood, or null
   * for Back and Forward, whose address is there already. */
  let choice: { from: number | null } | null = null;
  let later = 0;

  const scroll = climbScroll(STOPS.length - 1, {
    moved(visitor) {
      const { at } = scroll;
      if (visitor && choice && choice.from !== null && Math.abs(at - choice.from) >= GIVES_UP) {
        choice = null;
        navigator.giveUp();
      }
      if (live()?.climb.to(at)) rig.draw();
      if (rig.state.yaw && !pauses(at)) rig.change({ type: "turn", yaw: 0 });
      if (nearest(at) === near) return;
      near = nearest(at);
      name();
      clearTimeout(later);
      // The names and the camera say it already.
      if (live()) pass();
      else later = window.setTimeout(pass, STILL * 1000);
    },
    rests() {
      pass();
      if (said !== near) {
        said = near;
        // Who has the focus in the names is told by that.
        if (!document.activeElement?.closest(".names")) told.textContent = data.places[STOPS[near]].name;
      }
      void follow();
    },
    waits: () => !!choice,
    reduced: () => rig.state.reducedMotion,
  });

  function place(): Place {
    const place: Place = { at: "climb", station: near };
    passed.add(place);
    live()?.climb.passes(place);
    return place;
  }
  /** Puts the nearest stop in the state. */
  function pass() {
    clearTimeout(later);
    const now = rig.state.place;
    if (now.at === "climb" && now.station !== near) rig.change({ type: "go", place: place() });
  }

  // --- the words -------------------------------------------------------------

  const has = (stop: number) => rig.words?.dataset.address === addressOf(stop);
  let asked: { stop: number; words: Promise<Outcome> } | null = null;
  /** The address, the title and the words become the nearest stop's, all together. */
  function follow(): Promise<Outcome> {
    if (has(near)) return Promise.resolve("shown");
    if (asked?.stop === near) return asked.words;
    const control = document.activeElement?.closest(".open-plate, .stop-plate") ?? null;
    const words = navigator.go(addressOf(near), null, place()).then((outcome) => {
      if (asked === mine) asked = null;
      // The focus stays on what it was on. The names' own is focus.ts's.
      if (outcome === "shown" && control && !control.isConnected) rig.words!.querySelector<HTMLElement>(".open-plate")!.focus({ preventScroll: true });
      return outcome;
    });
    const mine = (asked = { stop: near, words });
    return words;
  }

  /** Says the nearest stop at the bottom left, from the Rig's own data, until its words
   * are there. The control under them is still that of the words that are. */
  function name() {
    const names = rig.words?.querySelector(".names"), { name, stack, sentence } = data.places[STOPS[near]];
    if (names) {
      const heading = names.querySelector("h1")!, line = document.createElement("span"), dot = document.createElement("span");
      // The site's own title stands at the ground.
      heading.replaceChildren(near ? name : document.querySelector(".bar-title")!.textContent!);
      line.className = "stack-name";
      dot.className = "stack-dot";
      dot.textContent = " · ";
      if (stack) {
        line.append(dot, stack);
        heading.append(line);
      }
      names.querySelector(".sentence-short")!.textContent = sentence;
    }
    comes(STOPS[near]);
  }

  // --- what the visitor chooses ----------------------------------------------

  const { go } = navigator;
  navigator.go = async (address, pop = null, by = null) => {
    if (by) return go.call(navigator, address, pop, by);
    const mine = (choice = { from: pop ? null : scroll.at });
    try {
      return await go.call(navigator, address, pop);
    } finally {
      if (choice === mine) choice = null;
      if (!choice) scroll.again();
    }
  };
  // No place between two stops is ever kept, and a stop's place is where its page is.
  navigator.page = {
    get y() { return scroll.on ? 0 : scrollY; },
    set y(y) { if (!scroll.on) scrollTo(0, y); },
    leaves() {
      const { on, bound } = scroll;
      if (on && addressOf(bound) !== location.pathname) navigator.name({ at: "climb", station: bound });
    },
  };

  let { reducedMotion } = rig.state, before: Place | null = null;
  /** The state has changed, or what draws it. The page goes with it. */
  function settle() {
    const { state } = rig, climbs = state.place.at === "climb" && !NOT_DESK.matches;
    if (climbs !== scroll.on || state.place !== before) {
      before = state.place;
      scroll.turn(climbs);
      if (state.place.at === "climb" && !passed.has(state.place)) {
        clearTimeout(later);
        near = said = state.place.station;
        // It is told by the focus, and can be told again when the page comes back to it.
        told.textContent = "";
        scroll.stand(near);
        scroll.again();
        if (!has(near)) name();
      }
    }
    // What was a journey is at its end.
    if (state.reducedMotion && !reducedMotion && scroll.on) scroll.rest();
    ({ reducedMotion } = state);
  }
  rig.on("change", settle);
  rig.on("stage", () => {
    settle();
    if (scroll.on && live()?.climb.to(scroll.at)) rig.draw();
  });
  NOT_DESK.addEventListener("change", settle);
  settle();

  /** The visitor has chosen the stop that is shown: the page and the view go to where it
   * has them. */
  function returns(place: Place) {
    choice = null;
    navigator.giveUp();
    rig.change({ type: "go", place });
  }

  return {
    /** The nearest stop. */
    get stop() { return STOPS[near]; },
    /** Whether the words that are there are the nearest stop's. */
    get told() { return has(near); },
    /** Has them and does something, or loads the page that they are in. It does neither
     * where the visitor has gone on. */
    async words(then: () => void) {
      const stop = near, outcome = await follow();
      if (outcome === "shown") then();
      else if (outcome === "offline") location.assign(addressOf(stop));
    },
    returns,
    /** The visitor opens the words of the stop that is named. Between two stops the page
     * would be carried away from them, so that stop has it. */
    opens() { if (scroll.on && !pauses(scroll.at)) returns({ at: "climb", station: near }); },
  };
}
