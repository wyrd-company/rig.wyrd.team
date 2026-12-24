// What a view is to the tour. Each view has a module here that says what is its
// own: where its words stand, the step it lights, the stop whose callouts it
// shows and how it draws its marks. The tour does what every view shares.

import type { FramesData } from "../frames-stage.ts";
import type { Pin } from "./markers.ts";

export type RigData = {
  build: string;
  parts: Record<string, { name: string; level: string; kind: string; on: string | null; address: string }>;
  places: Record<string, { address: string; callouts: { part: string; text: string; phoneText?: string; line: string; address: string }[] }>;
  wires: Record<string, { name: string; address: string; steps: string[] }>;
  states: Record<string, string>;
  controls: Record<string, string>;
} & Partial<FramesData>;

export type View = {
  /** What the panel's Close says, a key of the copy's controls. Null where the
   * words stand in the page's own column and no panel opens. */
  close: "close_plate" | "close_panel" | "close_manifest" | null;
  /** The step lit in its words. */
  step: number | null;
  /** The stop whose callouts it shows, as the data file's places name it. */
  stop: string | null;
  /** How it draws the marks of its picture. Null where its picture has none. */
  pin: Pin | null;
};
