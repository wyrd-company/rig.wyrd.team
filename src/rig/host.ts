// The stage host: the one object that creates a stage, replaces it, and
// knows which is running. It follows the table in the-scene.yml, `the-host`:
// a phone on its side reads, a phone has the frames' phone set, and a wider
// window has the live stage where the browser can draw it and the frames'
// desk set where it cannot, or where its visitor saves data: desk-start.ts, which
// a phone never fetches. The navigation spike, under /spike, has the same table
// and stand-ins for both stages.

import type { Stage, State, Shown, Box } from "./stage.ts";
import { fit } from "./frame-fit.ts";
import type { Fitted, FrameSet } from "./frame-fit.ts";
import { savesData } from "./frames-stage.ts";
import type { deskStart } from "./desk-start.ts";

export type Choice = "reading" | "frames-phone" | "live" | "frames-desk";
export type Why = "start" | "window" | "refused" | "lost" | "saving" | "asked";

/** A stage, and what asks it for pictures where it draws more than one. */
export type Running = {
  stage: Stage;
  loop?: { wake(): void; change(): void; readonly arrived: boolean };
  /** Shows the stage, which was made out of sight. */
  appear?(): void;
};
export type Stages = {
  frames(container: HTMLElement, set: FrameSet): Stage;
  /** Fetches what makes the frames' desk set, with what only a desk has. The
   * stand-ins have nothing of their own there. */
  desk?(): Promise<(container: HTMLElement) => Stage>;
  /** Throws where the browser cannot draw it. The page's own picture stands in
   * its place until it appears, laid out in `box`. `lost` is called if its
   * context goes later, and `drew` after each picture. Once `unwanted` is
   * aborted another stage runs, and this one need not be built. */
  live(container: HTMLElement, box: Box, drew: () => void, lost: () => void, unwanted: AbortSignal): Running | Promise<Running>;
};

const READING = "(orientation: landscape) and (max-height: 500px)";
const PHONE = "(max-width: 700px)";
/** The desk set's picture. The live stage fits its view as that is fitted. */
const DESK = { width: 1920, height: 1200, focal: [0.5, 0.5] as [number, number] };

export class StageHost {
  stage: Stage | null = null;
  choice: Choice | null = null;
  /** How many stages have been created, so a replacement can be observed. */
  created = 0;
  private loop: Running["loop"] | null = null;
  private shown: Shown = { arrived: false, settled: false };
  /** The box the stage has. */
  private given = "";
  /** Aborted as another stage is asked for: the live one can be long in coming. */
  private asked = new AbortController();
  /** Called when a stage is there, or there is to be none. */
  private started = () => {};
  /** What the window asks for. What a desk gets is desk-start.ts's to say. */
  private wanted: "reading" | "phone" | "desk" | null = null;
  private desk: ReturnType<typeof deskStart> | null = null;
  /** Set where the first stage could not start: there is to be none. */
  private over = false;
  private queries = [matchMedia(READING), matchMedia(PHONE)];
  private observer: ResizeObserver;
  /** Called whenever the stage is laid out again, so the tour can move its tags. */
  onLayout: (sheetMoving: boolean) => void = () => {};
  /** Called when the visitor arrives, or a picture has failed. */
  onArrive: () => void = () => {};
  /** Called after each picture the live stage draws. */
  onPicture: () => void = () => {};

  constructor(
    private container: HTMLElement,
    private state: () => State,
    private changed: (choice: Choice, why: Why) => void,
    private stages: Stages,
    /** Whether the picture is one to be seen whole, and not to fill its area. */
    private whole: () => boolean = () => false,
  ) {
    let width = innerWidth, height = innerHeight;
    let restTimer = 0;
    const freshWhenIdle = () => {
      clearTimeout(restTimer);
      restTimer = window.setTimeout(() => this.resize(), 120);
    };
    // A viewport resize can leave a max-width frame at the same size.
    // Let the media queries replace its stage and ResizeObserver measure
    // its box before refreshing any names left over from sheet motion.
    window.addEventListener("resize", freshWhenIdle);
    this.observer = new ResizeObserver(entries => {
      clearTimeout(restTimer);
      const sheetMoving = width === innerWidth && height === innerHeight
        && entries.every(entry => entry.target !== container);
      width = innerWidth;
      height = innerHeight;
      this.resize(sheetMoving);
      if (sheetMoving) freshWhenIdle();
    });
    this.observer.observe(container);
  }

  /** Resolves when the first stage is there, or there is to be none. */
  start() {
    for (const q of this.queries) q.addEventListener("change", () => void this.evaluate("window"));
    // The stage asked for first may no longer be wanted when it comes.
    return new Promise<void>((resolve) => {
      this.started = resolve;
      void this.evaluate("start");
    });
  }

  /** Also lays out again when this element changes size: the sheet. */
  watch(el: Element) {
    this.observer.observe(el);
  }

