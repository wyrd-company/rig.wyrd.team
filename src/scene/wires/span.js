// The renderer, the pulse and the clearance sweep use the same centreline.
// A routing point describes the span leaving it. Samples are not bends.
export const radius = 0.06;
export const lead = 0.3;
export const fullSag = 0.04;
export const steep = Math.sin(Math.PI / 3);
export const divisions = 24;

export function hangs(a, b, from) {
  const length = a.distanceTo(b);
  return !from.carrier && from.sag !== 0 && length > 2 && Math.abs(a.y - b.y) <= steep * length;
}

export function centreline(a, b, from, hanging = hangs(a, b, from)) {
  if (!hanging) return [a, b];
  const length = a.distanceTo(b), inset = lead / length;
  const drop = (from.sag ?? fullSag) * length;
  const points = [a];
  // The quartic has zero slope at both ends and unit drop at the middle.
  // Its tangent continues the two straight leads into the socket mouths.
  for (let i = 0; i <= divisions; i++) {
    const u = i / divisions;
    const point = a.clone().lerp(b, inset + (1 - 2 * inset) * u);
    point.y -= drop * (4 * u * (1 - u)) ** 2;
    points.push(point);
  }
  points.push(b);
  return points;
}
