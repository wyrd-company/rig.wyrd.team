import type { Mesh, Object3D, Vector3 } from "three";
import type { Kind } from "../rig/kinds.ts";
import type { Box, Fix, FrameSet } from "../rig/frame-fit.ts";

export type Part = {
  slug: string;
  name: string;
  level: string;
  kind: Kind;
  on?: string | null;
  also_on?: string[];
  on_unknown?: string;
};
export type PartsList = Record<string, Omit<Part, "slug">>;
/** The workspace on the hook. `{ step: 12 }` is rest: closed, and running. */
export type Container = {
  /** 1 to 12. k is step k complete, and k - 0.4 is step k six tenths done. */
  step: number;
  /** How far a push has gone from the NATS unit to Dagu, 0 to 1. Past 1 it has arrived, and only Dagu's wheel goes on turning. */
  push?: number;
  /** The buttons lit in step 10, two at most, counted 0 to 11 in reading order. */
  keypad?: number[];
  /** Claude, Codex, Antigravity, Pi. Left out, all four are on once step 11 is complete. */
  agents?: [boolean, boolean, boolean, boolean];
  /** Draws the push as arrows and lit lamps, for a picture. */
  still?: boolean;
};
export type Pose = {
  set: FrameSet;
  camera: string | { from: string; to: string; t: number };
  yaw: number;
  focus:
    | { level: string }
    | { parts: (string | { part: string; joint: string })[] }
    | { wire: string; step: number | null }
    | null;
  ground: "dusk" | "blueprint" | "night";
  container: Container;
  pulse: number | null;
  apart: number;
  stride: number;
};
export type BuildContext = {
  part: Part;
  frame: Object3D;
  siblings: Part[];
  paint: Record<string, string>;
  markPlate: typeof import("../proof/engraving.js").markPlate;
  joint(name: string, node: Object3D, offset?: Vector3): void;
  onPose(apply: (pose: Pose) => void): void;
};
export type FittingRef = { at: string; fitting: string };
export type Body = {
  /** Body this one is fixed to in the scene. Overrides the parts list's `on` for support styling and shadows. */
  fixedTo?: string;
  // A body-local point, or the origin of a joint registered during build.
  anchor: Vector3 | string;
  fittings: Record<string, Vector3 | string | FittingRef>;
  // Each key names a unit-length Z segment registered with joint(name, mesh).
  spans?: Record<string, [from: FittingRef, to: FittingRef]>;
  build(ctx: BuildContext): Object3D[] | void;
  shadow?(ctx: BuildContext): Object3D[] | void;
};
export type Instance = {
  part: Part;
  body: Body;
  id: number;
  frame: Object3D;
  joints: Map<string, Object3D>;
  carrier: Instance | null;
  primary(slug: string): Instance | null;
};
export type Placement = (ctx: {
  frame: Object3D;
  part: Part;
  carrier: Instance | null;
  siblings: Part[];
  index: number;
  count: number;
}) => void;
export type Waypoint =
  // `lights` marks a run that starts inside the container, where the pulse appears again.
  | { at: string; fitting: string; offset?: [number, number, number]; lights?: boolean }
  | { through: Vector3 | [number, number, number] }
  | { ground: string }
  | { open: string; fitting?: string };
export type Route = {
  cables: Waypoint[][];
  // Cable and waypoint numbers, step numbers and cabin all start at one.
  // A step inside the container that no cable reaches names its fitting instead.
  steps: ([number, number] | { at: string; fitting: string; reached: "inside" })[];
  cabin: number;
};
type Coordinates = [number, number, number];
export type Camera = {
  eye: Coordinates;
  target: Coordinates;
  fov: number;
  far?: number;
  width: number;
  focal: [number, number];
};
export type View = Record<FrameSet, Camera>;
export type Installer = (api: {
  include(matches: (part: Part) => boolean): void;
  defineBody(slug: string, body: Body): void;
  defineDefault(kind: Kind, body: Body): void;
  definePlacement(kind: Kind, rule: Placement): void;
  placePart(slug: string, rule: Placement): void;
  placeUntilCarried(slug: string, rule: Placement): void;
  defineView(name: string, view: View): void;
  defineRoute(name: string, route: Route): void;
  definePoint(name: string, point: Vector3 | Coordinates): void;
}) => void;
export type FrameStats = {
  calls: number;
  triangles: number;
  lines: number;
  width: number;
  height: number;
  dpr: number;
};
export interface SceneStage {
  readonly kind: "live";
  readonly focal: [number, number] | undefined;
  readonly gpu: string;
  /** Pass seconds since the focus changed to sample the shadow transition at a specific time.
   * `measurePulse` is handed the pulse's clock for the picture being drawn, and gives the pulse's place in it. */
  drawPose(pose: Pose, elapsedSeconds?: number, measurePulse?: (clock: (seconds: number) => number) => number): FrameStats;
  where(partOrStep: string): Fix | null;
  fixAll(): Record<string, Fix>;
  partAt(x: number, y: number): string | null;
  /** Where the next picture stands in a canvas of the same size. */
  frame(box: Box): void;
  /** `cap` is the most the drawing buffer holds, in megapixels. `redraw` false leaves the new buffer for the next picture. */
  resize(box: Box, cap?: number | null, redraw?: boolean): { width: number; height: number; deviceDpr: number; capped: boolean };
  readonly samples: number;
  sampleIndex(points: { x: number; y: number }[], frame: FrameStats): Promise<number[]>;
  dispose(): void;
}

// Test-only declarations in levels/*/*.solids.js. A named piece resolves
// through a body joint. A selector locates existing, unlabelled paint.
export type SolidThing = {
  body: string;
  on?: string;
  piece?: string;
  pick?: (instance: Instance) => Object3D[];
};
type Space = { bottom: Vector3; height: number } & (
  | { kind: "box"; width: number; depth: number; yaw: number }
  | { kind: "cylinder"; radius: number }
);
export type SolidCase = { id: string } & (
  | { kind: "apart"; a: SolidThing; b: SolidThing; gap?: number }
  | { kind: "meets"; a: SolidThing; b: SolidThing; joint: () => { at: Vector3; direction: Vector3; through?: Mesh } }
  | { kind: "bears"; a: SolidThing; b: SolidThing }
  | { kind: "clear"; body: string; space: () => Space; allow: SolidThing[] }
);
export type SolidInstaller = (context: {
  /** 1 to 11 for the container's steps, and 0 at rest, where it is at step 12. */
  step: number;
  instance: (slug: string, on?: string) => Instance;
  /** Every part in the scene. */
  slugs: string[];
}) => SolidCase[];
