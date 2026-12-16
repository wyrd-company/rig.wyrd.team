import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    hosts: {
      "openbao-vault.out": ["openbao-vault#1"],
      "identity-keys.in": ["key-automation-app#0", "key-automation-app#1"],
    },
    cables: [
      // Lead the controller branch round the back post and down to the host agent.
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "leg-01-infra", fitting: "knee", offset: [-4.5974, 1.37522, -1.01039], foot: [-1.8, 1.2079, -0.8863] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "cabin-rack", fitting: "mount", offset: [-5.048, 10.603, 6.616], foot: [-5.15, 10.603, 6.55] },
        { at: "wyrwood", fitting: "out" },
        { at: "menagerie-crane", fitting: "in", offset: [-0.969, -15.144, 2.561], foot: [-0.95, -15.144, 2.34] },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // Climb the front post to the cab, then leave by its other side for the key rail.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "cabin-rack", fitting: "mount", offset: [-11.998, 9.819, -6.654], foot: [-12.55, 9.819, -6.55] },
        { at: "menagerie-crane", fitting: "in", offset: [-0.8, -15.88, 0.38], carrier: "menagerie-crane#0", foot: [-0.8, -15.88, 0.44] },
        { at: "menagerie-crane", fitting: "in", offset: [-0.8, -4.18, 0.38], foot: [-0.8, -4.18, 0.44] },
        { at: "menagerie-crane", fitting: "in", offset: [-1.55, 0.17, -1.1], foot: [-1.4, 0.17, -0.01] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "menagerie-crane", fitting: "in", offset: [0.999, 0.074, -0.387], foot: [0.999, 0.074, -0.01] },
        { at: "bench-deck", fitting: "mount", offset: [-5.033, 1.456, -8.071], foot: [-5.033, 1.045, -7.545] },
        { at: "cabin-rack", fitting: "mount", offset: [5.21, 7.8, -7.4], foot: [4.85, 7.8, -6.55] },
        cabinPorts.credentials.waypoint,
        { at: "cabin-rack", fitting: "mount", offset: [1, 7.3, -6.88], foot: [1, 7.94, -6.51] },
        { at: "identity-keys", fitting: "in", offset: [-0.41852, 0.156, -0.5196], foot: [-0.4185, 0.065, -0.115] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 6], [2, 10], [2, 13]],
    cabin: cabinPorts.credentials.step,
  });
}
