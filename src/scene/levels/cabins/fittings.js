import { mountAt } from "../../fittings.js";

export const pin = (at, fitting) => ({ at, fitting });
export const seat = (name) => ({ frame, carrier, part }) => mountAt(frame, carrier, name, part.slug);

export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}
