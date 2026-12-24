import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    cables: [
      // Rise outside the infrastructure leg, then cross the overlay deck and rise to the container's strip.
      [
        { ground: "visitor" },
        { at: "leg-01-infra", fitting: "foot", offset: [6.73, -0.36, 1.51] },
        { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0] },
        { at: "caddy-gate", fitting: "in" },
        { at: "caddy-gate", fitting: "in", offset: [-1.01, 1.08, -1.38] },
        { at: "pocket-id", fitting: "in" },
        { at: "pocket-id", fitting: "in", offset: [19.37, 16.11, -2.12] },
        { at: "overlay-deck", fitting: "in" },
        { at: "caddy-socket", fitting: "in", offset: [0.43, -8.33, -4.11] },
        { at: "caddy-socket", fitting: "in", offset: [-0.29, -3.43, 1.36] },
        { at: "caddy-socket", fitting: "in", offset: [0, 0, 0.6] },
        cabinPorts.ingress.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 6], [1, 8], [1, 12]],
    cabin: cabinPorts.ingress.step,
  });
}
