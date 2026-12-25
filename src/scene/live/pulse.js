// The pulse that runs along a traced wire: docs/features/a-traced-wire.yml.
// How fast it goes is measured on the picture, by cables.js, when it sets off
// and again wherever the picture has turned or changed size.
export function wirePulse() {
  let pulse = null, resized = false;
  return {
    /** Whether a picture of the wire has its pulse on the way, or at its end. */
    get launched() { return !!pulse; },
    stop() { pulse = null; },
    resized() { resized = true; },
    /** Puts the pulse in a pose. It waits at the start until the picture is at
     * `rest`. Where its speed has to be measured this gives the function that
     * does it, for the stage to call as it draws the pose. */
    place(pose, seconds, rest) {
      pose.pulse = pulse?.position ?? 0;
      if (!rest || pose.pulse >= 1) return;
      function advance(clock, time) {
        pose.pulse = clock(time);
        pulse = { clock, time, position: pose.pulse, yaw: pose.yaw };
        resized = false;
        return pose.pulse;
      }
      // Launch on the settled picture. A turn or resize spends this
      // draw's interval at the new pace from the last place shown.
      if (!pulse || pulse.yaw !== pose.yaw || resized) return clock => advance(clock, pulse ? seconds : 0);
      advance(pulse.clock, pulse.time + seconds);
    },
  };
}
