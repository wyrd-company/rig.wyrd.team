import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("model-exchanges", {
    cables: [
      // The request leaves the cabin and exits through the figurehead.
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [-1.46, 1.68, 1.26] },
        { at: "group-agent-sessions", fitting: "out", offset: [-2.033, 0.546, 0.755] },
        { at: "group-agent-sessions", fitting: "out", offset: [-2.983, 0.796, 1.055] },
        { at: "xolotl", fitting: "in", offset: [-12.3, 6.5, -7.85] },
        { at: "xolotl", fitting: "in", offset: [-9.05, 3.5, -6.7] },
        { at: "xolotl", fitting: "in" },
        { at: "xolotl", fitting: "in", offset: [-2.92, 2.68, -2.43] },
        { at: "xolotl", fitting: "in", offset: [1.25, 1.57, -2.09] },
        { at: "xolotl", fitting: "out", offset: [-1.85, -3.2, -0.25] },
        { at: "xolotl", fitting: "out" },
        { at: "horizon-models", fitting: "line" },
      ],
      // The exchange record goes from the figurehead to the keel trunk and worker tank.
      [
        { at: "xolotl", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [10.65, 0.25, -1] },
        { at: "nats-trunk", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [8.15, 7.15, 0.05] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 11], [1, 12], [2, 3], [2, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
