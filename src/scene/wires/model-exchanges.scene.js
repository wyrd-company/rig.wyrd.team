import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way in from the racks is its Xolotl socket.
  const socket = { at: "group-connection-strip", fitting: "in" };
  const cheek = { at: "xolotl", fitting: "in" };
  const ring = { at: "nats-trunk", fitting: "model-record" };
  defineRoute("model-exchanges", {
    hosts: {
      "xolotl.in": ["xolotl#54"],
    },
    cables: [
      // The outlet leads out of the machine, then over the tank to the cheek.
      [
        cabinPorts["model-exchanges"].waypoint,
        // Behind the post at the end of the opening and out by the socket.
        { ...socket, offset: [0, 0, -0.37] },
        socket,
        { ...socket, offset: [0, 0, 0.6] },
        { ...cheek, offset: [-7, 1, -5] },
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
    steps: [[1, 1], [1, 6], [2, 2], [3, 2], [3, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