  /** Re-evaluates the table, and replaces the stage when the answer changed,
   * or when asked to (`force`), as a test of replacement does. */
  async evaluate(why: Why, force = false): Promise<void> {
    const wanted = this.queries[0].matches ? "reading" : this.queries[1].matches ? "phone" : "desk";
    if (this.over || (wanted === this.wanted && !force)) return;
    this.wanted = wanted;
    this.asked.abort();
    const { signal } = (this.asked = new AbortController());
    this.stage?.dispose();
    this.stage = this.loop = null;
    this.shown = { arrived: false, settled: false };
    this.given = "";
    let next: Running | null = null;
    if (wanted === "desk") {
      this.choice = "live";
      let started, said = why === "start";
      // The page's own picture shows the place where a stage is waited for.
      const waits = () => {
        if (!said) this.changed("live", why);
        said = true;
      };
      try {
        if (!this.desk) {
          waits();
          const { deskStart } = await import("./desk-start.ts");
          // The window can be a phone's by now, which is not to start any of it.
          if (signal.aborted) return;
          this.desk = deskStart(this.stages, this.container, savesData(), {
            box: () => this.box(), drew: () => this.onPicture(), lost: () => void this.evaluate("lost", true),
          });
        }
        // A stop's words are under its picture. The others are in a plate.
        started = await this.desk(why, !this.created, this.state().place.at === "climb", waits, signal);
      } catch (error) {
        console.warn("The Rig could not start.", error);
        if (signal.aborted) return;
        // Nobody can say whether the page is being read. One that has had no stage
        // stays as it is until it is loaded anew, whatever becomes of its window.
        this.over = !this.created;
        return void dispatchEvent(new Event("rig:failed"));
      }
      if (!started) return;
      ({ choice: this.choice, why, next, given: this.given } = started);
    } else {
      this.choice = wanted === "phone" ? "frames-phone" : "reading";
      if (wanted === "phone") next = { stage: this.stages.frames(this.container, "phone") };
    }
    if (next) {
      this.stage = next.stage;
      this.loop = next.loop ?? null;
      next.appear?.();
      this.created += 1;
      this.stage.onsettle = () => {
        this.show();
        this.onArrive();
      };
    }
    this.resize();
    this.changed(this.choice, why);
    this.started();
  }

  /** What the picture on screen has come to. */
  get picture(): Pick<Shown, "arrived" | "failed"> {
    return this.loop ?? this.shown;
  }

  /** Where the picture stands in its box, and the edges of what is clear. */
  get area(): Fitted {
    return this.stage?.clearArea?.() ?? fit(DESK, this.box());
  }

  /** The stage's box: the frame, less what a sheet or panel covers of it.
   * The clear area is taken with the page at its top, so scrolling the
   * words does not move the picture under them. The box is the frame inside
   * its border, where the picture and its tags are positioned. */
  box(): Box {
    const outer = this.container.getBoundingClientRect();
    const css = getComputedStyle(this.container);
    const [bl, br, bt, bb] = ["Left", "Right", "Top", "Bottom"].map((s) => parseFloat(css.getPropertyValue(`border-${s.toLowerCase()}-width`)) || 0);
    const r = { left: outer.left + bl, right: outer.right - br, top: outer.top + bt, width: outer.width - bl - br, height: outer.height - bt - bb };
    const clear = { top: 0, right: 0, bottom: 0, left: 0 };
    const panel = document.querySelector<HTMLElement>(".panel:not([hidden])");
    if (panel) {
      const p = panel.getBoundingClientRect();
      const top = r.top + window.scrollY;
      if (p.top > 0 && p.left <= r.left + 1) clear.bottom = Math.max(0, Math.min(r.height, top + r.height - p.top));
      else if (p.left > r.left) clear.right = Math.max(0, Math.min(r.width, r.right - p.left));
    }
    // A picture covers its clear area and loses what is over at the sides. One
    // that is to be seen whole is given an area of its own shape, where the style
    // has the page's own picture: below what stands over it.
    const whole = this.whole() && this.choice !== "frames-phone", still = this.container.querySelector(":scope > .still");
    this.container.toggleAttribute("data-whole", whole);
    if (whole) {
      const over = r.height - (r.width - clear.right) * DESK.height / DESK.width;
      if (over > 0) {
        clear.top = still ? still.getBoundingClientRect().top - r.top : over / 2;
        clear.bottom = over - clear.top;
      }
    }
    return { width: r.width, height: r.height, clear };
  }

  /** The state has changed. A flight sets off from what is on the screen. */
  change() {
    if (this.loop) this.loop.change();
    else this.show();
  }

  /** Asks for pictures, after something was done to the stage itself. */
  draw() {
    this.loop?.wake();
  }

  /** A stage with no loop shows the state at once. */
  private show() {
    if (this.stage && !this.loop) this.shown = this.stage.show(this.state(), 0);
  }

  resize(sheetMoving = false) {
    if (this.stage) {
      const box = this.box(), given = JSON.stringify(box);
      if (given !== this.given) {
        this.given = given;
        this.stage.resize(box);
        this.loop?.wake();
      }
      this.show();
    }
    this.onLayout(sheetMoving);
  }
}
