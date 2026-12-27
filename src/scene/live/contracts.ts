import type { Stage, State } from "../../rig/stage.ts";
import type { Place } from "../../rig/routes.ts";
import type { Keeps } from "../../rig/slide.ts";
import type { Box, Fix, FrameSet } from "../../rig/frame-fit.ts";
import type { FrameStats, PartsList, Pose, SceneStage } from "../contracts.ts";

/** How fast the camera flies, in seconds, and its curve, a key of `curves`. */
export type Pace = { shortest: number; longest: number; curve: string };

/** What the installers of src/scene/ define, as the registry holds it. */
type Definitions = ReturnType<typeof import("../registry.js").definitions>;

export type LiveOptions = {
  /** `createScene` and `scene` of src/scene/index.js. */
  createScene(canvas: HTMLCanvasElement, parts: PartsList, scene: Definitions): SceneStage;
  scene: Definitions;
  viewOf(place: Place, set: FrameSet): string;
  kept?(place: Place): Keeps | null;
  setFor?(box: Box): FrameSet;
  pace?(): Pace;
  covers?(open: boolean): number;
  inPage?: boolean;
};

/** The `Stage` of docs/technical-designs/the-scene.yml, drawn live. */
export interface LiveStage extends Stage {
  readonly kind: "live";
  /** Moves the picture on by `dtSeconds`, from the last picture or the
   * visitor's last choice, and draws it. `sinceDrawn` is the time between the
   * two pictures, or null where none came just before. */
  show(state: State, dtSeconds: number, sinceDrawn?: number | null): { arrived: boolean; settled: boolean; stats: FrameStats };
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

  /** Where the name painted under a tool is, or under a landmark's plate, on the
   * rack the view is of: its middle, its size, and how far it is from the
   * camera in metres. Null for a part that hangs on no rack in view. */
  painted(part: string): (Fix & { away: number; width: number; height: number }) | null;
  /** Goes up in a turn each time a name that was asked for is covered, or seen
   * again: then the names are to be laid out anew, though nothing moved. */
  readonly covered: number;

  /** The view the picture is at, or on its way to. */
  readonly view: string;
  readonly flying: boolean;
  /** With reduced motion, whether the place that was last taken in is a cut that the
   * stage fades by itself, so that the page has not to. */
  readonly fades: boolean;
  /** The turn the view is at, or on its way to, for the state's `yaw`. */
  readonly yaw: number;
  /** Whether the picture is away from its authored view now. */
  readonly turned: boolean;
  /** The turn of the picture on screen. */
  readonly angle: number;
  /** Turns the view as one press of the left arrow, -1, or the right one, 1,
   * does, for a page that has the keys. `onturn` says where it goes. False
   * where it cannot be turned now. */
  turnStep(side: -1 | 1): boolean;
  /** Of the pose last drawn, what the page shows of it. The rest is not a
   * `Pose`: it leaves out what the scene fills in, and its camera can be an
   * orbit that no view names. */
  readonly pose: Pick<Pose, "container"> | null;
  /** The climb by scroll, for a page whose scrolling it is. Neither is a choice, and
   * nothing flies for them. */
  readonly climb: {
    /** The page is at this place, in stops from the ground with a fraction between two.
     * The camera goes after it, from a flight under way as from a stop. Nothing where a
     * place beside the climb is shown. False where the picture stays as it is. */
    to(station: number): boolean;
    /** The page is about to put this place in the state, as the stop it is nearest to
     * now. Any other place is a choice of the visitor's. With reduced motion the picture is
     * of the stop that `to` was given, which can come after the state's: until then nobody
     * has arrived. */
    passes(place: Place): void;
  };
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
    /** The page is about to put this place in the state, to record the step the
     * sequence has stopped in. Any other place is a choice of the visitor's, and
     * a step of theirs is held at its end. */
    recorded(place: Place): void;
    /** Plays one step, while another is the view. A state whose place is a step
     * holds it at its end, but for the next one to name this step, which is only
     * its name. */
    pick(step: number): void;
  };
  /** The pulse of the wire in view. It goes to the step that the place names and
   * rests there. Where the place names none it runs once from the first step to
   * the last, as the picture comes to rest. */
  readonly wire: {
    /** The step it has come to, or was sent to. Null before it sets off, and
     * where no wire is traced. */
    readonly step: number | null;
    /** The visitor has come back to this place, now or as the state next names
     * it. Nothing runs, and the pulse stands at its step, or at the last. */
    rest(place: Place): void;
  };
}
