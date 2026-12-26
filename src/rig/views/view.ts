// What a view is to the Rig. Each has a module here, which is made once as the
// Rig starts and says what is the view's own: where its words stand, which
// callouts and marks its picture has, and what it does while it is shown. A
// view adds its controls and hears of events from its own module. What every
// view shares is the tour's.

import type { FramesData } from "../frames-stage.ts";
import type { Navigator } from "../navigator.ts";
import type { Place, Routes } from "../routes.ts";
import type { Stage } from "../stage.ts";
import type { State, TourEvent } from "../state.ts";
import type { Fitted } from "../frame-fit.ts";
import type { Layer } from "./layer.ts";
import type { Pin } from "./markers.ts";

export type RigData = {
  build: string;
  parts: Record<string, { name: string; level: string; kind: string; on: string | null; also_on?: string[]; on_unknown?: string }>;
  places: Record<string, {
    address: string; name: string; stack?: string; altitude: string; sentence: string;
    callouts: { part: string; text: string; phoneText?: string; line: string; address: string }[];
  }>;
  wires: Record<string, { name: string; address: string; steps: string[] }>;
  states: Record<string, string>;
  controls: Record<string, string>;
} & Partial<FramesData>;

/** What a module can listen for, and what each tells it. */
export type Events = {
  /** The state has changed. */
  change: void;
  /** Another stage draws the Rig now, or none does. */
  stage: void;
  /** The live stage has drawn a picture. */
  picture: void;
  /** The visitor is where they were going: names stand on the parts. */
  arrive: void;
  /** The visitor pressed the picture, on a part or on none, and the view shown
   * did not take the press. */
  press: string | null;
};

/** The stage as the page has it. A stage that plays the container's steps brings
 * what the page's control does with them, so that it is there as soon as the
 * stage is, and a phone does not fetch it. The stage's own interface leaves it
 * out: the scene knows nothing of the page. */
export type PageStage = Stage & { readonly steps?: typeof import("./sequence.ts").sequence };

/** What a module is handed: the Rig's element. */
export interface Rig {
  readonly data: RigData;
  readonly routes: Routes;
  readonly state: State;
  /** Null on a phone on its side, and while the live stage is fetched. What only
   * the live one has is reached after asking its `kind`. */
  readonly stage: PageStage | null;
  /** The one owner of history and of going to an address. */
  readonly navigator: Navigator;
  /** The words shown for the address, in the page's column or in the panel. */
  readonly words: HTMLElement | null;
  /** Where a control over the picture stands: at its foot, in the middle of what
   * a panel leaves of it, beside those of other views. */
  readonly foot: HTMLElement;
  /** Changes the state, through `reduce`. */
  change(event: TourEvent): void;
  /** Listens until `left` is aborted, or for as long as the page is open. */
  on<What extends keyof Events>(what: What, hear: (told: Events[What]) => void, left?: AbortSignal): void;
  /** Marks a step in the words as the one shown, and no other. */
  light(step: number | null): void;
  /** Shows a control, which has an id, or hides it. The keyboard's focus is kept
   * with it, as focus.ts says, and no view keeps focus by itself. */
  reveal(control: HTMLElement, shown: boolean): void;
  /** Lays the callouts and markers out again. */
  layout(): void;
  /** Asks for pictures, after something was done to the stage itself. */
  draw(): void;
}

export type View = {
  /** What the panel's Close says, a key of the copy's controls. Null where the
   * words stand in the page's own column and no panel opens. */
  close: "close_plate" | "close_panel" | "close_manifest" | null;
  /** How it draws the marks of its picture. Null where its picture has none. */
  pin: Pin | null;
  /** Its picture is seen whole beside the panel, and not cut at the sides. */
  whole?: boolean;
  /** The stop whose callouts it shows, as the data file's places name it. */
  stop?(place: Place): string | null;
  /** The place whose picture it shows, where that is not the place's own: a part
   * that stands in several places is chosen in the view of one of them. */
  pictured?(place: Place): Place;
  /** Lays out names of its own on the picture, once the visitor has arrived. What
   * is not tagged in `layer` here is taken away. */
  names?(layer: Layer, area: Fitted): void;
  /** What it marks, where that is not what the build gave the address. Asked
   * after `names`. */
  marks?(): string[] | undefined;
  /** Its words are on the page: it can add controls to them and to the foot.
   * `left` is aborted as they go, and what it added must go with it. */
  enter?(words: HTMLElement, left: AbortSignal): void;
  /** A press on the picture. True where the view has used it up. */
  press?(part: string | null): boolean;
};

/** Makes a view's module, once. */
export type MakeView = (rig: Rig) => View;

/** The step a place names, or null. */
export const stepIn = (place: Place) => ("step" in place ? place.step : null);

/** What the build gave a place in a set: its picture, the marks in it, and
 * which of them is filled. */
export function shotOf({ shots }: RigData, routes: Routes, place: Place) {
  // The table is keyed by the site's addresses, at the root.
  const key = routes.addressFromPlace(place).slice(routes.base.length);
  return shots?.[key] ?? shots?.[key.split("#")[0]] ?? null;
}
