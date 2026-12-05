import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("telemetry", {
    cables: [
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [0, 1.4, 0] },
        { at: "clickhouse", fitting: "in", offset: [0, 1.4, 0] },
        { at: "clickhouse", fitting: "in" },
      ],
      [
        { at: "new-cabin", fitting: "collector" },
        { at: "telemetry-loose-end", fitting: "out", offset: [2, 2, -2.1] },
        { at: "telemetry-loose-end", fitting: "out", offset: [0.25, 1.6, 0] },
        { at: "telemetry-loose-end", fitting: "out", offset: [0.12, 0.5, 0] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 5]],
    cabin: cabinPorts.telemetry.step,
  });
}
