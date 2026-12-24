import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // The strip's way out is its Telemetry socket.
  const socket = { at: "group-connection-strip", fitting: "out" };
  defineRoute("telemetry", {
    cables: [
      // Gateway traffic terminates at the tank.
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [-0.84, 1.26, 2.33] },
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
    steps: [[1, 1], [1, 3], [2, 5]],
    cabin: cabinPorts.telemetry.step,
  });
}
