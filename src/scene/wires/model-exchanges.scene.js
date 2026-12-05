import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The request goes out to the models. The exchange record leaves Xolotl.
  defineRoute("model-exchanges", {
    cables: [
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [2, 0, -2] },
        { at: "xolotl", fitting: "in" },
        { at: "horizon-models", fitting: "line" },
      ],
      [
        { at: "xolotl", fitting: "out" },
        { at: "nats-trunk", fitting: "in", offset: [6.6, 0.6, 1] },
        { at: "nats-trunk", fitting: "in" },
        { at: "leg-02-worker", fitting: "hip", offset: [0, 1.6, -1] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 4], [2, 3], [2, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
