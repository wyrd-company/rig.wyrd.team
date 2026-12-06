import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    cables: [
      // The controller pairs with the host agent.
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "openbao-vault", fitting: "out", offset: [13.85, 18.41, 20.53] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "wyrwood", fitting: "out", offset: [4.16, -0.85, 7.42] },
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-4.51, -1.57, -8.44] },
        { at: "wyrwood", fitting: "out", offset: [-5.79, -14.02, -9.55] },
        { at: "wyrwood", fitting: "out", offset: [-2.54, -27.32, -9.51] },
        { at: "wyrwood-agent", fitting: "in", offset: [7.56, 1.13, -4.29] },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // Lead the cabin branch outside the deck edge before returning to the key rail.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-14.29, 3.72, -1] },
        { at: "wyrwood", fitting: "out", offset: [-14.37, 15.46, -5.28] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "menagerie-crane", fitting: "in", offset: [0.32, 1.24, -0.48] },
        { at: "wyrwood-roots", fitting: "in", offset: [-4.35, 13.65, -8.35] },
        { at: "wyrwood-roots", fitting: "in", offset: [-2.06, 7.17, -4.67] },
        { at: "wyrwood-roots", fitting: "in", offset: [1.61, -0.46, 3.35] },
        cabinPorts.credentials.waypoint,
        { at: "identity-keys", fitting: "in", offset: [-4.5, -2.69, 2.98] },
        { at: "identity-keys", fitting: "in", offset: [-0.47, -0.13, -0.35] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 4], [2, 9], [2, 12]],
    cabin: cabinPorts.credentials.step,
  });
}
