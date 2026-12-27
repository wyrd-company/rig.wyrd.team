// Runs in a page with the live Rig, for climb-reading.mjs. It notes the time from each
// picture of the Rig to the next, in `window.seen.times`, for as long as they come one
// frame after another. A frame without a picture is the Rig standing still, and the time
// over it is nobody's wait: the next picture starts anew. `seen.start()` begins a reading.
//
// A picture's time is that of the frame it is drawn in. It is read as the picture is
// drawn, and not in a callback of this page's own, which can have run before it: that
// one would take the picture for the next frame's, and lose the wait before it.
export function watchFrames() {
  const times = [], seen = (window.seen = { times, hidden: document.hidden, start() { times.length = 0; last = null; } });
  /** The frame of the last picture, and the last two frames there were. */
  let last = null, frames = [];
  document.querySelector("the-rig").addEventListener("rig:picture", () => {
    const now = document.timeline.currentTime;
    // The frame before this one, whether this one has been counted yet or not.
    if (last !== null && last === frames.findLast((frame) => frame !== now)) times.push(now - last);
    last = now;
  });
  document.addEventListener("visibilitychange", () => { seen.hidden = true; });
  (function look() {
    frames = [...frames.slice(-1), document.timeline.currentTime];
    requestAnimationFrame(look);
  })();
}
