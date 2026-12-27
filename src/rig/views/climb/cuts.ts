// With reduced motion one stop's picture fades to the next, over the time DESIGN.md gives
// `control`: docs/features/the-climb.yml, "With reduced motion the stops change without a
// journey". The live stage fades its own. This is for the desk's pictures, whose stage
// takes the old one away at once and is a phone's as well, which is to stay as it is. So
// what it takes away is seen here, before the browser draws again, and a copy of that is
// faded out over what has come.

import type { FramesStage } from "../../frames-stage.ts";
import type { Rig } from "../view.ts";

const CUT: KeyframeAnimationOptions = { duration: 120, easing: "cubic-bezier(0.2, 0, 0, 1)" };
const isPicture = (node: Node | null): node is HTMLImageElement => node instanceof HTMLImageElement && node.matches(".frame-picture");

export function cuts(rig: Rig) {
  /** Whether the veil is what the visitor sees, and not the page's own picture over it. */
  let veiled = false;
  const seen = new MutationObserver((records) => {
    if (rig.stage?.kind !== "frames") return;
    const { root } = rig.stage as unknown as FramesStage, veil = root.querySelector<HTMLElement>(".veil")!;
    const gone = records.flatMap(({ removedNodes }) => [...removedNodes]).find(isPicture);
    // As the veil was before all of this. It had come over the last picture then.
    const was = records.find(({ target }) => target === veil), lifted = !!was && was.oldValue === null;
    const last = lifted ? (gone && veiled ? veil : null) : gone ?? (was && !veil.hidden ? root.querySelector<HTMLElement>("img.frame-picture") : null);
    veiled = !veil.hidden && document.querySelector<HTMLElement>("img[data-frame-img]")?.style.visibility !== "visible";
    if (!last || !rig.state.reducedMotion || rig.state.place.at !== "climb") return;
    const over = last.cloneNode(true) as HTMLElement;
    over.hidden = false;
    over.classList.remove("frame-picture");
    over.classList.add("cut");
    // Under what is fading already: the visitor sees that over this one. On top of it, a
    // veil would come back whole for a moment as its picture came soon after it.
    root.insertBefore(over, root.querySelector(":scope > .cut"));
    over.animate([{ opacity: 1 }, { opacity: 0 }], CUT).onfinish = () => over.remove();
  });
  function watch() {
    seen.disconnect();
    const { stage } = rig;
    if (stage?.kind === "frames" && stage.set === "desk")
      seen.observe((stage as unknown as FramesStage).root, { childList: true, subtree: true, attributeFilter: ["hidden"], attributeOldValue: true });
  }
  rig.on("stage", watch);
  watch();
}
