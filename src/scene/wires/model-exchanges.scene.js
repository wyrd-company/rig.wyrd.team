import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("model-exchanges", {
    cables: [
      // The request leaves the cabin and exits through the figurehead.
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [-3.61, 2.49, 1.46] },
        { at: "xolotl", fitting: "out", offset: [4, 2, -4] },
        { at: "xolotl", fitting: "out" },
        { at: "horizon-models", fitting: "line" },
      ],
      // The exchange record goes from the figurehead to the keel trunk and worker tank.
      [
        { at: "xolotl", fitting: "in" },
        { at: "xolotl", fitting: "in", offset: [-9, -2, -6] },
        { at: "nats-trunk", fitting: "in", offset: [3.5, 0.9, 1.1] },
        { at: "nats-trunk", fitting: "in" },
        { at: "clickhouse", fitting: "in", offset: [4.41, -0.66, 0.81] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [2, 4], [2, 6]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
