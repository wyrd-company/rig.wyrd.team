/** Measured from the built page, including the sheet and actual text boxes. */
export function markerProblems(layer: Element, set: string) {
  const bounds = layer.getBoundingClientRect();
  const sheet = document.querySelector(".panel:not([hidden])")?.getBoundingClientRect();
  const right = set === "desk" && sheet ? Math.min(bounds.right, sheet.left) : bounds.right;
  const bottom = set === "phone" && sheet ? Math.min(bounds.bottom, sheet.top) : bounds.bottom;
  const problems: string[] = [];
  const markers = [...layer.querySelectorAll<HTMLElement>(".marker")];
  const gap = (a: DOMRect, b: DOMRect) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
  const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const previous: { name: string; pin: DOMRect; label?: DOMRect }[] = [];
  for (const el of markers) {
    const name = el.dataset.mark!;
    const pin = el.getBoundingClientRect();
    const caption = el.querySelector<HTMLElement>(".marker-label");
    const label = caption?.getBoundingClientRect();
    if (caption && caption.scrollWidth > caption.clientWidth + 1) problems.push(name + " text overflows its label");
    if (!label?.width || !label.height) problems.push(name + " has no visible label");
    for (const [kind, box] of [["marker", pin], ["label", label]] as const) {
      if (box && (box.left < bounds.left - 0.1 || box.right > right + 0.1 || box.top < bounds.top - 0.1 || box.bottom > bottom + 0.1)) problems.push(name + " " + kind + " outside uncovered picture");
    }
    for (const other of previous) {
      if (gap(other.pin, pin) < 7.95) problems.push(name + " within 8px of " + other.name);
      if ((label && overlaps(label, other.pin)) || (other.label && overlaps(other.label, pin)) || (label && other.label && overlaps(label, other.label))) problems.push(name + " and " + other.name + " cover a label");
    }
    previous.push({ name, pin, label });
  }
  return problems;
}
