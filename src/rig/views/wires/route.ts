// A wire's route on the desk: the steps in the panel and their marks follow the
// pulse, a step is chosen from its neighbour, and what is missing on a wire is
// said in the picture. docs/features/a-traced-wire.yml, "In the site a wire's
// route is read beside it". Over the frames stage no pulse travels, and a step is
// lit once it is chosen.

import type { Place } from "../../routes.ts";
import type { Fitted } from "../../frame-fit.ts";
import { stepMark } from "../../shots.ts";
import { besides, keepInSight, liveOf, speaker } from "../beside.ts";
import type { Layer } from "../layer.ts";
import { stepIn, type Rig } from "../view.ts";

/** Where `Not connected` stands: from the loose end to the middle of the words, in
 * picture widths. */
const GAP = [-0.09, 0.05] as const;

const same = (a: Place, b: Place) => JSON.stringify(a) === JSON.stringify(b);
const wireOf = (place: Place) => (place.at === "wire" ? place.wire : null);

/** `first` says that this visitor's page has started as a desk's. */
export function route(rig: Rig, first: boolean) {
  const { controls } = rig.data;
  let { place, yaw, reducedMotion } = rig.state;
  let words: HTMLElement | null = null, say = (_: string) => {}, buttons: HTMLButtonElement[] = [];
  /** The step that is lit in the panel and filled in the picture. */
  let lit = stepIn(place);

  // --- whether the pulse runs ----------------------------------------------

  // It runs for a visitor who has chosen the wire, or has opened its address, and
  // rests where they have come back to it. A choice is put in the history, but for
  // a wire that is asked to run again where the address names no step already.
  const pushes = () => rig.navigator?.counts.pushes ?? 0;
  const opened = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  let before = pushes(), again = false;
  // The first stage of the page has it run. Another in its place does not.
  let staged = !!rig.stage;
  let runs: Place | null = first && opened?.type !== "back_forward" ? place : null;
  document.addEventListener("click", ({ target }) => {
    const link = (target as Element).closest?.<HTMLAnchorElement>("a[href]");
    again = !!link && !link.hash && link.pathname === location.pathname;
    if (again) setTimeout(() => { again = false; });
  }, true);

  function went() {
    const was = place, turned = yaw, moved = !reducedMotion;
    ({ place, yaw, reducedMotion } = rig.state);
    // With reduced motion no pulse has come to a step, and one is lit once chosen.
    if (place === was) return void (moved && reducedMotion && wireOf(place) && show(stepIn(place)));
    const chosen = again || pushes() !== before, within = wireOf(place) !== null && wireOf(place) === wireOf(was);
    before = pushes();
    again = false;
    if (chosen) runs = place;
    // The navigator names the place it starts at, which the Rig had already.
    else runs = runs === was && same(place, was) ? place : null;
    if (!wireOf(place)) return void (lit = null);
    if (!runs) liveOf(rig)?.wire.rest(place);
    scrolled = false;
    scrolledTo = panel()?.scrollTop ?? 0;
    const step = stepIn(place);
    show(step);
    if (!within || !step) return;
    // The camera does not move for a step, and stays where the visitor turned it.
    if (turned) rig.change({ type: "turn", yaw: turned });
    if (chosen) say([".step-number", ".step-title", ".step-link ~ p"].map((of) => item(step)?.querySelector(of)?.textContent).join(" "));
  }

  // --- what is lit ----------------------------------------------------------

  const item = (step: number) => words?.querySelector<HTMLElement>(`#step-${step}`) ?? null;
  function show(step: number | null) {
    lit = step;
    rig.light(step);
    for (const mark of document.querySelectorAll<HTMLElement>(".callouts > .step-marker"))
      mark.classList.toggle("filled", mark.id === `marker-step-${step}`);
    const last = words?.querySelectorAll("ol.steps > li").length ?? 0;
    for (const [i, button] of buttons.entries())
      button.setAttribute("aria-disabled", String(i ? (step ?? 0) >= last : (step ?? 0) <= 1));
  }
  /** Goes on from the step that is lit, as a press on that one's link does. */
  function go(by: number) {
    item((lit ?? 0) + by)?.querySelector<HTMLElement>(".step-link")?.click();
  }

  // The visitor's own scrolling ends the panel's.
  let scrolled = false, scrolledTo = 0;
  const panel = () => words?.closest(".panel");
  function follow() {
    const step = liveOf(rig)?.wire.step;
    if (!step || step === lit || !wireOf(place)) return;
    show(step);
    const li = item(step);
    if (!li || scrolled) return;
    keepInSight(li);
    scrolledTo = panel()!.scrollTop;
  }

  rig.on("change", went);
  rig.on("picture", follow);
  rig.on("stage", () => {
    if (staged) runs = null;
    staged ||= !!rig.stage;
    if (!wireOf(place)) return;
    const live = liveOf(rig);
    if (!live) show(stepIn(place));
    else if (!runs) live.wire.rest(place);
  });
  if (liveOf(rig) && wireOf(place) && !runs) liveOf(rig)!.wire.rest(place);

  // --- what is missing ------------------------------------------------------

  let beside: ReturnType<typeof besides> | null = null;
  function names(layer: Layer, area: Fitted) {
    const wire = wireOf(place), missing = words?.querySelector(".gap strong")?.textContent;
    if (!wire || !missing || rig.stage?.set !== "desk") return;
    const { stage } = rig, steps = rig.data.wires[wire].steps.map((_, i) => stage.where(stepMark(wire, i + 1)));
    const el = layer.tag("name-gap", () => document.createElement("span"));
    el.className = "callout gap-name";
    el.toggleAttribute("data-angled", true);
    if (el.textContent !== missing) el.textContent = missing;
    beside ??= besides(rig, layer);
    // It is the last step that has nothing after it. The marks take 30 pixels.
    beside([{ el, fix: steps.at(-1)!, spot: GAP }], area,
      steps.flatMap((fix) => (fix ? [new DOMRect(fix.x - 19, fix.y - 19, 38, 38)] : [])));
  }

  return {
    lit: (step: number) => step === lit,
    names,
    enter(shown: HTMLElement, left: AbortSignal) {
      words = shown;
      const { place } = rig.state, list = words.querySelector("ol.steps")!;
      const through = document.createElement("div");
      through.className = "step-through";
      buttons = (["previous_step", "next_step"] as const).map((control, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.id = `wire-${wireOf(place)}-${control.replace("_", "-")}`;
        button.textContent = controls[control];
        button.onclick = () => go(i ? 1 : -1);
        return button;
      });
      through.append(...buttons);
      list.before(through);
      say = speaker(words);
      panel()?.addEventListener("scroll", ({ target }) => {
        scrolled ||= Math.abs((target as Element).scrollTop - scrolledTo) > 1;
      }, { signal: left, passive: true });
      show(stepIn(place));
      left.addEventListener("abort", () => { words = null; buttons = []; });
    },
  };
}
