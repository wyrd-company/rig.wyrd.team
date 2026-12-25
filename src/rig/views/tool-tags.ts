// Where a rack's names stand: each over the name painted under its tool, whole,
// and no two touching. docs/features/a-leg-or-a-rack.yml has the rule. Plain
// arithmetic, in pixels of the picture.

import { clamp, type Bounds } from "../marker-layout.ts";

export type Tag = {
  /** The middle of the painted name. */
  x: number;
  y: number;
  /** The tag's own size, around its name. */
  width: number;
  height: number;
  /** How wide the painted name is that it hides. */
  covers: number;
  /** How far its tool is from the camera, where the stage knows. */
  away: number;
};

/** The room between two tags, and how far one moves to make it. */
const GAP = 2, REACH = 8;

/** The middle of each tag and its width, or null for one that has no place. */
export function placeTags(tags: readonly Tag[], area: Bounds): ({ x: number; y: number; width: number } | null)[] {
  const natural = tags.map(({ x, y, width, height }) => ({
    x: clamp(x, area.left + width / 2, area.right - width / 2),
    y: clamp(y, area.top + height / 2, area.bottom - height / 2),
  }));
  const placed: ({ x: number; y: number } | null)[] = natural.map((at) => ({ ...at }));
  /** How much room there is between two, sideways, or null where one is above the other. */
  const between = (i: number, j: number) => {
    const a = placed[i]!, b = placed[j]!;
    if (Math.abs(a.y - b.y) >= (tags[i].height + tags[j].height) / 2 + GAP) return null;
    return Math.abs(a.x - b.x) - (tags[i].width + tags[j].width) / 2 - GAP;
  };
  const free = (i: number) => placed.every((other, j) => {
    const room = other && j !== i ? between(i, j) : null;
    return room === null || room > -0.01;
  });
  /** How far tag i can still go to a side before it is cut, or has gone its 8 pixels. */
  const reach = (i: number, side: -1 | 1) => {
    const { x } = placed[i]!, half = tags[i].width / 2;
    return Math.max(0, Math.min(REACH - side * (x - natural[i].x), side < 0 ? x - half - area.left : area.right - half - x));
  };
  const order = tags.map((_, i) => i).sort((a, b) => tags[a].x - tags[b].x);
  for (const [n, i] of order.entries()) for (const j of order.slice(n + 1)) {
    if (!placed[i] || !placed[j]) continue;
    const room = between(i, j);
    if (room === null || room > -0.01) continue;
    const most = { i: reach(i, -1), j: reach(j, 1) };
    // Both move alike, and one goes further where the other cannot.
    const left = clamp(-room / 2, Math.max(0, -room - most.j), most.i), was = [placed[i], placed[j]] as const;
    placed[i] = { ...was[0]!, x: was[0]!.x - left };
    placed[j] = { ...was[1]!, x: was[1]!.x - room - left };
    if (left <= most.i && -room - left <= most.j + 0.01 && free(i) && free(j)) continue;
    [placed[i], placed[j]] = was;
    // The one further from the camera gives way, or of a level pair the later.
    placed[tags[i].away > tags[j].away + 0.01 ? i : j] = null;
  }
  // Each then widens over its painted name, as far as the next tag or the edge.
  const wide = placed.map((at, i) => at && { left: at.x - tags[i].width / 2, right: at.x + tags[i].width / 2 });
  for (const [i, box] of wide.entries()) {
    if (!box) continue;
    const beside = wide.filter((other, j): other is NonNullable<typeof other> => !!other && j !== i && between(i, j) !== null);
    box.left = Math.min(box.left, Math.max(tags[i].x - tags[i].covers / 2, area.left, ...beside.filter((o) => o.right <= box.left).map((o) => o.right + GAP)));
    box.right = Math.max(box.right, Math.min(tags[i].x + tags[i].covers / 2, area.right, ...beside.filter((o) => o.left >= box.right).map((o) => o.left - GAP)));
  }
  return placed.map((at, i) => {
    const box = wide[i];
    return at && box && { x: (box.left + box.right) / 2, y: at.y, width: box.right - box.left };
  });
}
