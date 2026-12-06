// Places without a selection show every visible callout in both frame sets.
export const phoneCallouts: Readonly<Record<string, readonly string[] | undefined>> = {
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
