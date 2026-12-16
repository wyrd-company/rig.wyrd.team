import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    hosts: {
      "caddy-gate.in": ["caddy-gate#5", "caddy-gate#6"],
      "caddy-door.in": ["caddy-door#0", "caddy-door#4"],
    },
    cables: [
      // The toe and knee clamps follow leg 01. The last two leads ride with the door.
      [
        { ground: "visitor" },
        { at: "leg-01-infra", fitting: "foot", offset: [4.7015, 1.7, 2.02499], foot: [3.9277, 0.7, 2.6619] },
        { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0], foot: [1.8, 1.5, 0] },
        { at: "caddy-gate", fitting: "in" },
        { at: "caddy-gate", fitting: "in", offset: [-0.83781, 0.16964, -0.65134], foot: [-0.8378, 0.3, -0.35] },
        { at: "pocket-id", fitting: "in" },
        { at: "xolotl", fitting: "in", offset: [-2.28769, 8.71012, -4.335], foot: [-1.4734, 4.516, 0.1639] },
        { at: "overlay-deck", fitting: "in" },
        { at: "caddy-door", fitting: "in", offset: [-2.88, -4.98, 2.06], foot: [-0.445, -1.935, -0.045] },
        { at: "caddy-door", fitting: "in", offset: [-0.69545, -0.14, 0.95457], foot: [-0.3041, -0.3491, 0.04] },
        cabinPorts.ingress.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 6], [1, 8], [1, 11]],
    cabin: cabinPorts.ingress.step,
  });
}
