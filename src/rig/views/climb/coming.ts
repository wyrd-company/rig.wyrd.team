// What a desk's page does with its links until furniture.ts keeps what stands round the
// view. It is a file of its own, as that is, and a phone asks for neither.

import type { Rig } from "../view.ts";

/** `widened` says that the window has just become a desk's. `until` ends all of it. */
export function coming(rig: Rig, widened: boolean, until: AbortController) {
  // Until it is kept, and where it cannot be had, a link is the browser's to follow.
  // Anything else that leads away has its page loaded: see climb.ts. A step of what is
  // shown is the navigator's, which has to know how many there are to close it.
  const at = location.pathname, { signal } = until;
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
    if (link && !(link.pathname === at && link.hash.startsWith("#step-"))) event.stopImmediatePropagation();
  }, { capture: true, signal });
  // A page that has just been widened is not where its visitor has gone.
  const visitor = { gone: !widened };
  for (const what of ["wheel", "pointerdown", "keydown"]) document.addEventListener(what, () => { visitor.gone = true; }, { capture: true, passive: true, signal });
  void import("./furniture.ts").then(({ furnished }) => furnished(rig, visitor, until), () => {});
}
