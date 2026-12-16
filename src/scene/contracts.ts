import type { Object3D, Vector3 } from "three";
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
export type Pose = {
  set: FrameSet;
  camera: string | { from: string; to: string; t: number };
  yaw: number;
  focus:
    | { level: string }
    | { parts: string[] }
    | { wire: string; step: number | null }
    | null;
  ground: "dusk" | "blueprint" | "night";
  cabin: number;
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
  | { at: string; fitting: string; offset?: [number, number, number] }
  | { through: Vector3 | [number, number, number] }
  | { ground: string }
  | { open: string; fitting?: string };
export type Route = {
  cables: Waypoint[][];
  // Cable and waypoint numbers, step numbers and cabin all start at one.
  steps: [number, number][];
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
  drawPose(pose: Pose): FrameStats;
  where(partOrStep: string): Fix | null;
  fixAll(): Record<string, Fix>;
  partAt(x: number, y: number): string | null;
  resize(box: Box, cap?: number | null): { width: number; height: number; deviceDpr: number; capped: boolean };
  readonly samples: number;
  sampleIndex(points: { x: number; y: number }[], frame: FrameStats): Promise<number[]>;
  dispose(): void;
}
