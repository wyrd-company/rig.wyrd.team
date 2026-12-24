import type { FrameSet } from "../../rig/frame-fit.ts";

export type CloseViews = Record<FrameSet, Record<string, string>>;

const shared = {
  xolotl: "part-xolotl",
  wyrwood: "part-treeTop",
  "menagerie-crane": "part-crane",
  beholder: "part-beholder",
  boat: "part-boat",
  "deck-horn": "part-deckHorn",
  "seek-light": "part-seek",
  "toha-template": "part-toha",
  "new-cabin": "container-step-12",
};

export const CLOSE_VIEWS: CloseViews = {
  phone: shared,
  desk: {
    ...shared,
    "leg-01-infra": "leg01",
    "leg-02-worker": "leg02",
    "leg-03-postgres": "leg03",
    "leg-04-menagerie": "leg04",
    "leg-05-workstation": "leg05",
    "rack-plan-build-release": "rack",
    "rack-agents-search-comms": "rack-agents-search-comms",
    "rack-evidence-publishing": "rack-evidence-publishing",
    "rack-shell-data-infra": "rack-shell-data-infra",
    "rack-workspace-commands": "rack-workspace-commands",
  },
};
