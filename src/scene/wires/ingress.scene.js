import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    cables: [
      // Rise outside the infrastructure leg, then cross the overlay deck to the door.
      [
        { ground: "visitor" },
        { at: "leg-01-infra", fitting: "foot", offset: [6.73, -0.36, 1.51] },
        { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0] },
        { at: "caddy-gate", fitting: "in" },
        { at: "caddy-gate", fitting: "in", offset: [-1.01, 1.08, -1.38] },
        { at: "pocket-id", fitting: "in" },
        { at: "pocket-id", fitting: "in", offset: [19.37, 16.11, -2.12] },
        { at: "overlay-deck", fitting: "in" },
        { at: "caddy-door", fitting: "in", offset: [-2.88, -4.98, 2.06] },
        cabinPorts.ingress.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 6], [1, 8], [1, 10]],
    cabin: cabinPorts.ingress.step,
  });
}
