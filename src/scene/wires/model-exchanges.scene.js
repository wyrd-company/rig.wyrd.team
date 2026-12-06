import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  const cheek = { at: "xolotl", fitting: "in" };
  const ring = { at: "nats-trunk", fitting: "model-record" };
  defineRoute("model-exchanges", {
    cables: [
      // The head receives the request at the cheek and speaks from the mouth.
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [-3.61, 2.49, 1.46] },
        { ...cheek, offset: [2, 0.2, -2.8] },
        cheek,
      ],
      [{ at: "xolotl", fitting: "out" }, { at: "horizon-models", fitting: "line" }],
      // The record drops to the near side of the trunk before rising to the tank.
      [
        cheek,
        ring,
        { ...ring, offset: [0, 0.8, -3] },
        { at: "clickhouse", fitting: "in", offset: [-2, 0, 0] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 2], [3, 2], [3, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
