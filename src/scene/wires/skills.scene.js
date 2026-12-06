import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [
      // Leave the masthead for the upper yard tip, then the two overlay rings.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [-0.09, -5.25, -4.38] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "skills-sync", fitting: "in" },
        // Cross the perimeter rail on the side facing the cabin.
        { at: "skills-sync", fitting: "in", offset: [-1.25, -0.52, 7.92] },
        { at: "group-agent-sessions", fitting: "in", offset: [-0.4, 0, -0.95] },
        cabinPorts.skills.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 4], [1, 5], [1, 8]],
    cabin: cabinPorts.skills.step,
  });
}
