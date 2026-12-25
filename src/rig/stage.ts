// The stage interface of the-scene.yml, and the spike's two stand-ins behind
// it: a picture-only stage (the frames stage) and one that holds a real
// WebGL 2 context and draws a flat colour over the picture (the live stage).
// Neither draws the Rig; both answer `where()` from the same definition.

import type { Place } from "./routes.ts";
import type { State } from "./state.ts";
import type { Fitted } from "./frame-fit.ts";
import type { Stages } from "./host.ts";
import { addressFromPlace, frameOf } from "./routes.ts";

// The site's stages are src/rig/frames-stage.ts and src/scene/live/. The two
// stand-ins here are the navigation spike's, under /spike. The site imports
// the types alone, so that it does not fetch them.
import { spotsFor } from "./where-table.ts";

export type { State };
export type Fix = { x: number; y: number; seen: "seen" | "covered" | "off"; edge: [number, number] | null };
export type Box = { width: number; height: number; clear: { top: number; right: number; bottom: number; left: number } };

/** What the picture has come to. The two are kept apart, as `the-stage` says:
 * a picture can have arrived and never settle. */
export type Shown = {
  /** The visitor is where they were going: names may stand on the parts. */
  arrived: boolean;
  /** The next picture would be the same as this one. */
  settled: boolean;
  /** A picture could not be shown: the stage stays veiled. */
  failed?: boolean;
};

/** The workspace container's twelve steps, played by the stage itself. */
export interface Sequence {
  readonly step: number;
  readonly mode: "held" | "playing" | "paused" | "standing";
  /** What the one control does next, a key of the copy's controls. */
  readonly control: "play_steps" | "pause_steps" | "resume_steps" | "replay_steps" | null;
  press(): void;
  pause(): void;
  /** The page is about to put this place in the state, to record the step the
   * sequence has stopped in. Any other place is a choice of the visitor's. */
  recorded(place: Place): void;
}

export interface Stage {
  readonly kind: "live" | "frames";
  readonly set: "desk" | "phone";
  ready: Promise<void>;
  show(state: State, dtSeconds: number): Shown;
  /** Called when the visitor arrives, or a picture has failed. */
  onsettle: (() => void) | null;
  where(part: string): Fix | null;
  partAt(x: number, y: number): string | null;
  resize(box: Box): void;
  dispose(): void;
  /** Where the picture stands in the box, where the stage shows one. */
  clearArea?(): Fitted;
  /** Fetches the picture of a place that is about to be shown. */
  prefetch?(place: Place): void;
  /** Left out where the stage plays no sequence, and shows a step's picture. */
  readonly container?: Sequence;
  /** What the page's control does with that sequence. It comes with the stage, so
   * that it is there as soon as the stage is, and a phone does not fetch it. */
  readonly steps?: typeof import("./views/sequence.ts").sequence;
}

/** What a name needs of a stage to stand on its part. */
export type Seen = Pick<Stage, "where">;

/** One definition of where a part is, shared by both stages: the picture
 * covers the box, and a spot outside the clear area is off, with the point on
 * the clear area's edge toward it. */
export function fixFor(spot: [number, number], picture: { width: number; height: number }, box: Box): Fix {
  const scale = Math.max(box.width / picture.width, box.height / picture.height);
  const x = (box.width - picture.width * scale) / 2 + spot[0] * picture.width * scale;
  const y = (box.height - picture.height * scale) / 2 + spot[1] * picture.height * scale;
  const { top, right, bottom, left } = box.clear;
  const inside = x >= left && x <= box.width - right && y >= top && y <= box.height - bottom;
  if (inside) return { x, y, seen: "seen", edge: null };
  const ex = Math.min(Math.max(x, left), box.width - right);
  const ey = Math.min(Math.max(y, top), box.height - bottom);
  return { x, y, seen: "off", edge: [ex, ey] };
}

/** The frames stage: the place's picture and nothing else. */
export class PictureStage implements Stage {
  readonly kind: "live" | "frames" = "frames";
  readonly root: HTMLDivElement;
  protected img: HTMLImageElement;
  protected box: Box = { width: 0, height: 0, clear: { top: 0, right: 0, bottom: 0, left: 0 } };
  protected key = "";
  protected parts: string[] = [];
  ready: Promise<void> = Promise.resolve();
  onsettle: (() => void) | null = null;

  constructor(container: HTMLElement, readonly set: "desk" | "phone") {
    this.root = document.createElement("div");
    this.root.className = "stage";
    this.root.dataset.stage = this.kind;
    this.img = document.createElement("img");
    this.img.alt = "";
    this.img.width = 1600;
    this.img.height = 900;
    this.root.append(this.img);
    container.append(this.root);
  }

  /** The parts the present place shows, for the spread rule. */
  setParts(parts: string[]) {
    this.parts = parts;
  }

  show(state: State) {
    const frame = frameOf(addressFromPlace(state.place));
    this.key = frame.key;
    if (!this.img.src.endsWith(frame.src)) {
      this.img.src = frame.src;
      this.ready = this.img.decode().catch(() => {});
    }
    // The stand-in has nothing to wait for: its callouts show at once.
    return { arrived: true, settled: true };
  }

  where(part: string): Fix | null {
    const spot = spotsFor(this.key, this.parts)[part];
    return spot ? fixFor(spot, { width: 1600, height: 900 }, this.box) : null;
  }

  partAt(): string | null {
    return null; // the frames stage does no hit-testing, as `frames` says
  }

  resize(box: Box) {
    this.box = box;
  }

  dispose() {
    this.root.remove();
  }
}

/** The live stand-in: a real WebGL 2 context that clears to a flat colour
 * over the picture. Throws when the browser refuses the context. */
export class FlatGlStage extends PictureStage {
  override readonly kind = "live" as const;
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private onLost: (e: Event) => void;

  constructor(container: HTMLElement, lost: () => void) {
    super(container, "desk");
    this.root.dataset.stage = "live";
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
    if (!gl) {
      this.root.remove();
      throw new Error("WebGL 2 refused");
    }
    this.gl = gl;
    this.onLost = (e) => {
      e.preventDefault();
      lost();
    };
    this.canvas.addEventListener("webglcontextlost", this.onLost);
    this.root.append(this.canvas);
  }

  /** The context, for a test that asks to lose it. */
  get context() {
    return this.gl;
  }

  override show(state: State) {
    const result = super.show(state);
    const gl = this.gl;
    if (!gl.isContextLost()) {
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0.99, 0.86, 0.68, 0.18); // dusk haze, flat
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    return result;
  }

  override resize(box: Box) {
    super.resize(box);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(box.width * ratio));
    this.canvas.height = Math.max(1, Math.round(box.height * ratio));
  }

  override dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    super.dispose();
  }
}

/** What the spike's host makes its stages with. */
export const standIns: Stages = {
  frames: (container, set) => new PictureStage(container, set),
  live: (container, box, _drew, lost) => {
    const stage = new FlatGlStage(container, lost);
    stage.resize(box);
    return { stage };
  },
};
