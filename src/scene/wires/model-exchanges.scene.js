import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way in from the racks is its Xolotl socket.
  const socket = { at: "group-connection-strip", fitting: "in" };
  const cheek = { at: "xolotl", fitting: "in" };
  const ring = { at: "nats-trunk", fitting: "model-record" };
  defineRoute("model-exchanges", {
    cables: [
      // The head receives the request at the cheek and speaks from the mouth.
      [
        cabinPorts["model-exchanges"].waypoint,
        // Behind the post at the end of the opening and out by the socket.
        { ...socket, offset: [0, 0, -0.37] },
        socket,
        { ...socket, offset: [0, 0, 0.6] },
        { ...cheek, offset: [-7, 1, -5] },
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
    steps: [[1, 1], [1, 6], [2, 2], [3, 2], [3, 5]],
    cabin: cabinPorts["model-exchanges"].step,
  });
}
