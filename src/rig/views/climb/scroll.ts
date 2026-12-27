// The page's scrolling as a place on the climb: docs/features/the-climb.yml, "The ten
// stops are one page that scrolls, and the browser scrolls it". It makes the page as
// long as the climb, says which place it is at, and carries it on to a stop where it has
// come to rest between two. It knows nothing of a camera, so that a page with none can
// have it.
//
// Nothing the visitor does is held up: every listener here is passive. What they scroll
// is told from what this scrolls by where the page is, and not by an event: a scroll bar
// and a search in the page give none.

import { CARRIED, DIRECTION, LENGTH, STILL, nearest, pauses } from "./values.ts";

/** How far the visitor has to come back for it to be a turn, in windows of scrolling. A
 * finger that comes to rest on a trackpad can slip by less. */
const SLIP = 0.01;

/** How the page is carried on: it starts and settles gently, and the camera, which
 * does so again on its own way, is not hurried in the middle. */
const gently = (t: number) => t * t * (3 - 2 * t);

type Hears = {
  /** The page is at another place. `visitor` says that they scrolled it. */
  moved(visitor: boolean): void;
  /** It has been still for a moment. It is on a stop, or as good as there. */
  rests(): void;
  /** It has been still for a moment and is kept where it is for now, as by a finger. */
  stays(): void;
  /** Whether it is to stay where it is for now. `again` is called when it may go on. */
  waits(): boolean;
  reduced(): boolean;
};

export type Scroll = ReturnType<typeof climbScroll>;

/** `last` is the highest stop. */
export function climbScroll(last: number, { moved, rests, stays, waits, reduced }: Hears) {
  const { documentElement: root, body } = document;
  let on = false;
  /** The pixels from one stop to the next, and where the page was last put or found. */
  let size = 0, y = 0;
  /** Where that is among the stops, and the stop it last rested at. */
  let at = 0, rested = 0;
  /** The furthest it has come the way the visitor is going, 1 up the Rig or -1. */
  let furthest = 0, way = 0;
  let later = 0, frame = 0, carried: number | null = null;
  /** The fingers and buttons that are down. */
  let fingers = 0, pressed = false;

  const placeOf = (y: number) => Math.min(last, Math.max(0, DIRECTION > 0 ? y / size : last - y / size));
  const measure = () => (root.scrollHeight - root.clientHeight) / last;
  function put(place: number) {
    at = place;
    const top = size * (DIRECTION > 0 ? place : last - place);
    if (Math.abs(top - scrollY) >= 0.5) scrollTo({ top, behavior: "instant" });
    // As the browser has it, which can round it.
    y = scrollY;
  }

  /** The stop that the page is at, or would be carried on to: the nearer one, but not
   * the one it last rested at, unless the visitor has turned back toward it. */
  function bound() {
    if (carried !== null) return carried;
    const near = nearest(at), side = Math.sign(at - rested);
    return !pauses(at) && near === rested && way === side ? rested + side : near;
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(later);
    carried = null;
  }
  function stand(place: number) {
    stop();
    rested = furthest = place;
    way = 0;
    if (on) put(place);
    else at = place;
  }
  /** The page has to be still for a moment from now on. */
  function again() {
    clearTimeout(later);
    if (on && carried === null) later = window.setTimeout(rest, STILL * 1000);
  }

  function rest() {
    if (look()) return;
    if (fingers || pressed || waits()) return stays();
    const to = bound();
    stop();
    if (pauses(at)) {
      rested = furthest = to;
      way = 0;
    } else if (reduced()) {
      stand(to);
      moved(false);
    } else return carry(to);
    rests();
  }
  function carry(stop: number) {
    const from = at;
    let start: number | null = null;
    carried = stop;
    frame = requestAnimationFrame(function step(now) {
      // A scroll of the visitor's that this has not been told of yet.
      if (look()) return;
      const t = Math.min(1, (now - (start ??= now)) / CARRIED / 1000);
      put(from + (stop - from) * gently(t));
      moved(false);
      if (t < 1) return void (frame = requestAnimationFrame(step));
      stand(stop);
      rests();
    });
  }

  /** Finds the page elsewhere than it was put, which is the visitor's doing. */
  function look() {
    if (!on) return true;
    if (measure() !== size) resized();
    if (scrollY === y) return false;
    takes();
    ({ scrollY: y } = window);
    at = placeOf(y);
    if (!way || (furthest - at) * way > SLIP) way = Math.sign(at - furthest);
    if ((at - furthest) * way > 0) furthest = at;
    moved(true);
    again();
    return true;
  }
  /** Another window has the page at the same place among the stops. */
  function resized() {
    if (!on) return;
    size = measure();
    put(at);
  }
  /** Whatever they do ends the move at once. */
  function takes() {
    if (carried === null) return;
    stop();
    // They go on from where it had carried them.
    furthest = at;
    again();
  }

  addEventListener("scroll", look, { passive: true });
  addEventListener("resize", resized);
  // The browser keeps how far down a page is that is left, and has it there again as it is
  // loaded. This one is short then, with its words under the picture, and a visitor who
  // was not in them would be. It is left at its top. One that is kept whole comes back.
  addEventListener("pagehide", () => {
    stop();
    if (on) scrollTo(0, 0);
  });
  addEventListener("pageshow", ({ persisted }) => {
    if (!persisted || !on) return;
    put(at);
    again();
  });
  const hears = { capture: true, passive: true };
  for (const what of ["wheel", "keydown"]) document.addEventListener(what, takes, hears);
  const touched = ({ touches }: TouchEvent) => { fingers = touches.length; takes(); if (!fingers) again(); };
  document.addEventListener("touchstart", (event) => {
    touched(event);
    // The name of a part can go from under a finger, and then it alone is told of the end.
    for (const what of ["touchend", "touchcancel"] as const) (event.target as HTMLElement).addEventListener(what, touched, hears);
  }, hears);
  // The end of a press can go untold, as where it brings a menu. The next move tells it.
  const held = ({ type, buttons }: PointerEvent) => {
    const was = pressed;
    pressed = buttons > 0 && type !== "pointercancel";
    if (type === "pointerdown") takes();
    if (was && !pressed) again();
  };
  for (const what of ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const) document.addEventListener(what, held, hears);

  return {
    /** Whether the page's scrolling is the climb. */
    get on() { return on; },
    get at() { return at; },
    get bound() { return bound(); },
    /** Makes the page as long as the climb, or no longer than its words. */
    turn(now: boolean) {
      if (on === now) return;
      stop();
      on = now;
      body.toggleAttribute("data-climbs", now);
      root.style.height = now ? `${100 * (1 + last * LENGTH)}vh` : "";
      if (now) size = measure();
      else scrollTo(0, 0);
    },
    stand, again,
    /** Finds the page where it is now, which it can be told of a frame later. */
    look,
    /** Does now what it would do once the page had been still for long enough. */
    rest,
  };
}
