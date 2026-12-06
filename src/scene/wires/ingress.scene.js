import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    cables: [
      // Rise outside the infrastructure leg, then cross the overlay deck to the door.
      [
        { ground: "visitor" },
        { at: "leg-01-infra", fitting: "foot", offset: [3.8, 0.8, 2.6] },
        { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0] },
        { at: "caddy-gate", fitting: "in" },
        { at: "pocket-id", fitting: "in" },
        { at: "pocket-id", fitting: "in", offset: [1.7, -0.45, -18.7] },
        { at: "overlay-deck", fitting: "in" },
        { at: "caddy-door", fitting: "in", offset: [-2.25, -6.2, 1.5] },
        cabinPorts.ingress.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.ingress.step,
  });
}
