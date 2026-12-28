// Asks a live stage for pictures for as long as they move, and counts the time
// between them. `state` gives where the visitor is, and `shown` is called after
// each picture. Nothing runs while the picture is at rest. The stage's
// `onsettle` is called when the visitor has arrived, which can be long before.
export function frameLoop(stage, state, shown = () => {}) {
  let scheduled = false, stopped = false, frame, last = 0, arrived = false;
  // Only a tick requesting its successor starts a draw-to-draw interval.
  // Input resets last for the scene, but cannot shorten that interval.
  let lastDraw = null;
  function draw(seconds, sinceDrawn) {
    const picture = stage.show(state(), seconds, sinceDrawn);
    const came = picture.arrived && !arrived;
    ({ arrived } = picture);
    shown();
    if (came && !stopped) stage.onsettle?.();
    return picture.settled;
  }
  function ask() { if (!stopped) frame = requestAnimationFrame(tick); }
  function tick(now) {
    const settled = draw(Math.max(0, now - last) / 1000, lastDraw === null ? null : (now - lastDraw) / 1000);
    last = now;
    lastDraw = settled ? null : now;
    if (!settled) return ask();
    scheduled = false;
  }
  /** Draws from the next frame on, until the picture is at rest. */
  function wake() {
    if (scheduled) return;
    scheduled = true;
    last = performance.now();
    ask();
  }
  return {
    wake,
    /** Whether the visitor is where they were going, as `the-stage` says. */
    get arrived() { return arrived; },
    /** Call when the state has changed. */
    change() {
      if (stopped) return;
      const moved = stage.take(state());
      if (moved) {
        last = performance.now();
        arrived = false;
      }
      // Under reduced motion the camera cuts, and the browser fades between
      // the two pictures as DESIGN.md says, where the stage does not.
      if (!moved || !state().reducedMotion || stage.fades || !document.startViewTransition) return wake();
      const transition = document.startViewTransition(() => { if (!stopped) draw(0, null); });
      // A newer cut can supersede a fade before its first frame, and a busy
      // browser can give up on one. Either way only the fade is lost: the
      // picture is still drawn.
      transition.ready.catch(error => {
        if (error.name !== "AbortError" && error.name !== "TimeoutError") throw error;
      });
    },
    /** Draws the opening picture, and starts the clock when it is on screen.
     * What the visitor does in the meantime is kept. */
    async open() {
      scheduled = true;
      const ready = stage.prepare(state());
      shown();
      await ready;
      scheduled = false;
      wake();
    },
    /** Before the stage is disposed. Nothing asked for earlier is drawn. */
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
    },
  };
}
