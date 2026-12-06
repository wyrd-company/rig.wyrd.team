// An independent feasibility witness for the short-picture browser tests.
// Enumerate pin slots on a coarse lattice, including edge-aligned rows and
// columns. Try every caption side, and backtrack over the remaining marks.
// A successful witness proves the names fit even if the site hid them.
type Size = { width: number; height: number };
type Box = Size & { x: number; y: number };
type Pair = { pin: Box; name: Box };
export function captionWitness(area: Size, marks: { pin: Size; text: Size }[]) {
  function coordinates(span: number, pin: number, label: number) {
    const far = span - pin;
    const values = new Set<number>();
    for (let i = 0; i <= 8; i++) values.add(far * i / 8);
    for (let i = 0; i <= far; i += pin + 8) { values.add(i); values.add(far - i); }
    // Include edge slots for a name and its 4px attachment, with or
    // without the 2px gutter, and for aligned or centred box edges.
    for (const size of [label + 4, label + 6, label - pin, (label - pin) / 2]) {
      if (size <= 0 || size > far) continue;
      values.add(size); values.add(far - size);
    }
    return [...values];
  }
  const inside = (b: Box) => b.x >= 0 && b.y >= 0 && b.x + b.width <= area.width && b.y + b.height <= area.height;
  const apart = (a: Box, b: Box, gap: number) => a.x + a.width + gap <= b.x || b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y || b.y + b.height + gap <= a.y;
  const compatible = (a: Pair, b: Pair) => apart(a.pin, b.pin, 8) && apart(a.name, b.pin, 2) && apart(a.pin, b.name, 2) && apart(a.name, b.name, 2);
  const options = marks.map(({ pin, text }) => {
    const choices: Pair[] = [];
    for (const y of coordinates(area.height, pin.height, text.height)) for (const x of coordinates(area.width, pin.width, text.width)) {
      const midX = Math.max(0, Math.min(x + (pin.width - text.width) / 2, area.width - text.width));
      const midY = Math.max(0, Math.min(y + (pin.height - text.height) / 2, area.height - text.height));
      for (const [nx, ny] of [[x + pin.width + 4, midY], [x - text.width - 4, midY], [midX, y - text.height - 4], [midX, y + pin.height + 4]]) {
        const name = { ...text, x: nx, y: ny };
        if (inside(name)) choices.push({ pin: { ...pin, x, y }, name });
      }
    }
    return choices;
  });
  function visit(remaining: Pair[][]): boolean {
    if (!remaining.length) return true;
    remaining.sort((a, b) => a.length - b.length);
    const [next, ...others] = remaining;
    return next.some(pair => visit(others.map(choices => choices.filter(c => compatible(c, pair)))));
  }
  return visit(options);
}
