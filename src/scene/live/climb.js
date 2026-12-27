// The camera on the climb: docs/features/the-climb.yml, "The camera's place follows
// the page's". A place on the climb is a number of stops from the ground, with a
// fraction between two. The page says which it is at, and nothing here knows of
// scrolling: the camera goes after that place, and a view is worked out from where it
// has come to and from nothing else.
import { cameraOrbit, ease } from "../camera.js";
import { CLOSES, LENGTH, PAUSE, nearest, pauses } from "../../rig/views/climb/values.ts";

/** The share of a stop's length that is left when the camera is as good as there: a
 * pixel or two of scrolling. */
const THERE = 0.002;
/** The least time in which the camera is handed from a flight to the page. */
const LEAST = 0.4;

/** Whether two places are in one stop's pause, and so give one picture. */
const together = (a, b) => pauses(a) && pauses(b) && nearest(a) === nearest(b);

/** What a flight has still to fly, for the camera to be handed over without a jolt:
 * `t` of the time gone, from 0 at `speed`, in shares of the way for all of the time, to
 * 1 at rest. A speed of three or less never passes the end and comes back. */
export const handing = (t, speed) => {
  const m = Math.min(3, Math.max(0, speed));
  return m * t * (1 - t) ** 2 + t * t * (3 - 2 * t);
};

/** From one orbit to another. `turn` is how far round it goes, as the last picture
 * had it: the end moves, and may not go round the other way for it. */
function between(from, to, share, turn) {
  const near = Math.atan2(Math.sin(to.az - from.az), Math.cos(to.az - from.az));
  const round = turn === null ? near : near + 2 * Math.PI * Math.round((turn - near) / (2 * Math.PI));
  const mix = key => from[key] + (to[key] - from[key]) * share;
  return {
    round,
    orbit: {
      target: from.target.clone().lerp(to.target, share), az: from.az + round * share,
      distance: mix("distance"), el: mix("el"), fov: mix("fov"), far: mix("far"),
      focal: from.focal.map((v, i) => v + (to.focal[i] - v) * share),
    },
  };
}

/** `viewAt(stop)` names a stop's view. */
export function climbCamera(views, viewAt) {
  // Where the camera is and where the page is, or null where the climb has no camera.
  let at = null, to = null;
  let hand = null;
  const self = {
    /** Whether the page has the camera, and not a flight or a place beside the climb. */
    get leads() { return at !== null; },
    /** The stop the page is nearest to. */
    get nearest() { return nearest(to); },
    get moving() { return self.leads && (at !== to || !!hand); },
    /** Whether the camera is being handed over from a flight, and how far that is. */
    get handed() { return !!hand; },
    get share() { return hand ? handing(hand.elapsed / hand.duration, hand.speed) : 1; },
    /** The page stands at a stop, or with null is not on the climb. `handed` keeps the
     * camera's way there. */
    stand(stop, handed = false) {
      at = to = stop;
      if (!handed) hand = null;
    },
    /** The page is at a place. False where that asks for no other picture. `cuts` is for
     * a visitor with reduced motion: the camera is at the nearest stop and nowhere else,
     * and what asks for its picture is that the paint goes there. */
    goes(place, cuts) {
      if (cuts) {
        self.stand(nearest(place));
        return false;
      }
      const still = !hand && at === to && together(at, place);
      to = place;
      if (still) at = to;
      return !still;
    },
    /** Takes the camera from an orbit it is at, in `left` seconds or a little longer. */
    take(from, left, speed) {
      const duration = Math.max(LEAST, left);
      // The same speed over a longer time is a larger share of the way in all of it.
      hand = { from, duration, elapsed: 0, speed: speed * duration, turn: null };
    },
    /** The two stops the camera is between, and how far it has come from the first,
     * which is 0 at a stop. A flight between them passes the same pictures. */
    get span() {
      const from = pauses(at) ? nearest(at) : Math.floor(at), pause = PAUSE / LENGTH;
      return [from, from + 1, pauses(at) ? 0 : ease("flight", (at - from - pause / 2) / (1 - pause))];
    },
    /** Moves the camera on, and gives what the picture is drawn from: a view's name, a
     * blend or an orbit. `yaw` is what is left of a turn of the view. */
    advance(set, seconds, yaw) {
      if (hand && (hand.elapsed += seconds) >= hand.duration) hand = null;
      at = Math.abs(to - at) <= THERE || together(at, to) ? to : to + (at - to) * Math.exp(-seconds / CLOSES);
      const [from, next, t] = self.span, camera = t ? { from: viewAt(from), to: viewAt(next), t } : viewAt(from);
      if (!hand && (!t || !yaw)) return camera;
      const orbit = cameraOrbit(views, set, camera, yaw);
      if (t) orbit.az += yaw;
      if (!hand) return orbit;
      const mixed = between(hand.from, orbit, self.share, hand.turn);
      hand.turn = mixed.round;
      return mixed.orbit;
    },
  };
  return self;
}
