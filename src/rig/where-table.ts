// The stand-in's record of where each part is in each picture, keyed by the
// frame's key, as fractions of the picture's width and height. The live scene would read this from its
// part-index buffer and a frame from its record; the stand-in has only this
// small table, and a rule for addresses it does not list.

export type Spot = [x: number, y: number];

export const WHERE: Record<string, Record<string, Spot>> = {
  "levels-cabins": {
    "menagerie-crane": [0.30, 0.22],
    "toha-template": [0.24, 0.36],
    "new-cabin": [0.40, 0.42],
    cabin: [0.56, 0.52],
    wyrwood: [0.70, 0.40],
    crates: [0.58, 0.70],
    "identity-keys": [0.47, 0.60],
  },
  "wires-events": {
    "horizon-github": [0.08, 0.18],
    "trowel-pod": [0.30, 0.62],
    "nats-trunk": [0.48, 0.74],
    "trowel-dish": [0.64, 0.46],
    dagu: [0.80, 0.40],
  },
};

/** The spots for a picture: the table's, or a rule that spreads the given
 * parts across the middle of the picture. */
export function spotsFor(key: string, parts: string[]): Record<string, Spot> {
  const table = WHERE[key];
  if (table) return table;
  const n = Math.max(parts.length, 1);
  return Object.fromEntries(parts.map((p, i) => [p, [0.2 + (0.6 * (i + 0.5)) / n, 0.35 + 0.25 * (i % 2)] as Spot]));
}
