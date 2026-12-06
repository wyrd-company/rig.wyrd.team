import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("telemetry", {
    cables: [
      // Gateway traffic terminates at the tank.
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [-1.85, 1.2, -0.4] },
        { at: "clickhouse", fitting: "in" },
      ],
      // The collector lead hangs free at the cabin plug.
      [
        { at: "new-cabin", fitting: "collector" },
        { at: "new-cabin", fitting: "collector", offset: [-0.07, 0.08, 0.35] },
        { at: "telemetry-loose-end", fitting: "out", offset: [4.1, 4, 0.5] },
        { at: "new-cabin", fitting: "collector", offset: [-5.82, 0.53, 2.9] },
        { at: "telemetry-loose-end", fitting: "out", offset: [-0.15, 0.7, 0.85] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 3], [2, 6]],
    cabin: cabinPorts.telemetry.step,
  });
}
