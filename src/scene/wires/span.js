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

// The two horizon pins sit 1.6 m above the centre of a 3.59 m core.
// Even the longest exit leaves a full straight lead outside the light.
export function straightLead(pin) {
  return pin?.fitting === "line" && !pin.offset &&
    (pin.at === "horizon-github" || pin.at === "horizon-models") ? 3.6 + 1.6 + lead : lead;
}

export function centreline(a, b, from, to, hanging = hangs(a, b, from)) {
  if (!hanging) return [a, b];
  const length = a.distanceTo(b), start = straightLead(from), end = straightLead(to);
  if (length <= start + end) return [a, b];
  const drop = (from.sag ?? fullSag) * length;
  const points = [a];
  // The quartic has zero slope at both ends and unit drop at the middle.
  // Its tangent continues the two straight leads into the socket mouths.
  for (let i = 0; i <= divisions; i++) {
    const u = i / divisions;
    const point = a.clone().lerp(b, (start + (length - start - end) * u) / length);
    point.y -= drop * (4 * u * (1 - u)) ** 2;
    points.push(point);
  }
  points.push(b);
  return points;
}
