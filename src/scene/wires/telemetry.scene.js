import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("telemetry", {
    cables: [
      // Gateway traffic terminates at the tank.
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [-0.84, 1.26, 2.33] },
        { at: "clickhouse", fitting: "in" },
      ],
      // The collector lead hangs free at the cabin plug.
      [
        { at: "new-cabin", fitting: "collector" },
        { at: "new-cabin", fitting: "collector", offset: [-0.27, 1.32, 0.14] },
        { at: "telemetry-loose-end", fitting: "out", offset: [3.12, 4.89, 0.66] },
        { at: "new-cabin", fitting: "collector", offset: [-6.22, 0.61, 2.99] },
        { at: "telemetry-loose-end", fitting: "out", offset: [-0.13, 0.53, 1.11] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 3], [2, 6]],
    cabin: cabinPorts.telemetry.step,
  });
}
