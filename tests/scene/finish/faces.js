// The largest flat face in a picture with nothing on it.
// design/briefs/finish-rules.md, "No large face is bare", gives the figures.

/** The thinnest a seam, a fixing or a letter may be drawn and still break a face. */
export const THIN = 1.5;
/** The longest gap in a row of fixings that still cuts a face along its line,
 * and the largest thing that counts as a fixing. */
export const GAP = 40;

/** How thick each piece of a mesh is drawn, in pixels: the lesser side of the
 * strip that has its outline and its area. */
export function thickness({ triangles, edges, pieces }, placed) {
  const area = new Float64Array(pieces), outline = new Float64Array(pieces), open = new Uint8Array(pieces);
  const signed = new Float64Array(triangles.length);
  for (const [i, { corners: [a, b, c], piece }] of triangles.entries()) {
    const x = placed[3 * a], y = placed[3 * a + 1];
    signed[i] = ((placed[3 * b] - x) * (placed[3 * c + 1] - y) - (placed[3 * b + 1] - y) * (placed[3 * c] - x)) / 2;
    area[piece] += Math.abs(signed[i]);
  }
  for (const { u, v, first, other } of edges) {
    if (other === null) open[triangles[first].piece] = 1;
    if (other === null || (signed[first] > 0) !== (signed[other] > 0))
      outline[triangles[first].piece] += Math.hypot(placed[3 * u] - placed[3 * v], placed[3 * u + 1] - placed[3 * v + 1]);
  }
  return area.map((sum, piece) => {
    // The front and the back of a closed piece fall on the same pixels.
    const covered = open[piece] ? sum : sum / 2, half = outline[piece] / 2;
    return (half - Math.sqrt(Math.max(0, half * half - 4 * covered))) / 2;
  });
}

/** Every unbroken stretch in a picture of faces, largest first, and the picture
 * with each pixel's stretch. `same(a, b)` says whether two faces that touch show
 * nothing between them. */
export function stretches({ width, height, face }, same = () => false) {
  const label = new Int32Array(width * height).fill(-1), queue = new Int32Array(width * height), found = [];
  for (let i = 0; i < face.length; i++) {
    if (face[i] < 0 || label[i] >= 0) continue;
    const id = found.length;
    let tail = 0, left = width, right = 0, top = height, bottom = 0;
    label[queue[tail++] = i] = id;
    for (let head = 0; head < tail; head++) {
      const at = queue[head], own = face[at], x = at % width, y = (at - x) / width;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      for (let side = 0; side < 4; side++) {
        if (side === 0 ? x === 0 : side === 1 ? x === width - 1 : side === 2 ? y === 0 : y === height - 1) continue;
        const to = side === 0 ? at - 1 : side === 1 ? at + 1 : side === 2 ? at - width : at + width;
        if (label[to] < 0 && face[to] >= 0 && (face[to] === own || same(own, face[to]))) label[queue[tail++] = to] = id;
      }
    }
    found.push({ id, at: i, face: face[i], area: tail, box: [left, top, right, bottom] });
  }
  return { label, found: found.sort((a, b) => b.area - a.area) };
}

/** The area of the largest part of a stretch once each row of fixings on it has
 * cut it along its line. A row is three or more small things, in line, with no
 * gap over `GAP`. It cuts on past its last one where the edge is as near.
 * `letter(pixel)` says whether what a pixel shows is lettering. A word takes out
 * its own strokes and leaves the face in one piece. */
export function cutByRows({ label, width }, { id, area, box: [left, top, right, bottom] }, letter = () => false) {
  // The stretch alone, with a border of one pixel round it.
  const w = right - left + 3, h = bottom - top + 3, face = new Int32Array(w * h);
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++)
    face[(y - top + 1) * w + x - left + 1] = label[y * width + x] === id ? 1 : 0;
  // The first other thing found from the corner is all that lies round it.
  const outside = stretches({ width: w, height: h, face });
  const ring = outside.label[0], marks = outside.found.filter(s => !s.face && s.id !== ring && !letter((top + Math.floor(s.at / w) - 1) * width + left + s.at % w - 1)).map(s => ({
    x: (s.box[0] + s.box[2]) / 2, y: (s.box[1] + s.box[3]) / 2, wide: s.box[2] - s.box[0] + 1, high: s.box[3] - s.box[1] + 1,
  })).filter(m => m.wide <= GAP && m.high <= GAP);
  if (marks.length < 3) return area;
  // How far a mark reaches from its middle along a line.
  const reach = (m, dx, dy) => Math.min(m.wide / 2 / Math.abs(dx), m.high / 2 / Math.abs(dy));
  const cut = (x, y, dx, dy, far) => {
    for (let s = 0; s <= far; s += 0.5) {
      const at = Math.round(y + s * dy) * w + Math.round(x + s * dx);
      face[at] = 0;
      // A slanting line of single pixels is not a wall to a step sideways.
      face[at + (Math.abs(dx) > Math.abs(dy) ? w : 1)] = 0;
    }
  };
  const links = [];
  for (const [i, a] of marks.entries()) for (const [j, b] of marks.entries()) {
    const far = Math.hypot(b.x - a.x, b.y - a.y), dx = (b.x - a.x) / far, dy = (b.y - a.y) / far;
    if (i !== j && far - reach(a, dx, dy) - reach(b, dx, dy) <= GAP) links.push({ from: a, to: b, dx, dy, far });
  }
  const leaving = Map.groupBy(links, link => link.from), inLine = Math.cos(20 * Math.PI / 180);
  let any = false;
  for (const a of links) for (const b of leaving.get(a.to) ?? []) {
    if (a.dx * b.dx + a.dy * b.dy < inLine) continue;
    any = true;
    cut(a.from.x, a.from.y, a.dx, a.dy, a.far);
    cut(b.from.x, b.from.y, b.dx, b.dy, b.far);
    const last = b.to, start = reach(last, b.dx, b.dy);
    for (let s = start + 1; s <= start + GAP + 1; s++) {
      const x = Math.round(last.x + s * b.dx), y = Math.round(last.y + s * b.dy);
      if (x < 0 || y < 0 || x >= w || y >= h) break;
      if (outside.label[y * w + x] === ring) { cut(last.x, last.y, b.dx, b.dy, s); break; }
    }
  }
  return any ? stretches({ width: w, height: h, face }).found.find(s => s.face)?.area ?? 0 : area;
}
