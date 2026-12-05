import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    cables: [[
      { ground: "visitor" },
      { at: "leg-01-infra", fitting: "foot", offset: [3.8, 0.8, 2.6] },
      { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0] },
      { at: "caddy-gate", fitting: "in" },
      { at: "pocket-id", fitting: "in" },
      { at: "leg-01-infra", fitting: "hip", offset: [1.5, 1.7, 1.5] },
      { at: "overlay-deck", fitting: "in" },
      { at: "overlay-deck", fitting: "in", offset: [-4.7, 3.2, -0.8] },
      { at: "overlay-deck", fitting: "in", offset: [-6.7, 4.7, -1.1] },
      { at: "caddy-door", fitting: "in", offset: [-2.2, 1.2, -2.4] },
      cabinPorts.ingress.waypoint,
    ]],
    steps: [[1, 1], [1, 4], [1, 5], [1, 7], [1, 11]],
    cabin: cabinPorts.ingress.step,
  });
}
