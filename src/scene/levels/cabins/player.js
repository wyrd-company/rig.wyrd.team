// How the container's twelve steps play, as docs/features/the-workspace-opens.yml
// says: one press plays them, any press pauses them, a picked step plays alone.
// It holds no clock and draws nothing. `advance` is given the seconds that have
// passed, and `picture` gives the pose's container and where the camera stands.
import { NUMBERS } from "./sequence.js";

export const LAST = 12, INSIDE = 11;
// design/briefs/cabin.md, "Pace". Seconds a step plays for, and is held for.
const PLAYS = [0, 0, 1.5, 2.0, 1.7, 1.1, 1.1, 1.1, 1.1, 1.1, 4.4, 1.6, 1.7];
const HOLDS = [0, 0.9, 0.6, 0.3, 0, 0, 0, 0, 0, 0.4, 1.1, 3.4, 0];
const PUSH = 3, BEFORE_PUSH = 1, EASE = 0.9;
/** `focus-change` in DESIGN.md: how long one picture takes to fade over another. */
export const FADE = 0.6;
const between = (random, low, high) => low + random() * (high - low);
function shuffled(random, count) {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** The four screens of the T3 Code rack. No screen changes twice in 1.1
 * seconds, and once all four are on at most one is dim. A change is seen when a
 * frame is drawn, so the wait for the next one starts there, and what is left
 * of that frame's time is no part of it. A wait then lasts up to a frame longer
 * than was drawn for it, and the longest ones leave room for that. */
export function agentScreens(random = Math.random) {
  const COME = [0.1, 0.4], APART = [0.5, 1.1], REST = [1.1, 1.5], WAIT = [1.1, 1.7];
  let on, order, wait, resting, last, changes, fresh;
  function reset() { on = [false, false, false, false]; order = null; wait = 0; resting = last = null; changes = 0; fresh = false; }
  reset();
  return {
    reset,
    /** The rack has just lit: they come on one by one. */
    comeOn() { reset(); order = shuffled(random, 4); wait = between(random, ...COME); fresh = true; },
    /** All four are on already, as when the side comes down on lit racks. */
    work() { reset(); on = [true, true, true, true]; order = []; wait = between(random, ...WAIT); },
    /** A new frame is about to be drawn. */
    frame() { fresh = false; },
    /** Can be called more than once in a frame. */
    advance(seconds) {
      if (!order || fresh) return;
      wait -= seconds;
      if (wait > 0) return;
      changes++;
      fresh = true;
      if (order.length) {
        on[order.shift()] = true;
        wait = between(random, ...(order.length ? APART : WAIT));
      } else if (resting === null) {
        const others = [0, 1, 2, 3].filter(i => i !== last);
        resting = last = others[Math.floor(random() * others.length)];
        on[resting] = false;
        wait = between(random, ...REST);
      } else {
        on[resting] = true;
        resting = null;
        wait = between(random, ...WAIT);
      }
    },
    get started() { return !!order; },
    get all() { return !!order && !order.length; },
    /** Seconds until the next screen changes. */
    get quiet() { return wait; },
    get changes() { return changes; },
    get screens() { return [...on]; },
  };
}

// One step's run, as phases that follow one another. A phase moves `step` or
// `push` along, eases the camera to a view, or waits for something. While one
// picture fades over another, `fade`, nothing in the new one moves.
function* run(k, agents, faded) {
  if (faded) yield { seconds: FADE, fade: true };
  if (k === 1) { yield { seconds: HOLDS[1] }; return; }
  if (k === INSIDE) yield { seconds: EASE, view: "working", ease: EASE };
  if (k === LAST) yield { seconds: FADE, fade: true, leaving: true };
  yield { seconds: PLAYS[k], step: true, ...(k !== INSIDE && { view: "step", ease: EASE }) };
  if (k === INSIDE) {
    yield { until: () => agents.all };
    yield { seconds: BEFORE_PUSH };
    yield { seconds: PUSH, push: true };
    // Draw back to the whole of it between one screen's change and the next.
    yield { until: () => agents.quiet >= EASE };
    yield { seconds: EASE, view: "step", ease: EASE };
  }
  if (HOLDS[k]) yield { seconds: HOLDS[k] };
}

/** `random` is any source of numbers from 0 to 1. `reduced` is a visitor who
 * has asked for reduced motion, for whom each step is its still. */
export function sequencePlayer({ random = Math.random, reduced = false } = {}) {
  const agents = agentScreens(random);
  let mode = "held";              // held, playing, paused, or standing: at step 11 and told to stand still
  let step = LAST, whole = false; // the step under way, and whether the play goes on to the last
  let phases = null, phase = null, time = 0, share = 1;
  let push = null, wheel = false, numbers = [], leaving = false, fresh = false;
  let view = { from: null, to: "step", t: 1, ease: 0 }, viewStep = LAST, fades = 0, finished = false;

  /** The end of a step, with nothing left over from another. */
  function settle(at) {
    step = at;
    share = 1;
    phases = phase = null;
    time = 0;
    leaving = false;
    push = at >= INSIDE ? 1 : null;
    wheel = false;
    numbers = [];
    if (at >= INSIDE) agents.work(); else agents.reset();
    view = { from: null, to: "step", t: 1, ease: 0 };
    viewStep = at;
  }
  /** `faded`: the picture this starts from fades in over another first. */
  function begin(k, faded = false) {
    const goingOn = step === k - 1 && share === 1;
    step = k;
    share = k === 1 ? 1 : 0;
    time = 0;
    leaving = false;
    if (k === 10) numbers = shuffled(random, 12);
    if (k === INSIDE) { agents.reset(); push = null; wheel = false; }
    if (!goingOn) agents.reset();
    phases = run(k, agents, faded);
    next();
  }
  function next() {
    const { value, done } = phases.next();
    phase = done ? null : value;
    time = 0;
    if (!phase) return;
    if (phase.leaving) leaving = true;
    // The fade starts when the next frame is drawn, and its time with it.
    if (phase.fade) fresh = true;
    if (phase.view && (view.to !== phase.view || (phase.view === "step" && viewStep !== step))) {
      view = { from: view.to === "step" ? viewStep : view.to, to: phase.view, t: 0, ease: phase.ease };
      viewStep = step;
    }
  }
  function finishStep() {
    if (whole && step < LAST) return begin(step + 1);
    mode = "held";
    phases = phase = null;
    finished = step === LAST;
  }

  const player = {
    /** From the beginning: fade to the end of step 1, and play on from there. */
    play() {
      if (reduced) return;
      settle(1);
      fades++;
      finished = false;
      whole = true;
      mode = "playing";
      begin(1, true);
    },
    /** One step, picked from the list. */
    pick(k) {
      if (!(Number.isInteger(k) && k >= 1 && k <= LAST)) throw Error("No step " + k);
      finished = false;
      whole = false;
      if (reduced || k === 1) {
        settle(k);
        fades++;
        mode = "held";
        return;
      }
      const goingOn = mode === "held" && step === k - 1;
      if (!goingOn) { settle(k - 1); fades++; }
      mode = "playing";
      begin(k, !goingOn);
    },
    /** Held at the end of a step, as an address with that step's fragment is. */
    hold(k) { settle(k); mode = "held"; finished = false; whole = false; },
    /** Stop where it is. */
    pause() { if (mode === "playing") mode = "paused"; },
    /** What the one control does: play, pause, go on, or play again. */
    press() {
      if (mode === "playing") player.pause();
      else if (mode === "paused") mode = "playing";
      else player.play();
    },
    /** Hold the agents and Dagu's wheel still, or let them move again. */
    stand(still) {
      if (still && mode === "held") mode = "standing";
      else if (!still && mode === "standing") mode = "held";
    },
    advance(seconds) {
      if (reduced || mode === "paused" || mode === "standing") return;
      agents.frame();
      if (fresh) { fresh = false; return; }
      let left = seconds;
      while (mode === "playing" && phase) {
        const need = phase.until ? (phase.until() ? 0 : Math.min(left, Math.max(agents.quiet, 1e-3))) : phase.seconds - time;
        const taken = Math.min(left, need);
        tick(taken);
        left -= taken;
        if (phase.until ? !phase.until() : time < phase.seconds - 1e-9) { if (left <= 0) return; continue; }
        // A sum of frames can miss the end by a rounding. It has arrived.
        if (phase.push) { push = 1; wheel = true; }
        next();
        if (!phase) finishStep();
        if (fresh) { fresh = false; return; }
        if (left <= 0) return;
      }
      if (left > 0) tick(left);
    },
    /** What to draw. `container` is the pose's. `camera` is the view a step is
     * seen from, by its number, or the nearer view of the racks at work. */
    get picture() {
      const at = leaving && share === 0 ? INSIDE + 1e-9 : step - 1 + share;
      const container = { step: step === 1 ? 1 : at };
      if (reduced) { if (step === INSIDE) container.still = true; }
      else if (step >= INSIDE) {
        container.agents = agents.screens;
        container.push = push ?? 0;
      } else if (step === 10 && numbers.length && share >= NUMBERS[0] && share < NUMBERS[1]) {
        // A new number every third of a second, and each lit for two of those.
        const n = Math.floor((share - NUMBERS[0]) * PLAYS[10] / 0.34);
        container.keypad = [numbers[n - 1], numbers[n]].filter(button => button !== undefined);
      }
      const camera = view.t < 1 ? { from: view.from, to: view.to === "step" ? viewStep : view.to, t: view.t } : view.to === "step" ? viewStep : view.to;
      return { container, camera };
    },
    get step() { return step; },
    get mode() { return mode; },
    /** Goes up by one each time the picture is to fade over the last one. */
    get fades() { return fades; },
    /** Whether something still has to be drawn. */
    get moving() { return !reduced && (mode === "playing" || (mode === "held" && step === INSIDE)); },
    get control() { return reduced ? null : mode === "playing" ? "pause_steps" : mode === "paused" ? "resume_steps" : finished ? "replay_steps" : "play_steps"; },
    /** Whether a control that stands it still has anything to hold. */
    get alive() { return !reduced && step === INSIDE && (mode === "held" || mode === "standing"); },
    agents,
  };
  function tick(seconds) {
    if (seconds <= 0) return;
    if (view.t < 1) view.t = Math.min(1, view.t + seconds / view.ease);
    if (phase) time += seconds;
    if (phase?.step) {
      share = Math.min(1, time / phase.seconds);
      if (time >= phase.seconds - 1e-9) share = 1;
      // The T3 Code rack lights 0.06 of the way through step 11.
      if (step === INSIDE && share >= 0.06 && !agents.started) agents.comeOn();
    }
    if (phase?.push) {
      push = Math.min(1, time / phase.seconds);
    } else if (wheel && step === INSIDE) push += seconds / PUSH;
    // The screens hold what they show while the side closes on them.
    if (step === INSIDE && agents.started) agents.advance(seconds);
  }
  return player;
}
