// Which parts have a close view, in each frame set: the one import through
// which `shotFor` reads the table. docs/technical-designs/frames.yml,
// `a-frame-for-every-address`, makes it the scene's to say: the views module
// under src/scene/views/ exports it, and the parts list does not carry it.
//
// That module does not exist yet. Until it does, this file holds the table
// the proof's scene defines, and nothing else in src/rig holds one. When the
// views module exports its table, this file becomes a re-export of it, in
// the same shape, and nothing that imports it changes.

import type { FrameSet } from "./frame-fit.ts";

/** A part's close view in a set: the part's slug to the shot key. */
export type CloseViews = Record<FrameSet, Record<string, string>>;

/** The proof's close views. The desk set adds the views of leg 02, the
 * planning rack and the masthead; a phone has no close views of legs and
 * racks. The new cabin's close view is the cabin fully open. */
const LANDMARK_VIEWS: Record<string, string> = {
  xolotl: "part-xolotl",
  wyrwood: "part-treeTop",
  "menagerie-crane": "part-crane",
  beholder: "part-beholder",
  boat: "part-boat",
  "deck-horn": "part-deckHorn",
  "seek-light": "part-seek",
  "toha-template": "part-toha",
  "new-cabin": "cabin-step-5",
};

export const CLOSE_VIEWS: CloseViews = {
  phone: LANDMARK_VIEWS,
  desk: {
    ...LANDMARK_VIEWS,
    "leg-02-worker": "leg02",
    "rack-plan-build-release": "rack",
    "skills-repository": "masthead",
  },
};
