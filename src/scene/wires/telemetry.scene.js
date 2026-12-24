import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way out is its Telemetry socket.
  const socket = { at: "group-connection-strip", fitting: "out" };
  defineRoute("telemetry", {
    hosts: {
      "group-connection-strip.out": ["group-connection-strip#16", "group-connection-strip#0"],
    },
    cables: [
      // The gateway reaches the tank lid from the back.
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [-0.84, 1.26, 2.33], foot: [-0.84, -0.0875, 0.9125] },
        { at: "clickhouse", fitting: "in", offset: [0.75912, 0.55198, 1.75236], foot: [0.5592, 0.002, 1.5286] },
        { at: "clickhouse", fitting: "in" },
      ],
      // The workspace's own lead hangs from its socket and ends in a bare plug.
      [
        socket,
        { ...socket, offset: [-0.025, -0.23, 0.23], foot: [-0.025, -0.153, -0.015] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 3]],
    cabin: cabinPorts.telemetry.step,
  });
}
