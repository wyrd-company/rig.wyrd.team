import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The request goes out to the models. The exchange record leaves Xolotl.
  defineRoute("model-exchanges", {
    cables: [
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [0.5, -0.4, -1.8] },
        { at: "group-agent-sessions", fitting: "out", offset: [0.7, -1.2, -3] },
        { at: "xolotl", fitting: "in" },
        { at: "xolotl", fitting: "out" },
        { at: "horizon-models", fitting: "line" },
      ],
      [
        { at: "xolotl", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [10, 2.9, 3.7] },
        { at: "nats-trunk", fitting: "in", offset: [6.6, 0.6, 1] },
        { at: "nats-trunk", fitting: "in" },
        { at: "leg-02-worker", fitting: "hip", offset: [-1, 3.8, -2] },
        { at: "leg-02-worker", fitting: "hip", offset: [2.2, 4.3, -1.8] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [1, 6], [2, 4], [2, 7]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
