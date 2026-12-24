import type { Stage, State } from "../../rig/stage.ts";
import type { Place } from "../../rig/routes.ts";
import type { Box, Fix, FrameSet } from "../../rig/frame-fit.ts";
import type { FrameStats, PartsList, Pose, Route, SceneStage, View } from "../contracts.ts";

/** How fast the camera flies, in seconds, and its curve, a key of `curves`. */
export type Pace = { shortest: number; longest: number; curve: string };

/** What the live stage asks of src/scene/stage.js beyond `SceneStage`. */
export type Drawing = SceneStage & {
  /** Where the next picture stands in a canvas of the same size. */
  frame(box: Box): void;
  /** `redraw` false leaves the new buffer for the next picture. */
  resize(box: Box, cap: number, redraw: boolean): void;
  /** `measure` is handed the pulse's clock for the picture being drawn. */
  drawPose(pose: Pose, elapsedSeconds?: number, measure?: (clock: (seconds: number) => number) => number): FrameStats;
};

export type LiveOptions = {
  /** `createScene` and `scene` of src/scene/index.js. */
  createScene(canvas: HTMLCanvasElement, parts: PartsList): SceneStage;
  scene: { views: Map<string, View>; routes: Map<string, Route> };
  viewOf(place: Place, set: FrameSet): string;
  setFor?(box: Box): FrameSet;
  pace?(): Pace;
  covers?(open: boolean): number;
};

/** The `Stage` of docs/technical-designs/the-scene.yml, drawn live. */
export interface LiveStage extends Stage {
  readonly kind: "live";
  /** Moves the picture on by `dtSeconds`, from the last picture or the
   * visitor's last choice, and draws it. `sinceDrawn` is the time between the
   * two pictures, or null where none came just before. */
  show(state: State, dtSeconds: number, sinceDrawn?: number | null): { settled: boolean; stats: FrameStats };
  /** Takes in a changed state without drawing, so that a flight sets off from
   * what is on screen now. `show` does it too, as it draws. A place is a new
   * choice where it is another object. True where the picture leaves for
   * another place. */
  take(state: State): boolean;
  /** Draws the state the page opens on and reads the index once, so that
   * neither costs the first move its time. `ready` resolves with it. */
  prepare(state: State): Promise<void>;
  drawPose(pose: Pose): FrameStats;
  fixAll(): Record<string, Fix>;

  /** The view the picture is at, or on its way to. */
  readonly view: string;
  readonly flying: boolean;
  /** The turn the view is at, or on its way to, for the state's `yaw`. */
  readonly yaw: number;
  /** Whether the picture is away from its authored view now. */
  readonly turned: boolean;
  /** The pose last drawn. */
  readonly pose: Pose | null;
  /** The visitor has turned the view on the canvas, or a flight has gone back
   * to a view they had turned. The state's `yaw` is then the stage's. */
  onturn: (() => void) | null;
  /** A press that did not become a drag, with the part under it. */
  onpress: ((part: string | null) => void) | null;
  /** The workspace container's sequence, for the controls beside it. */
  readonly container: {
    readonly step: number;
    readonly mode: "held" | "playing" | "paused" | "standing";
    /** What the one control does next, a key of the copy's controls. */
    readonly control: "play_steps" | "pause_steps" | "resume_steps" | "replay_steps" | null;
    /** Whether there is something for `stand` to hold still. */
    readonly alive: boolean;
    press(): void;
    pause(): void;
    stand(still: boolean): void;
    /** Plays one step, while another is the view. A state whose place is a step
     * holds it at its end. */
    pick(step: number): void;
  };
}
