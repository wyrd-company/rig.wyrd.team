// Where a part is in a rendered frame: the fit that places a picture in a
// box, and the one decoder of a record's entry. A copy of the proof's
// src/proof/frame-fit.js, typed, with the decoder given the design's name.
// Plain TypeScript with no imports, so the browser bundle, the Astro pages
// and Node scripts share it.
//
// Nothing reads a record's entry but `fixFrom`: the frames stage, the page
// template's markers and `shotFor` in the build all go through it.

export type FrameSet = "desk" | "phone";
export type Fix = { x: number; y: number; seen: "seen" | "covered" | "off"; edge: [number, number] | null; route?: [number, number][] };
export type Box = { width: number; height: number; clear: { top: number; right: number; bottom: number; left: number } };
/** A record's entry: x and y as fractions of the picture, and 1 where the
 * part index read the part at that point. */
// Wire fittings also carry the projected route toward the next fitting. Older
// records (and ordinary parts) use the direction from the picture centre.
export type Entry = [number, number, 0 | 1, ([number, number][])?];
export type FrameRecord = {
  key: string;
  set: FrameSet;
  file: string;
  width: number;
  height: number;
  bytes: number;
  /** Absent when the encoder used the pinned toolchain quality. */
  quality?: number;
  focal: [number, number];
  parts: Record<string, Entry>;
};
/** A picture placed in a box: its rectangle, and the clear area's edges. */
export type Fitted = { x: number; y: number; w: number; h: number; left: number; right: number; top: number; bottom: number };

/** `fit` from the-scene: scales the picture to cover the clear area, puts
 * its focal point at that area's centre, and limits the shift so the
 * picture's edge never shows inside it. */
export function fit(picture: { width: number; height: number; focal: [number, number] }, box: Box): Fitted {
  const left = box.clear.left, right = box.width - box.clear.right;
  const top = box.clear.top, bottom = box.height - box.clear.bottom;
  const scale = Math.max((right - left) / picture.width, (bottom - top) / picture.height);
  const w = picture.width * scale, h = picture.height * scale;
  const x = Math.min(left, Math.max(right - w, (right + left) / 2 - w * picture.focal[0]));
  const y = Math.min(top, Math.max(bottom - h, (bottom + top) / 2 - h * picture.focal[1]));
  return { x, y, w, h, left, right, top, bottom };
}

/** The one decoder: a record's entry, placed by `fit`, as the same `Fix` the
 * live stage reports. Off when the point falls outside the clear area, with
 * the point on that area's border toward it. */
export function fixFrom(entry: Entry, placed: Fitted): Fix {
  const [u, v, flag] = entry;
  const x = placed.x + u * placed.w, y = placed.y + v * placed.h;
  const { left, right, top, bottom } = placed;
  if (x >= left && x <= right && y >= top && y <= bottom)
    return { x, y, seen: flag ? "seen" : "covered", edge: null };
  let ax = x, ay = y;
  for (const [u, v] of entry[3] ?? []) {
    const bx = placed.x + u * placed.w, by = placed.y + v * placed.h;
    // First crossing travelling from the fitting toward the visible cable.
    const dx = bx - ax, dy = by - ay;
    for (const border of [left, right]) {
      const t = (border - ax) / dx, at = ay + t * dy;
      if (t >= 0 && t <= 1 && at >= top && at <= bottom && (border === left ? dx > 0 : dx < 0))
        return { x, y, seen: "off", edge: [border, at] };
    }
    for (const border of [top, bottom]) {
      const t = (border - ay) / dy, at = ax + t * dx;
      if (t >= 0 && t <= 1 && at >= left && at <= right && (border === top ? dy > 0 : dy < 0))
        return { x, y, seen: "off", edge: [at, border] };
    }
    ax = bx; ay = by;
  }
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  const t = Math.min(
    (right - left) / (2 * Math.abs(x - cx) || 1),
    (bottom - top) / (2 * Math.abs(y - cy) || 1),
  );
  return { x, y, seen: "off", edge: [cx + (x - cx) * t, cy + (y - cy) * t] };
}

export function edgeSide(fix: Fix, area: Pick<Fitted, "left" | "right" | "top" | "bottom">) {
  if (!fix.edge) return;
  const [x, y] = fix.edge;
  if (Math.abs(x - area.left) < 0.01) return "left";
  if (Math.abs(x - area.right) < 0.01) return "right";
  return Math.abs(y - area.top) < 0.01 ? "top" : "bottom";
}

/** The picture's own box: shown whole, at its own size, nothing covering it.
 * The page template and the build read a record this way. */
export const wholeBox = (picture: { width: number; height: number }): Box => ({
  width: picture.width, height: picture.height, clear: { top: 0, right: 0, bottom: 0, left: 0 },
});
