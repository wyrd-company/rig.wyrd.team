// A fallback for crowded pictures. On each axis an edge means
// "the second origin is at least this far past the first". Origin 0 is the
// picture edge. Closing the distance matrix gives both the smallest valid
// coordinates and an immediate contradiction for a positive-length cycle.
import type { MarkSize } from "./marker-layout.ts";

type Axis = 0 | 1;
type Edge = { axis: Axis; from: number; to: number; distance: number };
type Choice = Edge[];
type Rule = Choice[];
type Distances = [Float64Array, Float64Array];

function edge(axis: Axis, from: number, to: number, distance: number): Edge {
  return { axis, from, to, distance };
}
function offset(axis: Axis, from: number, to: number, distance: number): Choice {
  return [edge(axis, from, to, distance), edge(axis, to, from, -distance)];
}

/** Find an arrangement in continuous CSS coordinates. There is no raster
 * step or retry limit. The finite branches are four sides per name, three
 * alignments for its clamped centre, and four separating directions per
 * pair of boxes. A site wire has at most five steps. */
export function packCaptions(marks: MarkSize[], width: number, height: number) {
  const sizes = marks.flatMap(m => [m.pin, m.text]);
  const count = sizes.length + 1;
  const extent = [width, height];
  const boxes = sizes.map(s => [s.width, s.height]);
  // Even before attachment, every rectangle must fit. Rectangles wider
  // than half the sheet must stack vertically (likewise for tall ones).
  if (sizes.some(s => s.width > width || s.height > height) ||
      sizes.reduce((a, s) => a + (s.width + 2) * (s.height + 2), 0) > (width + 2) * (height + 2)) return;
  for (const axis of [0, 1] as const) {
    const stacked = boxes.filter(b => 2 * (b[axis] + 2) > extent[axis] + 2);
    if (stacked.reduce((a, b) => a + b[1 - axis] + 2, 0) > extent[1 - axis] + 2) return;
  }

  const initial: Distances = [new Float64Array(count * count), new Float64Array(count * count)];
  for (const axis of [0, 1] as const) {
    const d = initial[axis];
    d.fill(-Infinity);
    d[0] = 0;
    for (let i = 1; i < count; i++) {
      d[i] = 0;
      const limit = extent[axis] - boxes[i - 1][axis];
      for (let j = 0; j < count; j++) d[i * count + j] = i === j ? 0 : -limit;
    }
  }

  const rules: Rule[] = [];
  for (let i = 1; i < count; i += 2) {
    const sides: Rule = [];
    for (const side of [0, 1, 2, 3]) {
      const axis = (side < 2 ? 0 : 1) as Axis, cross = (1 - axis) as Axis;
      const pin = boxes[i - 1], name = boxes[i];
      if (pin[axis] + 4 + name[axis] > extent[axis]) continue;
      const along = offset(axis, i, i + 1, side === 0 || side === 3 ? pin[axis] + 4 : -name[axis] - 4);
      const centre = (pin[cross] - name[cross]) / 2;
      sides.push([...along, ...offset(cross, i, i + 1, centre)]);
      if (centre >= 0) continue;
      const far = extent[cross] - name[cross];
      sides.push([...along, ...offset(cross, 0, i + 1, 0), edge(cross, i, 0, centre)]);
      sides.push([...along, ...offset(cross, 0, i + 1, far), edge(cross, 0, i, far - centre)]);
    }
    if (!sides.length) return;
    rules.push(sides);
  }
  for (let i = 1; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (i % 2 && j === i + 1) continue; // attachment already separates this pair
      const gap = i % 2 && j % 2 ? 8 : 2;
      const separation: Rule = [];
      for (const axis of [0, 1] as const) {
        if (boxes[i - 1][axis] + boxes[j - 1][axis] + gap > extent[axis]) continue;
        separation.push([edge(axis, i, j, boxes[i - 1][axis] + gap)], [edge(axis, j, i, boxes[j - 1][axis] + gap)]);
      }
      if (!separation.length) return;
      rules.push(separation);
    }
  }

  function impose(state: Distances, choice: Choice) {
    const next: Distances = [...state];
    for (const { axis, from, to, distance } of choice) {
      let d = next[axis];
      if (d[from * count + to] >= distance - 1e-8) continue;
      if (d[to * count + from] + distance > 1e-8) return;
      if (d === state[axis]) d = next[axis] = d.slice();
      // The old graph is closed. Every new longest path traverses the
      // added edge once; visiting it twice cannot increase the distance.
      for (let i = 0; i < count; i++) {
        const prefix = d[i * count + from] + distance;
        if (prefix <= d[i * count + to]) continue;
        for (let j = 0; j < count; j++) {
          const through = prefix + d[to * count + j];
          if (through > d[i * count + j]) d[i * count + j] = through;
        }
      }
    }
    return next;
  }

  function search(state: Distances): Distances | undefined {
    let branch: Choice[] | undefined;
    for (const rule of rules) {
      // The first row holds the current solution relative to origin 0.
      if (rule.some(c => c.every(e => state[e.axis][e.to] - state[e.axis][e.from] >= e.distance - 1e-8))) continue;
      const choices = rule.filter(c => c.every(e => state[e.axis][e.to * count + e.from] + e.distance <= 1e-8));
      if (!choices.length) return;
      if (!branch || choices.length < branch.length) branch = choices;
      if (branch.length === 1) break;
    }
    if (!branch) return state;
    for (const choice of branch) {
      const next = impose(state, choice);
      const found = next && search(next);
      if (found) return found;
    }
  }
  const answer = search(initial);
  if (!answer) return;
  return marks.map((_, i) => ({ left: answer[0][2 * i + 1], top: answer[1][2 * i + 1],
    labelLeft: answer[0][2 * i + 2], labelTop: answer[1][2 * i + 2] }));
}
