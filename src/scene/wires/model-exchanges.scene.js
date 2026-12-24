import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way in from the racks is its Xolotl socket.
  const socket = { at: "group-connection-strip", fitting: "in" };
  const cheek = { at: "xolotl", fitting: "in" };
  const ring = { at: "nats-trunk", fitting: "model-record" };
  defineRoute("model-exchanges", {
    hosts: {
      "group-connection-strip.in": ["group-connection-strip#12", "group-connection-strip#0"],
      "xolotl.in": ["xolotl#54"],
    },
    cables: [
      // The outlet leads out of the machine, then over the tank to the cheek.
      [
        cabinPorts["model-exchanges"].waypoint,
        // Behind the post at the end of the opening and out by the socket.
        { ...socket, offset: [0, 0, -0.442], foot: [0.1, 0, -0.33] },
        socket,
        { ...socket, offset: [0, 0, 0.6], foot: [0.05266, -0.02815, 0.017] },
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
        { at: "nats-trunk", fitting: "model-record", offset: [0.035, 0.391, -0.606], foot: [-0.23959, 0.05281, -0.38916] },
        { at: "clickhouse", fitting: "in", offset: [-2.15823, 1.26698, -0.91932], foot: [-1.5705, 0.002, -0.5023] },
        { at: "clickhouse", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 6], [2, 2], [3, 2], [3, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
