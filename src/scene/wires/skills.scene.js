import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [
      // Leave the masthead for the upper yard tip, then the two overlay rings.
      // The cable ends at skills sync, which publishes inside each workspace.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [-0.09, -5.25, -4.38] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "project-overlays", fitting: "mount", offset: [-1, 0, 0.5] },
        { at: "skills-sync", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 4], [1, 6], { ...cabinPorts.skills.waypoint, reached: "inside" }],
    cabin: cabinPorts.skills.step,
  });
}
