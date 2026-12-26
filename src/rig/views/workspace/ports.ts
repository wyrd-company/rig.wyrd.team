/** The place where each wire meets the open container, the step of the wire that
 * stands there, and its name's middle from there, in picture widths. The places
 * and the steps are `cabinPorts` of src/scene/routes.js. The Xolotl socket is a
 * fitting of the strip and no part, so only the live stage has a place for it. */
export const PORTS: Record<string, { at: string; step: number; spot: readonly [number, number] }> = {
  ingress: { at: "caddy-socket", step: 5, spot: [-0.11, 0.127] },
  credentials: { at: "wyrwood-roots", step: 4, spot: [-0.045, -0.11] },
  events: { at: "trowel-unit", step: 4, spot: [0, -0.135] },
  "model-exchanges": { at: "group-connection-strip.in", step: 1, spot: [0.16, 0.122] },
  telemetry: { at: "telemetry-loose-end", step: 3, spot: [-0.02, 0.077] },
  skills: { at: "skills-unit", step: 5, spot: [0, 0.135] },
};
