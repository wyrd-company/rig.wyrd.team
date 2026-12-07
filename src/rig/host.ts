// The stage host: the one object that creates a stage, replaces it, and
// knows which is running. It follows the table in the-scene.yml, `the-host`.
//
// The site runs the frames stage at every width (this slice mounts no live
// scene): a phone gets the phone set and a wider window the desk set, as a
// desktop without WebGL would. The navigation spike, under /spike, keeps its
// stand-ins: the live stand-in where WebGL 2 is given, else pictures.

import type { Stage, State, Box } from "./stage.ts";
import { PictureStage, FlatGlStage } from "./stage.ts";
import type { FrameSet } from "./frame-fit.ts";

export type Choice = "reading" | "frames-phone" | "live" | "frames-desk";
export type Mode = "frames" | "spike";

const READING = "(orientation: landscape) and (max-height: 500px)";
const PHONE = "(max-width: 700px)";

export class StageHost {
  stage: Stage | null = null;
  choice: Choice | null = null;
  /** How many stages have been created, so a replacement can be observed. */
  created = 0;
  /** Set when the live stage was refused or lost; it returns on the next load. */
  private liveGone = false;
  private queries = [matchMedia(READING), matchMedia(PHONE)];
  private observer: ResizeObserver;
  /** Called whenever the stage is laid out again, so the tour can move its tags. */
  onLayout: (sheetMoving: boolean) => void = () => {};
  /** Called when the stage settles: its picture swapped in, or failed. */
  onSettle: () => void = () => {};

  constructor(
    private container: HTMLElement,
    private state: () => State,
    private changed: (choice: Choice, why: "start" | "window" | "refused" | "lost" | "asked") => void,
    private mode: Mode = "spike",
    private makeFrames: ((container: HTMLElement, set: FrameSet) => Stage) | null = null,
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

  start() {
    for (const q of this.queries) q.addEventListener("change", () => this.evaluate("window"));
    this.evaluate("start");
  }

  /** Also lays out again when this element changes size: the sheet. */
  watch(el: Element) {
    this.observer.observe(el);
  }

  private want(): Choice {
    if (this.queries[0].matches) return "reading";
    if (this.queries[1].matches) return "frames-phone";
    if (this.mode === "frames") return "frames-desk";
    return this.liveGone ? "frames-desk" : "live";
  }

  /** Re-evaluates the table, and replaces the stage when the answer changed,
   * or when asked to (`force`), as a test of replacement does. */
  evaluate(why: "start" | "window" | "refused" | "lost" | "asked", force = false) {
    let choice = this.want();
    if (choice === this.choice && !force) return;
    this.stage?.dispose();
    this.stage = null;
    if (choice === "live") {
      try {
        this.stage = new FlatGlStage(this.container, () => this.lost());
      } catch {
        this.liveGone = true;
        why = "refused";
        choice = "frames-desk";
      }
    }
    if (choice === "frames-desk" || choice === "frames-phone") {
      const set: FrameSet = choice === "frames-phone" ? "phone" : "desk";
      this.stage = this.makeFrames ? this.makeFrames(this.container, set) : new PictureStage(this.container, set);
    }
    if (this.stage) {
      this.created += 1;
      this.stage.onsettle = () => this.onSettle();
    }
    this.choice = choice;
    this.resize();
    this.changed(choice, why);
  }

  /** A lost context is not waited for: the frames stage takes over. */
  private lost() {
    this.liveGone = true;
    this.evaluate("lost");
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
    if (this.mode === "frames") {
      const panel = document.querySelector<HTMLElement>(".panel:not([hidden])");
      if (panel) {
        const p = panel.getBoundingClientRect();
        const top = r.top + window.scrollY;
        if (p.top > 0 && p.left <= r.left + 1) clear.bottom = Math.max(0, Math.min(r.height, top + r.height - p.top));
        else if (p.left > r.left) clear.right = Math.max(0, Math.min(r.width, r.right - p.left));
      }
    }
    return { width: r.width, height: r.height, clear };
  }

  resize(sheetMoving = false) {
    this.stage?.resize(this.box());
    this.stage?.show(this.state(), 0);
    this.onLayout(sheetMoving);
  }
}
