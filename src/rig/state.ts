// Where the visitor is, and the one function that changes it, as
// docs/technical-designs/the-scene.yml, `state`, describes both. The address
// and the scroll position are read into events; nothing else is state.

import type { Place } from "./routes.ts";

export type State = {
  place: Place;
  /** How far the view is turned, in radians. The stage holds it to its arc. */
  yaw: number;
  /** The idle night walk. False when stood still. */
  walking: boolean;
  reducedMotion: boolean;
};

export type TourEvent =
  /** The visitor has chosen a place, or scrolled to one. */
  | { type: "go"; place: Place }
  /** They have turned the view, or brought it back with 0. */
  | { type: "turn"; yaw: number }
  /** The Rig walks on into the night. */
  | { type: "walk" }
  | { type: "stand-still" }
  /** They have typed in the manifest's filter. */
  | { type: "filter"; filter: string }
  /** They have asked their system for reduced motion, or taken it back. */
  | { type: "reduced-motion"; reduced: boolean };

/** The only code that changes the state. An event that changes nothing gives
 * the same state back. A place is a new choice where it is another object, so
 * going to the place that is shown brings a turned view back. */
export function reduce(state: State, event: TourEvent): State {
  const { place } = state;
  switch (event.type) {
    case "go":
      return event.place === place ? state : { ...state, place: event.place, yaw: 0, walking: false };
    case "turn":
      return event.yaw === state.yaw ? state : { ...state, yaw: event.yaw };
    case "walk":
      // Only the ground has the walk, and nobody who has asked for less motion.
      return state.walking || state.reducedMotion || place.at !== "climb" || Math.round(place.station) !== 0
        ? state : { ...state, walking: true };
    case "stand-still":
      return state.walking ? { ...state, walking: false } : state;
    case "filter":
      return place.at !== "manifest" || place.filter === event.filter
        ? state : { ...state, place: { ...place, filter: event.filter } };
    case "reduced-motion":
      return event.reduced === state.reducedMotion
        ? state : { ...state, reducedMotion: event.reduced, walking: state.walking && !event.reduced };
  }
}
