import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [
      // Leave the masthead for the Merge landing, then the two overlay rings.
      // The cable ends at skills sync, which publishes inside each workspace.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [1.292, -0.803, -1.414], foot: [-0.0208, -0.61, -0.1955] },
        { at: "mast", fitting: "in", offset: [2, 6, -10.3], foot: [2.05804, 5.7, -9.97257] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "project-overlays", fitting: "mount", offset: [-0.5, 0.5, -0.5], foot: [-0.37954, 0.15603, -0.8293] },
        { at: "skills-sync", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [1, 7], { ...cabinPorts.skills.waypoint, reached: "inside" }],
    cabin: cabinPorts.skills.step,
  });
}
