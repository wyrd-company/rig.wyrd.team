// Places without a selection show every visible callout in both frame sets.
export const phoneCallouts: Readonly<Record<string, readonly string[] | undefined>> = {
  "legs-and-keel": [
    "leg-01-infra",
    "leg-02-worker",
    "leg-03-postgres",
    "leg-04-menagerie",
    "leg-05-workstation",
  ],
  cabins: ["menagerie-crane", "new-cabin", "cabin", "group-connection-strip", "wyrwood"],
  rigging: ["skills-repository", "landing-frame", "plumb-line", "lantern-lines", "operators-and-agents"],
  workbench: [
    "rack-plan-build-release",
    "rack-agents-search-comms",
    "rack-evidence-publishing",
    "rack-shell-data-infra",
    "rack-workspace-commands",
  ],
  // Task ownership and epic orchestration fall beyond the left edge of the
  // phone Own still (docs/technical-designs/frames.yml, own-on-phone); they
  // stay reachable in Own's phone overflow control and at the mast stop.
  own: [
    "operators-and-agents",
    "lantern-task-authoring",
    "lantern-epic-planning",
  ],
};

// Authored callouts recorded as outside a place's phone still. Only these
// callouts are exempt from the phone visibility check; every other callout
// (including bench callouts kept behind More, such as Boat and Beholder) must
// still be seen in the place's phone shot.
export const phoneOffFrameCallouts: Readonly<Record<string, readonly string[] | undefined>> = {
  own: [
    "lantern-task-ownership",
    "lantern-epic-orchestration",
  ],
};
