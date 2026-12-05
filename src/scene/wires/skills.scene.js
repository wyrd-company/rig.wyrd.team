import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("skills", {
    cables: [[
      { at: "skills-repository", fitting: "out" },
      { at: "workspace-overlay", fitting: "in" },
      { at: "project-overlays", fitting: "in" },
      { at: "skills-sync", fitting: "in", offset: [0, 1.4, 0.7] },
      { at: "skills-sync", fitting: "in" },
      { at: "skills-sync", fitting: "in", offset: [0, -0.4, 1.1] },
      { at: "group-agent-sessions", fitting: "in", offset: [-2, 1.2, 0] },
      cabinPorts.skills.waypoint,
    ]],
    steps: [[1, 1], [1, 2], [1, 3], [1, 5], [1, 8]],
    cabin: cabinPorts.skills.step,
  });
}
