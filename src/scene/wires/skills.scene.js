import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    hosts: {
      "group-agent-sessions.in": ["cabin-shell#45"],
    },
    cables: [
      // Clear the upper landing, take the yard tip, then cross the bench rail.
      [
        { at: "skills-repository", fitting: "out" },
        { at: "skills-repository", fitting: "out", offset: [1.292, -0.803, -1.414], foot: [-0.0208, -0.61, -0.1955] },
        { at: "mast", fitting: "in", offset: [0.075, 5.311, -9.624], foot: [0.075, 5.87, -9.5] },
        { at: "workspace-overlay", fitting: "mount" },
        { at: "project-overlays", fitting: "mount" },
        { at: "skills-sync", fitting: "in" },
        { at: "bench-deck", fitting: "mount", offset: [-6.69, 1.235, -7.602], foot: [-6.69, 1.045, -7.545] },
        { at: "group-agent-sessions", fitting: "in", offset: [-0.4, 0, -0.95], foot: [-0.39982, -0.1467, -0.92234] },
        cabinPorts.skills.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [1, 6], [1, 9]],
    cabin: cabinPorts.skills.step,
  });
}
