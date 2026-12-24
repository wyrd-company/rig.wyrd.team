// Asks a live stage for pictures for as long as they move, and counts the time
// between them. `state` gives where the visitor is, and `shown` is called after
// each picture. Nothing runs while the picture is at rest.
export function frameLoop(stage, state, shown = () => {}) {
  let scheduled = false, stopped = false, last = 0;
  // Only a tick requesting its successor starts a draw-to-draw interval.
  // Input resets last for the scene, but cannot shorten that interval.
  let lastDraw = null;
  function draw(seconds, sinceDrawn) {
    const { settled } = stage.show(state(), seconds, sinceDrawn);
    shown();
    return settled;
  }
  function tick(now) {
    if (stopped) return;
    const settled = draw(Math.max(0, now - last) / 1000, lastDraw === null ? null : (now - lastDraw) / 1000);
    last = now;
    lastDraw = settled ? null : now;
    if (!settled) return requestAnimationFrame(tick);
    scheduled = false;
    stage.onsettle?.();
  }
  /** Draws from the next frame on, until the picture is at rest. */
  function wake() {
    if (scheduled) return;
    scheduled = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  return {
    wake,
    /** Call when the state has changed. */
    change() {
      const moved = stage.take(state());
      if (moved) last = performance.now();
      // Under reduced motion the camera cuts, and the browser fades between
      // the two pictures as DESIGN.md says.
      if (!moved || !state().reducedMotion || !document.startViewTransition) return wake();
      const transition = document.startViewTransition(() => { if (draw(0, null)) stage.onsettle?.(); });
      // A newer cut can supersede a fade before its first frame.
      transition.ready.catch(error => {
        if (error.name !== "AbortError") throw error;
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
    /** Before the stage is disposed. */
    stop() { stopped = true; },
  };
}
