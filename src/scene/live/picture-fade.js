// Holds the last picture a canvas drew and fades it out over the next one, in
// `focus-change`'s time. DESIGN.md has the curve.
export function pictureFade(canvas, seconds) {
  const over = document.createElement("canvas"), ink = over.getContext("2d");
  over.className = "fade";
  over.setAttribute("aria-hidden", "true");
  canvas.after(over);
  let animation = null;
  return {
    /** Call in the same task as the draw of the picture to keep. A canvas may
     * be cleared once the browser has shown it. A cut has a time and a curve of its
     * own. */
    hold(how = { seconds, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }) {
      const kept = document.createElement("canvas"), copy = kept.getContext("2d");
      kept.width = canvas.width;
      kept.height = canvas.height;
      copy.drawImage(canvas, 0, 0);
      // A fade that is still under way is part of what is seen.
      if (animation?.playState === "running" || animation?.playState === "paused") {
        copy.globalAlpha = Number(getComputedStyle(over).opacity);
        copy.drawImage(over, 0, 0, kept.width, kept.height);
      }
      over.width = kept.width;
      over.height = kept.height;
      ink.drawImage(kept, 0, 0);
      animation?.cancel();
      animation = over.animate([{ opacity: 1 }, { opacity: 0 }], { duration: how.seconds * 1000, easing: how.easing });
      // From this frame, which is where the sequence counts the fade from. Left
      // to itself it starts when the browser is ready, a frame or more later.
      animation.startTime = document.timeline.currentTime;
      over.style.opacity = "0";
    },
    pause() { if (animation?.playState === "running") animation.pause(); },
    play() { if (animation?.playState === "paused") animation.play(); },
    dispose() { over.remove(); },
  };
}
