// The climb by scroll on the desk: docs/features/the-climb.yml. The page's place, which
// is scroll.ts's, goes from here to everything that says where the visitor is.
//
// - The live stage has the place itself, with its fraction, and its camera goes after it.
//   That is climb.js's, in src/scene/live/. Nothing else hears of a place between two.
// - The state has the nearest stop, and with it the picture's paint and names. The
//   altimeter and the names at the bottom left say it at once. Where one picture takes
//   the place of another, as over the frames stage and with reduced motion, the state is
//   told once it has been the nearest for a moment, so that a quick scroll asks for one
//   picture. The picture alone can come later than that, so that nothing flashes. There
//   the names of the parts are on it only while the page is at rest.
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
import { cuts } from "./cuts.ts";
import { NOT_DESK } from "./stop-plate.ts";
import type { Stage } from "../../stage.ts";
import type { TheRig } from "../../the-rig.ts";
import type { FramesStage } from "../../frames-stage.ts";
import { STILL, nearest, pauses } from "./values.ts";
import style from "./climb.css?inline";

export const STOPS: readonly string[] = ["ground", ...LEVELS, ...LANDINGS];

/** How far the page may still move, in windows of scrolling, before what was chosen is
 * given up. Less is taken for what was left of an earlier push. */
const GIVES_UP = 0.05 - 1e-9;
/** In how many milliseconds nothing may flash three times: the second of DESIGN.md, and a
 * few frames, since what is put in the page is seen some time after. A picture that takes
 * another's place can be a flash: a dark one, the veil's paper and a dark one again. So
 * there are two at most in that time, and one while the visitor scrolls: the other is for
 * where they stop, whose picture is not to wait. It is counted from when each was there,
 * and not from when it was asked for, which can be long before. */
