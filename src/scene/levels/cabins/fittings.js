import { C, box } from "../../../proof/primitives.js";
import { mountAt } from "../../fittings.js";

export const pin = (at, fitting) => ({ at, fitting });
export const seat = (name) => ({ frame, carrier, part }) => mountAt(frame, carrier, name, part.slug);

export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}

export function rope(ctx, name, gauge) {
  const segment = box(ctx.frame, gauge, gauge, 1, C.rope, 0, 0, 0);
  // At this scale the rope is itself a fine line, with no additional ink rim.
  segment.userData.plate = true;
  ctx.joint(name, segment);
}
