import { packCaptions } from "./caption-packing.ts";

/** All coordinates are CSS pixels in the picture, measured from the callout layer. */
export type Bounds = { left: number; top: number; right: number; bottom: number };
type Size = { width: number; height: number };
type Rect = Bounds & Size;
export type MarkSize = { x: number; y: number; pin: Size; text: Size };
type GridSlot = { edge: number; fromRight: boolean; rowOffset: number; rows: number; minimumRow: number };
export type Placement = { pin: Rect; label: Rect | null; dx: number; dy: number; side: number; grid?: GridSlot };

function rect(left: number, top: number, width: number, height: number): Rect {
  return { left, top, right: left + width, bottom: top + height, width, height };
}

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function apart(a: Rect, b: Rect, gap: number) {
  return a.right + gap <= b.left || b.right + gap <= a.left || a.bottom + gap <= b.top || b.bottom + gap <= a.top;
}

function labelsAt(pin: Rect, text: Size, area: Bounds) {
  const left = clamp(pin.left + (pin.width - text.width) / 2, area.left, area.right - text.width);
  const top = clamp(pin.top + (pin.height - text.height) / 2, area.top, area.bottom - text.height);
  return [
    rect(pin.right + 4, top, text.width, text.height),
    rect(pin.left - 4 - text.width, top, text.width, text.height),
    rect(left, pin.top - 4 - text.height, text.width, text.height),
    rect(left, pin.bottom + 4, text.width, text.height),
  ];
}

function caption(pin: Rect, text: Size, area: Bounds, others: Placement[]) {
  const labels = labelsAt(pin, text, area);
  const side = labels.findIndex(b => b.left >= area.left && b.right <= area.right && b.top >= area.top && b.bottom <= area.bottom
    && others.every(p => apart(b, p.pin, 2) && (!p.label || apart(b, p.label, 2))));
  return { side, label: labels[side] ?? null };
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

function place(mark: MarkSize, area: Bounds, previous: Placement[], withLabel: boolean): Placement | undefined {
  const { x, y, pin: size, text } = mark;
  let reserve: Placement | undefined;
  function at(dx: number, dy: number) {
    const pin = rect(clamp(x + dx - size.width / 2, area.left, area.right - size.width),
      clamp(y + dy - size.height / 2, area.top, area.bottom - size.height), size.width, size.height);
    if (pin.right > area.right || pin.bottom > area.bottom || previous.some(p => !apart(pin, p.pin, 8) || (p.label && !apart(pin, p.label, 2)))) return;
    const c = withLabel ? caption(pin, text, area, previous) : { label: null, side: -1 };
    if (withLabel && !c.label) return;
    const candidate = { pin, dx, dy, ...c };
    if (clearLeader(x, y, pin, previous)) return candidate;
    reserve ??= candidate;
  }
  const origin = at(0, 0);
  if (origin) return origin;
  const reach = Math.hypot(area.right - area.left, area.bottom - area.top);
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

export function placeMarkers(marks: MarkSize[], area: Bounds, search: "quick" | "complete" = "complete"): Placement[] {
  if (!marks.length) return [];
  const width = area.right - area.left, height = area.bottom - area.top;
  const columns = Math.floor((width + 8) / (marks[0].pin.width + 8));
  const rowsAvailable = Math.floor((height + 8) / (marks[0].pin.height + 8));
  // A group is either one part or a wire of equally sized step discs.
  // At extreme zoom the numbered reading list can be the only surface.
  if (columns * rowsAvailable < marks.length) return [];
  function attempt(first: number, withLabel: boolean) {
    const order: Placement[] = [];
    const result: Placement[] = [];
    for (let i = 0; i < marks.length; i++) {
      const index = (first + i) % marks.length;
      const placement = place(marks[index], area, order, withLabel);
      if (!placement) return;
      order.push(placement);
      result[index] = placement;
    }
    return result;
  }
  // Give a crowded fitting the first choice if the earlier captions have
  // boxed it in. Keep the original numbering and DOM order throughout.
  for (let first = 0; first < marks.length; first++) {
    const result = attempt(first, true);
    if (result) return result;
  }
  // Pack a crowded group into rows. Try each row count and align each
  // group against either side. The pin rows keep their eight-pixel gutters.
  // This reflows the whole group when no greedy order can keep all names.
  let packed: Placement[] | undefined;
  for (let rows = 1; rows <= marks.length; rows++) {
    const columns = Math.ceil(marks.length / rows);
    const cell = (area.right - area.left) / columns;
    const rowHeight = Math.max((area.bottom - area.top) / rows, Math.max(...marks.map(m => m.pin.height)) + 8);
    for (const alignRight of [false, true]) {
      const pins = marks.map((m, i) => {
        const col = i % columns, row = Math.floor(i / columns);
        const x = area.left + cell * (alignRight ? col + 1 : col) + (alignRight ? -1 : 1) * m.pin.width / 2;
        const y = (area.top + area.bottom) / 2 + (row - (rows - 1) / 2) * rowHeight;
        return { pin: rect(x - m.pin.width / 2, y - m.pin.height / 2, m.pin.width, m.pin.height),
          dx: x - m.x, dy: y - m.y, side: -1, label: null,
          grid: { edge: (alignRight ? col + 1 : col) / columns, fromRight: alignRight, rowOffset: row - (rows - 1) / 2, rows, minimumRow: m.pin.height + 8 },
        } as Placement;
      });
      if (pins.some(({ pin }, i) => pin.left < area.left || pin.right > area.right || pin.top < area.top || pin.bottom > area.bottom
        || pins.slice(0, i).some(p => !apart(pin, p.pin, 8)))) continue;
      for (const [i, p] of pins.entries()) Object.assign(p, caption(p.pin, marks[i].text, area, pins.filter(other => other !== p)));
      if (pins.every(p => p.label)) return pins;
      if (!packed || pins.filter(p => p.label).length > packed.filter(p => p.label).length) packed = pins;
    }
  }
  if (search === "complete") {
    const full = packCaptions(marks, width, height);
    if (full) {
      const result = full.map(({ left, top, labelLeft, labelTop }, i) => {
        const m = marks[i];
        const pin = rect(area.left + left, area.top + top, m.pin.width, m.pin.height);
        const labels = labelsAt(pin, m.text, area);
        const side = labels.findIndex(b => Math.abs(b.left - area.left - labelLeft) < 1e-6 && Math.abs(b.top - area.top - labelTop) < 1e-6);
        return { pin, label: labels[side], side, dx: pin.left + pin.width / 2 - m.x, dy: pin.top + pin.height / 2 - m.y };
      });
      // Moving one caption can free the preferred side for another.
      // Each move strictly improves one side, so this loop terminates.
      let improved;
      do {
        improved = false;
        for (const [i, p] of result.entries()) {
          const next = caption(p.pin, marks[i].text, area, result.filter(other => other !== p));
          if (next.label && next.side < p.side) {
            Object.assign(p, next);
            improved = true;
          }
        }
      } while (improved);
      return result;
    }
  }
  // Reserve the discs before spending the remaining space on captions.
  // The numbered step links retain their accessible names in a tight crop.
  const pins = attempt(0, false);
  if (!pins) return packed ?? [];
  for (const [i, p] of pins.entries()) {
    Object.assign(p, caption(p.pin, marks[i].text, area, pins.filter(other => other !== p)));
  }
  return packed && packed.filter(p => p.label).length > pins.filter(p => p.label).length ? packed : pins;
}
