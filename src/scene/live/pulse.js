// The pulse that runs along a traced wire: docs/features/a-traced-wire.yml.
// How fast it goes is measured on the picture, by cables.js, when it sets off
// and again wherever the picture has turned or changed size. It runs once, or
// goes to a step that was chosen and rests there.
import { ease } from "../camera.js";

/** How long it is on its way to a step that is chosen: `focus-change` in
 * DESIGN.md, whose curve is the flight's. */
const MOVE = 0.6;
/** Where it rests when no step is chosen and nothing is to run. */
const END = Infinity;

/** `stops()` gives where each step of the wire in view is along its cables. It
 * is asked while the picture is drawn, when every part stands where it is. */
export function wirePulse({ stops = () => [1] } = {}) {
  // `run` is its way from the first step to the last, and `move` that to one step.
  let run = null, move = null, resized = false;
  // The step it is to rest at, END, or null where it runs. `at` is where it is.
  let goal = null, at = null, places = null;
  const target = () => places[Math.min(goal, places.length) - 1];
  const self = {
    /** Whether it is on its way along the wire, at the present picture's pace. */
    get running() { return !!run && at < 1; },
    /** Whether it has still to move, once the picture is at rest. */
    get moving() { return goal === null ? !(at >= 1) : at === null || at !== target(); },
    /** The step it has come to last, or was sent to. Null before it sets off. */
    get step() {
      if (goal !== null && goal !== END) return goal;
      if (at === null || !places) return null;
      return places.findLastIndex(place => place <= at) + 1 || null;
    },
    /** Lets go of it, for a flight to another view. It then runs, unless it is
     * sent to a step. */
    stop() { run = move = goal = at = places = null; },
    resized() { resized = true; },
    /** Sends it to a step, or on a run from the first where that is null. */
    goes(step) {
      goal = step;
      run = move = null;
      if (step === null) at = null;
    },
    /** Rests at once where it was sent, or at the last step where it was to run. */
    rest() {
      goal ??= END;
      run = move = at = null;
    },
    /** Puts the pulse in a pose. It waits at the start until the picture is at
     * `rest`. Where its speed or a step's place has to be measured this gives the
     * function that does it, for the stage to call as it draws the pose. */
    place(pose, seconds, rest) {
      pose.pulse = at ?? 0;
      if (goal !== null) {
        if (rest && at !== null && at === target()) return;
        return () => {
          if (!rest || at === null) {
            // Nobody has seen it anywhere else. It is there as the picture comes.
            places = stops();
            at = target();
          } else {
            move ??= { from: at, seconds: 0 };
            move.seconds += seconds;
            const t = Math.min(1, move.seconds / MOVE);
            at = t === 1 ? target() : move.from + (target() - move.from) * ease("flight", t);
          }
          return (pose.pulse = at);
        };
      }
      if (!rest || pose.pulse >= 1) return;
      function advance(clock, time) {
        at = pose.pulse = clock(time);
        run = { clock, time, yaw: pose.yaw };
        resized = false;
        return at;
      }
      // Launch on the settled picture. A turn or resize spends this
      // draw's interval at the new pace from the last place shown.
      if (!run || run.yaw !== pose.yaw || resized) return clock => {
        places ??= stops();
        return advance(clock, run ? seconds : 0);
      };
      advance(run.clock, run.time + seconds);
    },
  };
  return self;
}
