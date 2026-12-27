// The steps of a wire as its pulse comes to them, lit one after another. The pulse
// goes at the cable's own pace and is drawn some sixty times a second at best, so it
// can pass a step and come to the next in one picture. None is left out for that:
// docs/features/a-traced-wire.yml, "the-pulse-runs-once".

/** How long a step is lit before the next, in milliseconds, where the pulse is there
 * sooner. It is no more than an eye needs. */
export const HOLD = 100;

/** `show` lights one step alone. */
export function oneByOne(show: (step: number) => void) {
  // The step that is lit and the one the pulse has come to, with 0 for none.
  let lit = 0, reached = 0, since = -Infinity, timer: ReturnType<typeof setTimeout> | undefined;
  function next() {
    const early = since + HOLD - performance.now();
    timer = undefined;
    if (early <= 0) {
      since = performance.now();
      show(++lit);
    }
    if (lit < reached) timer = setTimeout(next, early > 0 ? early : HOLD);
  }
  return {
    /** The pulse has come to this step. */
    reach(step: number) {
      reached = Math.max(reached, step);
      if (!timer && lit < reached) next();
    },
    /** This step is lit, or none, and what was still to come is not. */
    at(step: number | null) {
      clearTimeout(timer);
      timer = undefined;
      lit = reached = step ?? 0;
      since = -Infinity;
    },
  };
}
