export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}

// Carry the lantern falls above the headroom at Review.
export const yardHeight = 55.3;
