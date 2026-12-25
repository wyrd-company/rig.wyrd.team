// The workspace container's steps as a picture shows them: each step's still is
// held and cross-fades to the next, as docs/features/the-workspace-opens.yml,
// "A phone plays the same twelve pictures", says. The live scene's sequence is
// the scene's own. This holds no history; the navigator names the step the play
// stopped in.

export const LAST_STEP = 12;
/** How long each still is held, counted from when it is on screen. */
export const STILL_MS = 2500;

type Hands = {
  /** Puts a step's picture and its mark in the list on screen. */
  show(step: number): void;
  /** Fetches a step's picture ahead of being shown. */
  fetch(step: number): void;
  /** The play has stopped, by a press or at its end. */
  stopped(step: number): void;
  /** The label the control reads now, a key of the copy's controls. */
  label(key: "play_steps" | "pause_steps" | "resume_steps" | "replay_steps"): void;
};

export class StepPlayer {
  private mode: "idle" | "playing" | "paused" = "idle";
  private step = LAST_STEP;
  private timer = 0;
  private since = 0;
  private left = STILL_MS;
  private waiting = false;
  /** The press that paused it was on the control, which must not then play it. */
  private spent = false;

  constructor(private hands: Hands) {
    document.addEventListener("pointerdown", this.reach, true);
    document.addEventListener("keydown", this.reach, true);
  }

  get playing() { return this.mode === "playing"; }

  private reach = (event: Event) => {
    this.spent = false;
    if (this.mode !== "playing") return;
    this.spent = !!(event.target as Element | null)?.closest?.("[data-play-steps]");
    this.pause();
  };

  /** The control was pressed. */
  press() {
    if (this.spent) { this.spent = false; return; }
    if (this.mode === "playing") return this.pause();
    if (this.mode === "paused") {
      this.mode = "playing";
      this.hands.label("pause_steps");
      return this.hold(this.left);
    }
    this.mode = "playing";
    this.hands.label("pause_steps");
    this.go(1);
  }

  /** Stands paused in a step that another player had come to, to be carried on
   * from. Its picture is on its way. */
  stand(step: number) {
    clearTimeout(this.timer);
    this.step = step;
    this.waiting = true;
    this.left = STILL_MS;
    this.mode = "paused";
    this.hands.label("resume_steps");
  }

  /** The step it is in while it plays or is paused, or null. */
  get at() { return this.mode === "idle" ? null : this.step; }

  private pause() {
    clearTimeout(this.timer);
    if (!this.waiting) this.left = Math.max(0, this.left - (performance.now() - this.since));
    this.mode = "paused";
    this.hands.label("resume_steps");
    this.hands.stopped(this.step);
  }

  private go(step: number) {
    this.step = step;
    this.waiting = true;
    this.left = STILL_MS;
    this.hands.show(step);
  }

  /** The stage has settled on the picture asked for. */
  settled() {
    if (!this.waiting) return;
    this.waiting = false;
    if (this.step < LAST_STEP) this.hands.fetch(this.step + 1);
    if (this.mode === "playing") this.hold(this.left);
  }

  private hold(ms: number) {
    this.left = ms;
    this.since = performance.now();
    clearTimeout(this.timer);
    if (this.waiting) return;
    if (this.step === LAST_STEP) return this.end();
    this.timer = window.setTimeout(() => this.go(this.step + 1), ms);
  }

  private end() {
    this.mode = "idle";
    this.hands.label("replay_steps");
    this.hands.stopped(this.step);
  }

  /** The visitor went to a step, or to another place, by themselves. */
  leave() {
    clearTimeout(this.timer);
    this.waiting = false;
    if (this.mode !== "idle") this.hands.label("play_steps");
    this.mode = "idle";
  }
}
