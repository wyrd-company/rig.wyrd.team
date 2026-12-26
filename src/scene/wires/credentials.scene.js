import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    hosts: {
      "wyrwood-roots.in": ["wyrwood-roots#2"],
      "identity-keys.in": ["identity-keys#1", "group-connection-strip#0"],
      "openbao-vault.out": ["openbao-vault#1"],
    },
    cables: [
      // Lead the controller branch round the back post and down to the host agent.
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "leg-01-infra", fitting: "knee", offset: [-4.5974, 1.37522, -1.01039], foot: [-1.8, 1.2079, -0.8863] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "cabin-rack", fitting: "mount", offset: [-5.048, 10.603, 6.616], foot: [-5.15, 10.603, 6.55] },
        { at: "wyrwood", fitting: "out" },
        { at: "menagerie-crane", fitting: "in", offset: [-0.969, -15.144, 2.601], foot: [-0.95, -15.144, 2.34], sag: 0 },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // Climb the front post to the cab, then leave by its other side for the roots.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "cabin-rack", fitting: "mount", offset: [-11.2, 9.819, -6.78], foot: [-11.45, 9.819, -6.55] },
        { at: "menagerie-crane", fitting: "in", offset: [-0.8, -15.88, 0.38], carrier: "menagerie-crane#2", foot: [-0.8, -15.88, 0.44] },
        { at: "menagerie-crane", fitting: "in", offset: [-0.8, -4.18, 0.38], foot: [-0.8, -4.18, 0.44] },
        { at: "menagerie-crane", fitting: "in", offset: [-1.55, 0.17, -1.1], foot: [-1.4, 0.17, -0.01] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "menagerie-crane", fitting: "in", offset: [0.999, 0.074, -0.387], foot: [0.999, 0.074, -0.01] },
        { at: "wyrwood-roots", fitting: "in", offset: [5.78, 6.27, -2.45], foot: [6.70145, 6.61494, -2.55966] },
        { at: "wyrwood-roots", fitting: "in", offset: [-0.25, 0, 0.93], foot: [-0.125, 0, 0.03] },
        cabinPorts.credentials.waypoint,
        { at: "identity-keys", fitting: "in", offset: [0.05, 0.2, 0.48], foot: [0.05, -0.032, 0.073] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 6], [2, 10], [2, 12]],
    cabin: cabinPorts.credentials.step,
  });
}
