// A wire's route on the desk: the steps in the panel and their marks follow the
// pulse, a step is chosen from its neighbour, and what is missing on a wire is
// said in the picture. docs/features/a-traced-wire.yml, "In the site a wire's
// route is read beside it". Over the frames stage no pulse travels, and a step is
// lit once it is chosen.

import type { Place } from "../../routes.ts";
import type { Fitted } from "../../frame-fit.ts";
import { besides, keepInSight, liveOf, speaker, stepOf } from "../beside.ts";
import type { Layer } from "../layer.ts";
import type { Rig, View } from "../view.ts";
import type { Pin } from "../markers.ts";
import { oneByOne } from "./one-by-one.ts";

/** Where `Not connected` stands: from the loose end to the middle of the words, in
 * picture widths. */
const GAP = [-0.09, 0.05] as const;

const same = (a: Place, b: Place) => JSON.stringify(a) === JSON.stringify(b);
const wireOf = (place: Place) => (place.at === "wire" ? place.wire : null);

/** `own` is how the view draws its marks by itself. */
export function route(rig: Rig, own: Pin) {
  const { controls } = rig.data;
  let { place, yaw, reducedMotion } = rig.state;
  let words: HTMLElement | null = null, say = (_: string) => {}, buttons: HTMLButtonElement[] = [];
  /** The step that is lit in the panel and filled in the picture. */
  let lit = stepOf(place);

  // --- whether the pulse runs ----------------------------------------------

  // It runs for a visitor who has chosen the wire, or has opened its address, and
  // rests where they have come back to it. A choice is put in the history, but for
  // a wire that is asked to run again where the address names no step already.
  const pushes = () => rig.navigator?.counts.pushes ?? 0;
  const opened = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  let before = pushes(), again = false;
  // The first stage of the page has it run. Another in its place does not.
  // Nor does the first that a window has as it becomes a desk's.
  let staged = false;
  let runs: Place | null = !reducedMotion && !("stages" in (rig as unknown as HTMLElement).dataset) && opened?.type !== "back_forward" ? place : null;
  // The wire that is shown, by its own address, runs again. That is a step within it,
  // and adds nothing to the history where the address names no step.
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]"), wire = wireOf(place);
    if (!link || !wire || link.hash || link.pathname !== location.pathname || link.target || link.dataset.rigIgnore !== undefined) return;
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    again = true;
    const { navigator } = rig;
    if (location.hash) return navigator.step(new URL(link.href));
    // It is a choice all the same, and a page still on its way for an earlier one is
    // dropped when it lands.
    navigator.seq += 1;
    navigator.controller?.abort();
    rig.change({ type: "go", place: { at: "wire", wire, step: null } });
  }, true);

  function went() {
    const was = place, turned = yaw, moved = !reducedMotion;
    ({ place, yaw, reducedMotion } = rig.state);
    // With reduced motion no pulse has come to a step, and one is lit once chosen. It
    // ends a run, and motion that is allowed again finds the pulse at rest.
    if (reducedMotion) runs = null;
    if (place === was) return void (moved && reducedMotion && wireOf(place) && only(stepOf(place)));
    const chosen = again || pushes() !== before, within = wireOf(place) !== null && wireOf(place) === wireOf(was);
    before = pushes();
    again = false;
    // The navigator names the place it starts at, which the Rig had already.
    if (chosen && !reducedMotion) runs = place;
    else runs = runs === was && same(place, was) ? place : null;
    if (!wireOf(place)) return void only(null);
    if (!runs) liveOf(rig)?.wire.rest(place);
    scrolled = false;
    scrolledTo = panel()?.scrollTop ?? 0;
    const step = stepOf(place);
    only(step);
    if (!within || !step) return;
    // The camera does not move for a step, and stays where the visitor turned it.
    if (turned) rig.change({ type: "turn", yaw: turned });
    if (chosen) say([".step-number", ".step-title", ".step-link ~ p"].map((of) => item(step)?.querySelector(of)?.textContent).join(" "));
  }

  // --- what is lit ----------------------------------------------------------

  const item = (step: number) => words?.querySelector<HTMLElement>(`#step-${step}`) ?? null;
  /** Lights this step and no other, whatever the pulse had still to come to. */
  function only(step: number | null) {
    passed.at(step);
    if (wireOf(place)) show(step);
    else lit = null;
  }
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
  /** What stays at the panel's head, and the room under it. */
  const head = () => words!.querySelector<HTMLElement>(".step-through")!.offsetHeight + 8;
  function inSight(step: number) {
    const li = item(step);
    if (!li || scrolled) return;
    keepInSight(li, head());
    scrolledTo = panel()!.scrollTop;
  }
  function come(step: number) {
    show(step);
    inSight(step);
  }
  const passed = oneByOne(come);
  function follow() {
    const step = liveOf(rig)?.wire.step;
    if (!step || step === lit || !wireOf(place)) return;
    if (runs) return passed.reach(step);
    passed.at(step);
    come(step);
  }

  rig.on("change", went);
  rig.on("picture", follow);
  rig.on("stage", () => {
    if (staged) runs = null;
    staged ||= !!rig.stage;
    if (!wireOf(place)) return;
    const live = liveOf(rig);
    if (!live) only(stepOf(place));
    else if (!runs) live.wire.rest(place);
  });
  if (liveOf(rig) && wireOf(place) && !runs) liveOf(rig)!.wire.rest(place);

  // --- what is missing ------------------------------------------------------

  let beside: ReturnType<typeof besides> | null = null;
  function names(layer: Layer, area: Fitted) {
    const wire = wireOf(place), missing = words?.querySelector(".gap strong")?.textContent;
    if (!wire || !missing || rig.stage?.set !== "desk") return;
    const { stage } = rig, steps = rig.data.wires[wire].steps.map((_, i) => stage.where(`${wire}/${i + 1}`));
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
    pin: {
      numbered: true,
      draw(mark, label, filled, layer) {
        const a = own.draw(mark, label, filled, layer);
        a.classList.toggle("filled", mark.endsWith(`/${lit}`));
        // Tab goes through the same links in the panel alone.
        a.tabIndex = rig.stage?.set === "desk" ? -1 : 0;
        return a;
      },
    },
    names,
    enter(shown, left) {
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
      only(stepOf(place));
      // The browser goes to an address's step, and knows nothing of what stays above it.
      scrolled = false;
      inSight(stepOf(place) ?? 0);
      left.addEventListener("abort", () => { if (words === shown) words = null; });
    },
  } satisfies Partial<View>;
}
