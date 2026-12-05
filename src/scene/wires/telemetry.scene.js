import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // Join the exposed lead below the Caddy door. The offsets follow its jacket down to the plug tip.
  const lead = [
    [0, 1.4, -0.14], [-0.13, 0.78, -0.07], [-0.06, 0.38, 0],
  ].map(offset => ({ at: "telemetry-loose-end", fitting: "out", offset }));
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
        ...lead,
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 6]],
    cabin: cabinPorts.telemetry.step,
  });
}
