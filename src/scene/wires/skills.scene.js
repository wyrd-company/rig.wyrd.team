import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [
      // Leave the masthead for the upper yard tip, then the two overlay rings.
      // The cable ends at skills sync, which publishes inside each workspace.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [1.292, -0.803, -1.414], foot: [-0.0208, -0.61, -0.1955] },
        { at: "mast", fitting: "in", offset: [0.075, 5.311, -9.624], foot: [0.075, 5.87, -9.5] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "skills-sync", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [1, 6], { ...cabinPorts.skills.waypoint, reached: "inside" }],
    cabin: cabinPorts.skills.step,
  });
}
