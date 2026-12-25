// Looking round a place: docs/features/moving-between-places.yml, "On the desk
// a drag turns the view round its subject". The arc is camera.js's.
import { ease, turnArc } from "../camera.js";

/** `bound` keeps an angle inside the present view's arc. `reduced` says
 * whether the visitor has asked for reduced motion. */
export function viewTurn({ bound, reduced }) {
  let yaw = 0, turn = null, drag = null;
  // Pointer events can get ahead of the last pose shown on screen.
  let drawn = 0;
  const self = {
    get yaw() { return yaw; },
    get drawn() { return drawn; },
    /** Where the view stands once it has stopped turning. */
    get target() { return turn?.to ?? yaw; },
    get moving() { return !!turn; },
    get returning() { return !!turn?.returning; },
    /** Stands at an angle, and lets go of a drag or a turn under way. */
    stand(at = 0) {
      drag = turn = null;
      yaw = at;
    },
    to(angle, returning = false) {
      drag = null;
      const to = bound(angle);
      if (to === turn?.to) return;
      if (reduced() || yaw === to) {
        turn = null;
        yaw = to;
      } else {
        // DESIGN's control and plate-enter share cubic-bezier(.2,0,0,1).
        turn = { from: yaw, to, returning, start: performance.now(), ms: returning ? 400 : 120,
          curve: returning ? "flight" : "plate-enter" };
      }
    },
    /** A turn asked for while nothing could be drawn starts now. */
    restart() { if (turn) turn.start = performance.now(); },
    advance() {
      if (!turn) return;
      const t = Math.min(1, Math.max(0, (performance.now() - turn.start) / turn.ms));
      yaw = turn.from + (turn.to - turn.from) * ease(turn.curve, t);
      if (t === 1) {
        yaw = turn.to;
        turn = null;
      }
    },
    /** A picture has been drawn at the present angle. */
    shown() { drawn = yaw; },
    /** Takes the visitor's hand on the canvas, until the function it returns is
     * called. `can` says whether the view can be turned now, `turned` hears of
     * each turn, and `pressed` of a press that did not become a drag. */
    listen(canvas, { can, turned, pressed }) {
      let press = null;
      function key(event) {
        if (!["ArrowLeft", "ArrowRight", "Escape"].includes(event.key) || !can()) return;
        event.preventDefault();
        if (event.key === "Escape") self.to(0, true);
        else self.to((turn?.returning ? drawn : self.target) + (event.key === "ArrowLeft" ? -1 : 1) * Math.PI / 36);
        turned();
      }
      canvas.addEventListener("keydown", key);
      canvas.onpointerdown = event => {
        if (drag || event.button !== 0 || !event.isPrimary) return;
        canvas.setPointerCapture(event.pointerId);
        press = { x: event.offsetX, y: event.offsetY };
        if (can()) drag = { id: event.pointerId, x: event.clientX };
      };
      canvas.onpointermove = event => {
        if (event.pointerId !== drag?.id) return;
        const dx = drag.x - event.clientX;
        if (!dx) return;
        drag.x = event.clientX;
        turn = null;
        yaw = bound(yaw + dx / canvas.clientWidth * turnArc);
        turned();
      };
      canvas.onpointercancel = canvas.onlostpointercapture = event => {
        if (event.pointerId === drag?.id) drag = null;
        press = null;
      };
      canvas.onpointerup = event => {
        if (event.pointerId === drag?.id) drag = null;
        const from = press;
        press = null;
        if (from && Math.hypot(event.offsetX - from.x, event.offsetY - from.y) <= 4) pressed(event.offsetX, event.offsetY);
      };
      return () => {
        canvas.removeEventListener("keydown", key);
        for (const name of ["down", "move", "cancel", "up"]) canvas["onpointer" + name] = null;
        canvas.onlostpointercapture = null;
      };
    },
  };
  return self;
}