const SECOND = 1050;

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
      if (visitor) drop();
      // They have stopped between two stops, and the page is carried on.
      const stopped = scrolls && !visitor;
      scrolls = visitor;
      if (stopped) pass();
      if (scrolls) clearTimeout(bare);
      if (visitor && choice && choice.from !== null && Math.abs(at - choice.from) >= GIVES_UP) {
        choice = null;
        navigator.giveUp();
      }
      if (!swaps() && live()!.climb.to(at)) rig.draw();
      if (rig.state.yaw && !pauses(at)) rig.change({ type: "turn", yaw: 0 });
      if (!pauses(at) || nearest(at) !== near) still(false);
      if (nearest(at) === near) return;
      near = nearest(at);
      name();
      clearTimeout(later);
      // The names say it already, and so does the camera where it goes with the page.
      if (swaps()) later = window.setTimeout(pass, STILL * 1000);
      else pass();
    },
    rests() {
      scrolls = false;
      pass();
      still(true);
      if (said !== near) {
        said = near;
        // Who has the focus in the names is told by that.
        if (!document.activeElement?.closest(".names")) told.textContent = data.places[STOPS[near]].name;
      }
      void follow();
    },
    stays() {
      scrolls = false;
      pass();
      still(true);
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
  /** Whether one picture takes another's place here, with no camera to go between them. */
  const swaps = () => !live() || rig.state.reducedMotion;
  /** The stop whose picture was asked for last, or -1 where it is of no stop's, and when
   * that was. Whatever was still on its way then never comes. */
  let pictured = -1, asks = -Infinity;
  let scrolls = false;
  /** While the page goes on, and for a second after it has asked for a picture, the last one
   * stays until that is there. Then there is paper, which says so. */
  const paper = cuts(rig, () => passed.has(rig.state.place));
  let bare = 0;
  /** When the live stage's last two views were drawn, and the last of them. */
  let drawn = [-Infinity, -Infinity], view: string | undefined;
  rig.on("picture", () => {
    const stage = live();
    if (!stage || stage.view === view) return;
    view = stage.view;
    drawn = [drawn[1], performance.now()];
  });
  /** When the last picture took another's place, or with 2 the one before it. */
  const came = (last: 1 | 2) => (live() ? drawn.at(-last)! : (rig.stage as unknown as FramesStage | null)?.log.at(-last)?.at ?? -Infinity);
  /** Whether the state is at a stop whose picture has still to wait. Nobody waits for one
   * that they have chosen. */
  const held = () => {
    const { place } = rig.state;
    return swaps() && place.at === "climb" && passed.has(place) && place.station !== pictured;
  };
  /** Puts the nearest stop in the state, and in the picture, which waits where it would be
   * one too many. The page has the stop's words and its address in the meantime. */
  function pass() {
    clearTimeout(later);
    const now = rig.state.place;
    if (now.at !== "climb") return;
    // While the visitor scrolls one that is on its way has that long to come, and then its
    // second. Where they stop it is given up for the right one. This looks again after the
    // wait, as another can have come in the meantime.
    const since = scrolls ? Math.max(came(1), asks) : came(2), wait = swaps() ? since + SECOND - performance.now() : 0;
    const waits = near !== pictured && wait > 0, comes = near !== pictured && !waits;
    if (waits) later = window.setTimeout(pass, wait);
    if (comes) {
      pictured = near;
      asks = performance.now();
      live()?.climb.to(swaps() ? near : scroll.at);
    }
    if (now.station !== near) rig.change({ type: "go", place: place() });
    else if (comes) live() ? rig.draw() : rig.stage?.show(rig.state, 0);
    clearTimeout(bare);
    if (!scrolls) bare = window.setTimeout(paper, asks + SECOND - performance.now());
  }
  /** The desk's pictures stay as they are while one is held, and the names of the parts are
   * away, as while a picture is on its way. The live stage does the same by itself. */
  function holds(stage: Stage) {
    const show = stage.show.bind(stage);
    stage.show = (state, seconds) => (held() ? { arrived: false, settled: false } : show(state, seconds));
  }

  /** Whether the page is at rest, at the stop or wherever it is kept. It is until it is
   * scrolled out of the stop's pause. */
  let rested = true;
  /** The names of the parts come as it rests and leave as it goes on, where one picture
   * takes another's place: coming with each that goes by they would flash, and name what the
   * heading does not. Where a camera goes between two they leave with it. */
  function still(now: boolean) {
    if (rested === now) return;
    rested = now;
    if (swaps()) rig.layout();
  }
  const { views } = (rig as unknown as TheRig).tour;
  for (const view of [views.ground, views.climb]) {
    const { stop } = view;
    view.stop = (place) => (scroll.on && !rested && swaps() ? null : stop!(place));
  }

  // --- the words -------------------------------------------------------------

  const has = (stop: number) => rig.words?.dataset.address === addressOf(stop);
  /** The words that are on their way for the stop that the page rests at. */
  let asked: { stop: number; words: Promise<Outcome> } | null = null;
  /** The page goes on, and what was asked for where it rested is not to come any more. */
  function drop() {
    if (!asked) return;
    asked = null;
    navigator.giveUp();
  }
  /** The address, the title and the words become the nearest stop's, all together. */
  function follow(): Promise<Outcome> {
    if (has(near)) return Promise.resolve("shown");
    if (asked?.stop === near) return asked.words;
    const stop = near, url = new URL(addressOf(stop), location.href);
    const words = navigator.ask(url, true).then((page): Outcome => {
      // The page can have gone on by itself, as well as by the visitor's hand.
      if (asked !== mine || near !== stop) return "overtaken";
      asked = null;
      if (typeof page === "string") return page === "overtaken" ? page : "offline";
      // Whatever has the focus now keeps it. The control goes with the old words, and is
      // the same one in the new. The names' own is focus.ts's.
      const control = !!document.activeElement?.closest(".open-plate, .stop-plate"), to = place();
      navigator.name(to);
      navigator.put(to, page, url);
      if (control) rig.words!.querySelector<HTMLElement>(".open-plate")!.focus({ preventScroll: true });
      return "shown";
    });
    const mine = (asked = { stop, words });
    return words;
  }

  /** The words whose names say another stop than their own. */
  let borrowed: HTMLElement | null = null;
  /** Says the nearest stop at the bottom left, from the Rig's own data, until its words
   * are there. The control under them is still that of the words that are. */
  function name() {
    borrowed = has(near) ? null : rig.words;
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
  navigator.go = async (address, pop = null) => {
    asked = null;
    // From where the page is as they choose, and not from where it was a frame ago.
    scroll.look();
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
    if (scroll.on && NOT_DESK.matches && state.place.at === "climb") return narrows();
    if (climbs !== scroll.on || state.place !== before) {
      const is = state.place, stop = is.at === "climb" ? is.station : -1;
      // The picture of what is chosen is asked for at once.
      if (!passed.has(is)) {
        clearTimeout(later);
        paper();
        if (before && pictured !== stop) asks = performance.now();
        pictured = stop;
      }
      before = is;
      // A page that is made as long as the climb is at its top, whoever came to the stop.
      const stands = !scroll.on || !passed.has(state.place);
      scroll.turn(climbs);
      if (state.place.at === "climb" && stands) {
        clearTimeout(later);
        near = said = state.place.station;
        // It is told by the focus, and can be told again when the page comes back to it.
        told.textContent = "";
        scroll.stand(near);
        scroll.again();
        still(true);
        if (!has(near) || borrowed === rig.words) name();
      }
    }
    // What was a journey is at its end, and nothing is held where there is one again.
    const turned = state.reducedMotion !== reducedMotion && scroll.on;
    ({ reducedMotion } = state);
    if (turned) reducedMotion ? scroll.rest() : pass();
  }
  /** The window is a phone's now, whose page has no climb. What was still to follow the
   * page never will, so all of it goes back to the stop whose words are there. */
  function narrows() {
    drop();
    clearTimeout(later);
    scroll.turn(false);
    const station = STOPS.findIndex((_, stop) => has(stop)), { place } = rig.state;
    if (station < 0 || (place.at === "climb" && place.station === station && near === station && borrowed !== rig.words)) return;
    rig.change({ type: "go", place: { at: "climb", station } });
  }
  rig.on("change", settle);
  /** A stage that has just come has the picture of the place that the state has. */
  function staged() {
    const { stage } = rig, { place } = rig.state;
    pictured = place.at === "climb" ? place.station : -1;
    if (stage?.kind === "frames" && stage.set === "desk") holds(stage);
  }
  rig.on("stage", () => {
    staged();
    settle();
    const { place } = rig.state;
    if (scroll.on && place.at === "climb" && live()?.climb.to(swaps() ? place.station : scroll.at)) rig.draw();
  });
  NOT_DESK.addEventListener("change", settle);
  staged();
  settle();

  /** The visitor has chosen the stop that is shown: the page and the view go to where it
   * has them. */
  function returns() {
    choice = asked = null;
    navigator.giveUp();
    rig.change({ type: "go", place: { at: "climb", station: near } });
  }

  /** The visitor opens the words of the stop that is named. Between two stops the page
   * would be carried away from them, so that stop has it. */
  function opens() { if (scroll.on && !pauses(scroll.at)) returns(); }

  return {
    /** The nearest stop. */
    get stop() { return STOPS[near]; },
    /** Whether the words that are there are the nearest stop's. */
    get told() { return has(near); },
    /** Has them and does something, or loads the page that they are in. It does neither
     * where the visitor has gone on. */
    async words(then: () => void) {
      // The stop that is named is theirs from here on, however long its words take.
      opens();
      const stop = near, outcome = await follow();
      if (outcome === "shown") then();
      else if (outcome === "offline") location.assign(addressOf(stop));
    },
    returns, opens,
  };
}
