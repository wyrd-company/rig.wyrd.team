// The container's plate on the desk, beside its picture: a step that is picked
// plays, the list keeps up with what plays, the wires that meet the open
// container are links, and what is at work in it can be stood still.
// docs/features/the-workspace-opens.yml, "In the site the steps are beside the
// container".

import type { Fitted } from "../../frame-fit.ts";
import { CABIN, INSIDE } from "../../shots.ts";
import { besides, keepInSight, liveOf, speaker } from "../beside.ts";
import type { Layer } from "../layer.ts";
import { stepIn, type Rig } from "../view.ts";
import { PORTS } from "./ports.ts";

/** What has a use of its own for Space or Enter. */
const PRESSED = "a[href], button, summary, input, select, textarea, [contenteditable]";

export function container(rig: Rig, playing: () => boolean) {
  const { data, routes } = rig;
  const live = () => liveOf(rig)?.container ?? null;

  // --- the visitor's hand while it plays -----------------------------------

  // Heard before the sequence hears of it, which any press pauses.
  let paused = false;
  addEventListener("pointerdown", () => { paused = !!live() && playing(); }, true);
  addEventListener("keydown", (event) => {
    if (![" ", "Enter"].includes(event.key) || !playing() || (event.target as Element).closest?.(PRESSED)) return;
    // It pauses, and does not scroll the page as well.
    event.preventDefault();
  }, true);

  // --- what is at work at step 11 ------------------------------------------

  // Also where a part inside it is open, which is seen in the same picture.
  const stand = document.createElement("button");
  stand.type = "button";
  stand.id = "rig-stand";
  stand.className = "picture-button";
  stand.hidden = true;
  stand.onclick = () => {
    live()?.stand(live()!.mode !== "standing");
    rig.draw();
    work();
  };
  rig.foot.append(stand);
  function work() {
    const { container, pose } = liveOf(rig) ?? {}, still = container?.mode === "standing";
    const words = data.controls[still ? "resume_steps" : "stand_still"];
    if (stand.textContent !== words) stand.textContent = words;
    const { place } = rig.state, inside = place.at === "part" && (stepIn(place) ?? INSIDE) === INSIDE;
    const alive = inside && !!container?.alive && pose?.container.step === INSIDE;
    if (stand.hidden === alive) rig.reveal(stand, alive);
  }
  rig.on("change", work);
  rig.on("picture", work);
  rig.on("stage", work);
  work();

  // --- the wires that meet it ----------------------------------------------

  let beside: ReturnType<typeof besides> | null = null;
  /** Whether it is held with its side down, and nothing plays. */
  const open = () => {
    const stage = live();
    return stage ? stage.step === INSIDE && ["held", "standing"].includes(stage.mode)
      : stepIn(rig.state.place) === INSIDE && !playing();
  };
  function names(layer: Layer, area: Fitted) {
    if (rig.stage?.set !== "desk" || !open()) return;
    beside ??= besides(rig, layer);
    beside(Object.entries(PORTS).flatMap(([wire, { at, step, spot }]) => {
      const fix = rig.stage!.where(at);
      if (!fix) return [];
      const el = layer.tag(`name-wire-${wire}`, () => {
        const a = document.createElement("a");
        a.className = "callout wire-name";
        a.toggleAttribute("data-angled", true);
        a.dataset.wire = wire;
        a.href = routes.addressOf({ wire }, `step-${step}`);
        a.textContent = data.wires[wire].name;
        return a;
      });
      return [{ el, fix, spot }];
    }), area);
  }

  // --- the list -------------------------------------------------------------

  function enter(words: HTMLElement, left: AbortSignal) {
    const list = words.querySelector<HTMLElement>(".step-list"), button = words.querySelector<HTMLElement>("[data-play-steps]");
    if (!list || !button) return;
    const say = speaker(words), rows = words.querySelector(".rows")!;
    // The steps come first after the sentence, for Tab too. A phone keeps its order.
    const arrange = () => {
      if (!rig.stage) return;
      if (rig.stage.set === "phone") list.before(rows);
      else if (rows.nextElementSibling === list) list.after(rows);
    };
    arrange();
    // The browser goes to an address's step, and knows nothing of what stays above it.
    const head = () => button.offsetHeight + 8, opened = words.querySelector("[aria-current=step]");
    if (opened && opened.getBoundingClientRect().top < button.getBoundingClientRect().top + head()
      && opened.getBoundingClientRect().bottom > button.getBoundingClientRect().top) keepInSight(opened, head());
    // The navigator hears of the same press after this, and names the step.
    words.addEventListener("click", (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>(".steps a[href]"), step = Number(link?.hash.match(/^#step-(\d+)$/)?.[1]);
      if (!step || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      // On the way to the container it is held as the camera gets there.
      if (!rig.state.reducedMotion && !liveOf(rig)?.flying) live()?.pick(step);
    }, { signal: left });
    let shown: Element | null = null;
    function follow() {
      if (!playing()) return void (shown = null);
      const step = words.querySelector("[aria-current=step]");
      if (!step || step === shown) return;
      shown = step;
      keepInSight(step, head());
      say(step.querySelector("a")!.textContent!);
    }
    rig.on("picture", follow, left);
    rig.on("change", follow, left);
    rig.on("stage", arrange, left);
  }

  return {
    names,
    enter,
    /** The press that paused it chooses nothing. */
    press: () => paused,
    /** What plays over the pictures has stopped, or goes on. */
    changed: () => { if (rig.state.place.at === "part" && rig.state.place.part === CABIN) rig.layout(); },
  };
}
