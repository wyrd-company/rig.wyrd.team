export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}
