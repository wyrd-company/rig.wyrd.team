export function fit(record, box) {
  const { width, height, clear = {} } = box;
  const left = clear.left || 0,
    right = width - (clear.right || 0);
  const top = clear.top || 0,
    bottom = height - (clear.bottom || 0);
  // Size the image to the exposed window. The sheet covers the unused pixels.
  const scale = Math.max(
    (right - left) / record.width,
    (bottom - top) / record.height,
  );
  const w = record.width * scale,
    h = record.height * scale;
  const focal = record.focal;
  const x = Math.min(
    left,
    Math.max(right - w, (right + left) / 2 - w * focal[0]),
  );
  const y = Math.min(
    top,
    Math.max(bottom - h, (bottom + top) / 2 - h * focal[1]),
  );
  return { x, y, w, h, left, right, top, bottom };
}
export function fix(x, y, visible, box) {
  const { left, right, top, bottom } = box;
  if (x >= left && x < right && y >= top && y < bottom)
    return { x, y, seen: visible ? "seen" : "covered", edge: null };
  const cx = (left + right) / 2,
    cy = (top + bottom) / 2;
  const t = Math.min(
    (right - left) / (2 * Math.abs(x - cx)),
    (bottom - top) / (2 * Math.abs(y - cy)),
  );
  return { x, y, seen: "off", edge: [cx + (x - cx) * t, cy + (y - cy) * t] };
}
