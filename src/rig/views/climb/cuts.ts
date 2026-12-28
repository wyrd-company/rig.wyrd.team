// How one stop's picture gives way to the next over the desk's pictures. Their stage takes
// the old one away at once, for a sheet of paper until the new one is there, and it is a
// phone's as well, which is to stay as it is. So what it does is seen here, before the
// browser draws again.
//
// - A stop that the page is scrolled to has the last picture until its own is there.
//   Otherwise a picture that came late would be under paper again a moment after it came.
// - With reduced motion one picture fades to the next, over the time DESIGN.md gives
//   `control`: docs/features/the-climb.yml, "With reduced motion the stops change without a
//   journey". The live stage fades its own. A copy of what was seen is faded out over what
//   has come.

import type { FramesStage } from "../../frames-stage.ts";
import type { Rig } from "../view.ts";

const CUT: KeyframeAnimationOptions = { duration: 120, easing: "cubic-bezier(0.2, 0, 0, 1)" };
const isPicture = (node: Node | null): node is HTMLImageElement => node instanceof HTMLImageElement && node.matches(".frame-picture");

/** `keeps` says whether the last picture is to stay until the next is there. */
export function cuts(rig: Rig, keeps: () => boolean) {
  const root = () => (rig.stage as unknown as FramesStage).root, veil = () => root().querySelector<HTMLElement>(".veil")!;
  /** Whether the page's own picture is seen, which can be of the stop that is to come. */
  const own = () => document.querySelector<HTMLElement>("img[data-frame-img]")?.style.visibility === "visible";
  /** Whether the paper is there, and whether it is what the visitor sees. A picture can be
   * over it. */
  let there = false, bare = false;
  const seen = new MutationObserver((records) => {
    if (rig.stage?.kind !== "frames") return;
    const was = { there, bare }, gone = records.flatMap(({ removedNodes }) => [...removedNodes]).find(isPicture);
    there = !veil().hidden;
    // The picture that the paper has just come over.
    const under = there && !was.there ? root().querySelector<HTMLElement>("img.frame-picture") : null;
    under?.classList.toggle("kept", keeps() && !own());
    bare = there && !own() && !root().querySelector(".kept");
    // What was seen until now, and is not any more.
    const last = under ? (under.matches(".kept") ? null : under)
      : gone && (!was.there || gone.matches(".kept")) ? gone
      : was.bare && !there ? veil() : null;
    gone?.classList.remove("kept");
    if (last) fades(last);
  });
  function fades(last: HTMLElement) {
    if (!rig.state.reducedMotion || rig.state.place.at !== "climb") return;
    const over = last.cloneNode(true) as HTMLElement;
    over.hidden = false;
    over.classList.remove("frame-picture", "kept");
    over.classList.add("cut");
    // Under what is fading already: the visitor sees that over this one. On top of it, a
    // veil would come back whole for a moment as its picture came soon after it.
    root().insertBefore(over, root().querySelector(":scope > .cut"));
    over.animate([{ opacity: 1 }, { opacity: 0 }], CUT).onfinish = () => over.remove();
  }
  function watch() {
    seen.disconnect();
    const { stage } = rig;
    if (stage?.kind !== "frames" || stage.set !== "desk") return;
    there = !veil().hidden;
    bare = there && !own();
    seen.observe(root(), { childList: true, subtree: true, attributeFilter: ["hidden"] });
  }
  rig.on("stage", watch);
  watch();
  /** Has the paper after all, and what it says, where the picture takes long. */
  return function paper() {
    const kept = rig.stage?.kind === "frames" ? root().querySelector<HTMLElement>(".kept") : null;
    if (!kept) return;
    kept.classList.remove("kept");
    bare = true;
    fades(kept);
  };
}
