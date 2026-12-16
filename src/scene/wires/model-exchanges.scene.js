import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  const cheek = { at: "xolotl", fitting: "in" };
  const ring = { at: "nats-trunk", fitting: "model-record" };
  defineRoute("model-exchanges", {
    hosts: {
      "group-agent-sessions.out": ["group-agent-sessions#0", "codex-cli#1", "docker-in-docker#0"],
      "xolotl.in": ["xolotl#54"],
    },
    cables: [
      // The outlet leads out of the machine, then over the tank to the cheek.
      [
        cabinPorts["model-exchanges"].waypoint,
        { at: "group-agent-sessions", fitting: "out", offset: [-0.89444, 0.731, 0.40862], foot: [-0.46021, 0.29676, 0.04] },
        { at: "group-agent-sessions", fitting: "out", offset: [-3.53558, 1.736, 1.47625], foot: [-0.882, -0.1577, 0.4384] },
        { at: "clickhouse", fitting: "in", offset: [0.62861, 2.45498, -3.58361], foot: [-0.0446, 0.002, -1.0728] },
        cheek,
      ],
      // The voice leaves at the mouth.
      [
        { at: "xolotl", fitting: "out" },
        { at: "horizon-models", fitting: "line" },
      ],
      // Take the record from the cheek to the trunk, then up to the tank lid.
      [
        cheek,
        ring,
        { at: "nats-trunk", fitting: "model-record", offset: [0.035, 0.391, -0.606], foot: [-0.2175, 0.1918, -0.4327] },
        { at: "clickhouse", fitting: "in", offset: [-2.15823, 1.26698, -0.91932], foot: [-1.5705, 0.002, -0.5023] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 2], [3, 2], [3, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
