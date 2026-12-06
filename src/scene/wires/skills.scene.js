import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [
      // Belay at the aft end of the long yard and follow the outer rims of both overlay rings.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [-5.79, -2.16, -3.29] },
        { at: "skills-repository", fitting: "out", offset: [0.5, -11.3, -7.7] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "skills-sync", fitting: "in" },
        { at: "skills-sync", fitting: "in", offset: [-10.79, 5.04, 12.29] },
        { at: "group-agent-sessions", fitting: "in", offset: [-0.4, 0, -0.95] },
        cabinPorts.skills.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [1, 6], [1, 9]],
    cabin: cabinPorts.skills.step,
  });
}
