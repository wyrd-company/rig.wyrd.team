/** All coordinates are CSS pixels in the picture, measured from the callout layer. */
export type Bounds = { left: number; top: number; right: number; bottom: number };
type Size = { width: number; height: number };
type Rect = Bounds & Size;
type Placement = { pin: Rect; label: Rect };

function rect(left: number, top: number, width: number, height: number): Rect {
  return { left, top, right: left + width, bottom: top + height, width, height };
}

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function apart(a: Rect, b: Rect, gap: number) {
  return a.right + gap <= b.left || b.right + gap <= a.left || a.bottom + gap <= b.top || b.bottom + gap <= a.top;
}

/** Keep the earlier marker at its fitting. Try the label on either side, then
 * above and below. Only look farther from the fitting when none fits there. */
export function placeMarker(x: number, y: number, size: Size, text: Size, area: Bounds, previous: Placement[]): Placement {
  const pinAt = (x: number, y: number) => rect(
    clamp(x - size.width / 2, area.left, area.right - size.width),
    clamp(y - size.height / 2, area.top, area.bottom - size.height),
    size.width, size.height,
  );
  const labelsAt = (pin: Rect) => {
    const left = clamp(pin.left + (pin.width - text.width) / 2, area.left, area.right - text.width);
    const top = clamp(pin.top + (pin.height - text.height) / 2, area.top, area.bottom - text.height);
    return [
      rect(pin.right + 4, top, text.width, text.height),
      rect(pin.left - 4 - text.width, top, text.width, text.height),
      rect(left, pin.top - 4 - text.height, text.width, text.height),
      rect(left, pin.bottom + 4, text.width, text.height),
    ];
  };
  const tryPin = (pin: Rect) => {
    if (previous.some(p => !apart(pin, p.pin, 8) || !apart(pin, p.label, 2))) return;
    for (const label of labelsAt(pin)) {
      if (label.left < area.left || label.top < area.top || label.right > area.right || label.bottom > area.bottom) continue;
      if (previous.every(p => apart(label, p.pin, 2) && apart(label, p.label, 2))) return { pin, label };
    }
  };
  const origin = pinAt(x, y);
  const first = tryPin(origin);
  if (first) return first;
  // Sweep outward in rings. This includes sideways moves along a sheet edge.
  const reach = Math.hypot(area.right - area.left, area.bottom - area.top);
  for (let radius = 8; radius <= reach + 8; radius += 8) {
    const samples = Math.ceil(2 * Math.PI * radius / 8);
    for (let i = 0; i < samples; i++) {
      const angle = i * 2 * Math.PI / samples;
      const next = tryPin(pinAt(x + radius * Math.cos(angle), y + radius * Math.sin(angle)));
      if (next) return next;
    }
  }
  // In a viewport too small for all the names, keep the marker reachable.
  return { pin: origin, label: labelsAt(origin).find(r => r.left >= area.left && r.right <= area.right) ?? labelsAt(origin)[0] };
}
