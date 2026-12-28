// The camera on its way between places: docs/features/moving-between-places.yml,
// "A flight's time follows how far the picture travels" and "An interrupted
// move never snaps". The time, the curve and the retrace are camera.js's.
import { advanceFlight, cameraOrbit, ease, startFlight } from "../camera.js";

// Keep raw intervals so a sustained change in rendering speed can become
// the new cadence. The first draw after a choice may be a partial frame.
function flightClock() {
  const recent = [];
  return (interval, first, sinceInput) => {
    const sorted = recent.toSorted((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const seconds = interval ?? sinceInput;
    // Before a complete interval exists, start with the available step.
    // A stall on the very next draw still needs a recovery step.
    const median = !sorted.length ? (first ? seconds : 0.1)
      : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    if (interval > 0) recent.push(interval);
    if (recent.length > 8) recent.shift();
    return first || (seconds > 0.1 && seconds > 4 * median) ? median : seconds;
  };
}

export function cameraFlights(views) {
  const clock = flightClock();
  let camera, flight = null;
  return {
    /** What the picture is drawn from: a view's name, an orbit, or a blend. */
    get camera() { return camera; },
    set camera(from) { camera = from; },
    get flying() { return !!flight; },
    /** How much of its curve the flight has covered, and 1 at rest. */
    get share() { return flight ? ease(flight.curve, flight.elapsed / flight.duration) : 1; },
    /** Sets off for a view from where the camera is, turned by `yaw`. */
    leave(set, goal, pace, yaw) { flight = startFlight(views, set, camera, goal, pace, flight, yaw); },
    stop() { flight = null; },
    /** Where the camera is, turned by `yaw`. */
    orbit: (set, yaw) => cameraOrbit(views, set, camera, yaw),
    /** Ends a flight part of the way, for something else to have the camera from
     * here on: where it is, the seconds it still had to fly, and how fast it goes, as
     * the share of what was left that it would fly in a second. */
    handOver(set) {
      const { start, end, elapsed, duration, curve } = flight, at = time => ease(curve, start + (end - start) * Math.min(1, time / duration));
      const step = duration / 1000, speed = (at(elapsed + step) - at(elapsed)) / step / (at(duration) - at(elapsed) || 1);
      flight = null;
      return { from: cameraOrbit(views, set, camera), left: duration - elapsed, speed };
    },
    /** Moves the camera on. Gives the turn it arrives at on the picture that
     * ends a flight, and null on any other. */
    advance(goal, seconds, sinceDrawn) {
      const step = clock(sinceDrawn, flight?.elapsed === 0, seconds);
      camera = flight ? advanceFlight(flight, step) : goal;
      if (!flight || camera !== goal) return null;
      const { arrivalYaw } = flight;
      flight = null;
      return arrivalYaw;
    },
  };
}
