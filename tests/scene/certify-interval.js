// gap(t) is Lipschitz with the pair-relative speed. At the midpoint,
// requiring m + speed * halfWidth certifies m everywhere in the cell.
export function certifyInterval(left, right, speed, probe) {
  const middle = (left + right) / 2;
  const drift = speed * Math.max(middle - left, right - middle);
  const state = probe(middle, drift);
  if (state === "clear") return;
  if (state === "hit") return { value: middle, state };
  // An inconclusive numerical limit is never a clearance or a pending hit.
  if (drift < 1e-9 || middle === left || middle === right) return { value: middle, state: "uncertain" };
  return certifyInterval(left, middle, speed, probe) ?? certifyInterval(middle, right, speed, probe);
}
