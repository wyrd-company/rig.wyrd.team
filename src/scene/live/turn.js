// Looking round a place: docs/features/moving-between-places.yml, "On the desk
// a drag turns the view round its subject". The arc is camera.js's.
import { ease, turnArc } from "../camera.js";

/** How far one press of an arrow key turns the view. */
export const keyTurn = Math.PI / 36;

/** `bound` keeps an angle inside the present view's arc. `reduced` says
 * whether the visitor has asked for reduced motion. */
export function viewTurn({ bound, reduced }) {
  let yaw = 0, turn = null, drag = null;
  // Shows the visitor whether the view turns.
  let hand = () => {};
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
    /** Turns on by an angle. A view on its way back turns on from what is seen. */
    by(angle) { self.to((turn?.returning ? drawn : self.target) + angle); },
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
    /** The pointer is an open hand over a view that can be turned now, and a
     * closed one while it is dragged. */
    hand() { hand(); },
    /** Takes the visitor's hand on the canvas, until the function it returns is
     * called. `can` says whether the view can be turned now, `turned` hears of
     * each turn, and `pressed` of a press that did not become a drag. In a page
     * that scrolls, `inPage`, the keys are the page's, and so is a finger that
     * sets off up or down: the browser scrolls with it, and it turns nothing. */
    listen(canvas, { can, turned, pressed, inPage }) {
      let press = null;
      hand = () => {
        const cursor = drag && !drag.unsure ? "grabbing" : can() ? "grab" : "";
        if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
      };
      function key(event) {
        if (!["ArrowLeft", "ArrowRight", "Escape"].includes(event.key) || !can()) return;
        event.preventDefault();
        if (event.key === "Escape") self.to(0, true);
        else self.by(event.key === "ArrowLeft" ? -keyTurn : keyTurn);
        turned();
      }
      if (!inPage) canvas.addEventListener("keydown", key);
      canvas.onpointerdown = event => {
        if (drag || event.button !== 0 || !event.isPrimary) return;
        canvas.setPointerCapture(event.pointerId);
        press = { x: event.offsetX, y: event.offsetY };
        if (can()) drag = { id: event.pointerId, x: event.clientX, y: event.clientY, unsure: inPage && event.pointerType === "touch" };
        hand();
      };
      canvas.onpointermove = event => {
        // One that has gone further is a drag, also where it comes back.
        if (press && Math.hypot(event.offsetX - press.x, event.offsetY - press.y) > 4) press = null;
        if (event.pointerId !== drag?.id) return;
        const dx = drag.x - event.clientX;
        // The way a finger sets off settles what it does until it is lifted.
        if (drag.unsure) {
          const dy = drag.y - event.clientY;
          if (!dx && !dy) return;
          if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; }
          drag.unsure = false;
        }
        if (!dx) return;
        drag.x = event.clientX;
        turn = null;
        yaw = bound(yaw + dx / canvas.clientWidth * turnArc);
        turned();
      };
      canvas.onpointercancel = canvas.onlostpointercapture = event => {
        if (event.pointerId === drag?.id) drag = null;
        press = null;
        hand();
      };
      canvas.onpointerup = event => {
        if (event.pointerId === drag?.id) drag = null;
        const from = press;
        press = null;
        hand();
        if (from && Math.hypot(event.offsetX - from.x, event.offsetY - from.y) <= 4) pressed(event.offsetX, event.offsetY);
      };
      return () => {
        canvas.removeEventListener("keydown", key);
        for (const name of ["down", "move", "cancel", "up"]) canvas["onpointer" + name] = null;
        canvas.onlostpointercapture = null;
        hand = () => {};
      };
    },
  };
  return self;
}
