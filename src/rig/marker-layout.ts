/** All coordinates are CSS pixels in the picture, measured from the callout layer. */
export type Bounds = { left: number; top: number; right: number; bottom: number };
type Size = { width: number; height: number };
type Rect = Bounds & Size;
type Mark = { x: number; y: number; pin: Size };
export type Name = { text: Size; edge: boolean; step: boolean; chosen: boolean };
type Placement = { pin: Rect; dx: number; dy: number };
export type NamePlace = { side: number; box: Rect };

function rect(left: number, top: number, width: number, height: number): Rect {
  return { left, top, right: left + width, bottom: top + height, width, height };
}

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function apart(a: Rect, b: Rect, gap: number) {
  return a.right + gap <= b.left || b.right + gap <= a.left || a.bottom + gap <= b.top || b.bottom + gap <= a.top;
}

function labelsAt(pin: Rect, text: Size, area: Bounds) {
  const left = clamp(pin.left + (pin.width - text.width) / 2, area.left, area.right - text.width);
  const top = pin.top + (pin.height - text.height) / 2;
  return [
    rect(pin.right + 4, top, text.width, text.height),
    rect(pin.left - 4 - text.width, top, text.width, text.height),
    rect(left, pin.top - 4 - text.height, text.width, text.height),
    rect(left, pin.bottom + 4, text.width, text.height),
  ];
}

/** The chosen name gets first use of the clear area, followed by edge names in step order.
 * `clear` is what else stands over the picture there. */
export function placeNames(pins: Rect[], names: Name[], area: Bounds, prior: (NamePlace | null)[] = [], clear: Rect[] = []) {
  const placed: (NamePlace | null)[] = pins.map(() => null);
  const occupied = [...pins, ...clear];
  const order = pins.map((_, i) => i).sort((a, b) => Number(names[b].chosen) - Number(names[a].chosen));
  for (const i of order) {
    const name = names[i];
    if (name.step && !name.chosen && !name.edge) continue;
    const boxes = labelsAt(pins[i], name.text, area);
    const previous = prior[i];
    const sides = [0, 1, 2, 3];
    if (previous) sides.unshift(...sides.splice(previous.side, 1));
    const side = sides.find(s => {
      const b = boxes[s];
      return b.left >= area.left && b.right <= area.right && b.top >= area.top && b.bottom <= area.bottom
        && occupied.every(other => apart(b, other, 2));
    });
    if (side === undefined) continue;
    const box = boxes[side];
    placed[i] = { side, box };
    occupied.push(box);
  }
  return placed;
}

/** Prefer a leader that clears the other discs. The fitting itself can be
 * underneath one, so clearance is a preference after the hard spacing rules. */
function clearLeader(x: number, y: number, pin: Rect, others: Placement[]) {
  const vx = pin.left + pin.width / 2 - x, vy = pin.top + pin.height / 2 - y;
  const length2 = vx * vx + vy * vy;
  if (length2 < 1) return true;
  return others.every(({ pin: other }) => {
    const ox = other.left + other.width / 2 - x, oy = other.top + other.height / 2 - y;
    const t = clamp((ox * vx + oy * vy) / length2, 0, 1);
    return Math.hypot(ox - t * vx, oy - t * vy) >= other.width / 2 + 3;
  });
}

function place(mark: Mark, area: Bounds, previous: Placement[], clear: Rect[]): Placement | undefined {
  const { x, y, pin: size } = mark;
  let reserve: Placement | undefined;
  function at(dx: number, dy: number) {
    const pin = rect(clamp(x + dx - size.width / 2, area.left, area.right - size.width),
      clamp(y + dy - size.height / 2, area.top, area.bottom - size.height), size.width, size.height);
    if (pin.right > area.right || pin.bottom > area.bottom || previous.some(p => !apart(pin, p.pin, 8))
      || clear.some(box => !apart(pin, box, 4))) return;
    const candidate = { pin, dx, dy };
    if (clearLeader(x, y, pin, previous)) return candidate;
    reserve ??= candidate;
  }
  const origin = at(0, 0);
  if (origin) return origin;
  // Past every other disc, and past what stands over the picture.
  const reach = (previous.length + 1) * (Math.max(size.width, size.height) + 8)
    + Math.max(0, ...clear.map(box => Math.max(box.width, box.height)));
  for (let radius = 8; radius <= reach + 8; radius += 8) {
    const count = Math.ceil(2 * Math.PI * radius / 8);
    for (let i = 0; i < count; i++) {
      const angle = i * 2 * Math.PI / count;
      const found = at(radius * Math.cos(angle), radius * Math.sin(angle));
      if (found) return found;
    }
    if (reserve && radius > Math.hypot(reserve.dx, reserve.dy) + 32) break;
  }
  return reserve;
}

/** `clear` is what stands over the picture and no disc is to touch. Where there is
 * no room beside it, a disc stands on it. */
export function placeMarkers(marks: Mark[], area: Bounds, clear: Rect[] = []): Placement[] {
  if (!marks.length) return [];
  const { width, height } = marks[0].pin;
  const columns = Math.floor((area.right - area.left + 8) / (width + 8));
  const rows = Math.floor((area.bottom - area.top + 8) / (height + 8));
  if (columns * rows < marks.length) return [];
  const pins: Placement[] = [];
  for (const m of marks) {
    const placement = place(m, area, pins, clear) ?? (clear.length ? place(m, area, pins, []) : undefined);
    if (!placement) {
      // A greedy disc can divide the remaining space. Equally sized steps
      // always fit this grid when the capacity check above succeeds.
      return marks.map((m, i) => {
        const pin = rect(area.left + (i % columns) * (width + 8), area.top + Math.floor(i / columns) * (height + 8), width, height);
        return { pin, dx: pin.left + width / 2 - m.x, dy: pin.top + height / 2 - m.y };
      });
    }
    pins.push(placement);
  }
  return pins;
}
