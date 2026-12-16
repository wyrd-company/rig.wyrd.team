import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("telemetry", {
    hosts: {
      "telemetry-loose-end.out": ["telemetry-loose-end#2", "telemetry-loose-end#3", "telemetry-loose-end#4"],
    },
    cables: [
      // The gateway reaches the tank lid from the back.
      [
        { at: "otel-gateway", fitting: "out" },
        { at: "otel-gateway", fitting: "out", offset: [-0.84, 1.26, 2.33], foot: [-0.84, -0.0875, 0.9125] },
        { at: "clickhouse", fitting: "in", offset: [0.75912, 0.55198, 1.75236], foot: [0.5592, 0.002, 1.5286] },
        { at: "clickhouse", fitting: "in" },
      ],
      // The collector cable stays separate and ends at the hanging plug.
      [
        { at: "new-cabin", fitting: "collector" },
        { at: "new-cabin", fitting: "collector", offset: [-0.27, 1.32, 0.14], foot: [0.28, 0.693, 0.152] },
        { at: "telemetry-loose-end", fitting: "out", offset: [3.12, 4.89, 0.66], foot: [1.0639, 2.5839, -0.4198] },
        { at: "new-cabin", fitting: "mount", offset: [-4.223, 1.87, 1.136], foot: [-3.805, 0.971, 0.311] },
        { at: "telemetry-loose-end", fitting: "out", offset: [-0.135, 0.418, 0.528], foot: [-0.081, 0.4, 0.101] },
        cabinPorts.telemetry.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [2, 6]],
    cabin: cabinPorts.telemetry.step,
  });
}
