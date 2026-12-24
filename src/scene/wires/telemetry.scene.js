import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way out is its Telemetry socket.
  const socket = { at: "group-connection-strip", fitting: "out" };
  defineRoute("telemetry", {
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
        { ...socket, offset: [0, -0.03, 0.155] },
        { ...socket, offset: [-0.02, -0.16, 0.225] },
        { ...socket, offset: [-0.05, -0.46, 0.235] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 5]],
    cabin: cabinPorts.telemetry.step,
  });
}
