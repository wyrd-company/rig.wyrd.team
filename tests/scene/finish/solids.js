// What a mesh is made of, as the finish table reads it: flat faces, separate
// pieces, edges, and the edges that are drawn round a curve. All of it is in
// the frame of the moving root the mesh hangs on, in metres, so one reading
// serves every pose.
import { Vector3 } from "three";

const FLAT = 0.999995; // the renderer's own test for two triangles of one face
export const CREASE = 0.69; // and for a fold that is drawn as a line
const degrees = Math.PI / 180;
const EVEN = Math.cos(0.5 * degrees); // two corners shaded alike
// A shape of five sides or fewer turns by 72 degrees or more at each corner.
// Nobody means it as a round one.
const WIDEST_TURN = 62 * degrees, LEAST_TURN = 0.5 * degrees;

/** The welded corners, faces, pieces and edges of a geometry, moved by `transform`. */
export function solid(geometry, transform) {
  const position = geometry.attributes.position, normals = geometry.attributes.normal;
  const count = geometry.index?.count ?? position.count;
  const corner = i => geometry.index ? geometry.index.getX(i) : i;
  const welded = new Map(), points = [], at = new Int32Array(position.count), p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(transform);
    // To a tenth of a millimetre, as the renderer welds them.
    const key = Math.round(p.x * 1e4) + "," + Math.round(p.y * 1e4) + "," + Math.round(p.z * 1e4);
    let k = welded.get(key);
    if (k === undefined) { welded.set(key, k = points.length); points.push(p.clone()); }
    at[i] = k;
  }
  const mirrored = transform.determinant() < 0;
  const triangles = [], edges = new Map(), side = new Vector3();
  for (let i = 0; i < count; i += 3) {
    const raw = [corner(i), corner(i + 1), corner(i + 2)];
    if (mirrored) raw.reverse();
    const [a, b, c] = raw.map(k => at[k]);
    if (a === b || b === c || c === a) continue;
    const normal = new Vector3().subVectors(points[b], points[a]).cross(side.subVectors(points[c], points[a])).normalize();
    const index = triangles.length;
    triangles.push({ corners: [a, b, c], raw, normal, face: -1, piece: -1 });
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = Math.min(u, v) * points.length + Math.max(u, v), edge = edges.get(key);
      if (edge) edge.other ??= index;
      else edges.set(key, { u, v, first: index, other: null });
    }
  }
  const list = [...edges.values()];
  const join = same => {
    const parent = triangles.map((_, i) => i);
    const root = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    for (const e of list) if (e.other !== null && same(e)) parent[root(e.first)] = root(e.other);
    const names = new Map();
    return triangles.map((_, i) => { const r = root(i); if (!names.has(r)) names.set(r, names.size); return names.get(r); });
  };
  const folded = e => triangles[e.first].normal.dot(triangles[e.other].normal);
  const face = join(e => folded(e) > FLAT), piece = join(() => true);
  const faces = [], pieces = Math.max(0, ...piece.map(i => i + 1));
  for (const [i, t] of triangles.entries()) {
    t.face = face[i];
    t.piece = piece[i];
    faces[t.face] ??= { normal: t.normal, piece: t.piece };
  }
  const shade = [new Vector3(), new Vector3(), new Vector3()];
  const flat = ({ raw }) => {
    if (!normals) return true;
    const [a, b, c] = raw.map((k, i) => shade[i].fromBufferAttribute(normals, k).normalize());
    return a.dot(b) > EVEN && a.dot(c) > EVEN;
  };
  return { points, triangles, faces, pieces, edges: list.filter(e => e.other === null || folded(e) <= FLAT), flat };
}

/** The edges that stand for a curve. Each has the turn it makes, how many sides
 * a full circle of that turn would have, whether it is shaded round, the
 * triangle of the curved surface beside it, if it has one, and the way from the
 * middle of the edge out to the curve it stands for.
 *
 * An edge belongs to a curve when it is one of a run that keeps turning the same
 * way by much the same amount: all the way round, or three turns and more. A
 * bevel or a step turns twice and stops, and is not a curve. */
export function curves({ points, triangles, edges, flat }) {
  const ends = new Map();
  for (const e of edges) for (const v of [e.u, e.v]) {
    if (!ends.has(v)) ends.set(v, []);
    ends.get(v).push(e);
  }
  const length = new Map(edges.map(e => [e, points[e.u].distanceTo(points[e.v])]));
  // Where one edge goes on into another, by the least turn both ways.
  const bends = [], held = new Map(edges.map(e => [e, []]));
  for (const [v, incident] of ends) {
    const out = incident.map(e => points[e.u === v ? e.v : e.u].clone().sub(points[v]).normalize());
    const best = incident.map((_, i) => {
      let pick = -1, least = -Math.cos(WIDEST_TURN);
      for (let j = 0; j < incident.length; j++) {
        const cos = i === j ? 1 : out[i].dot(out[j]);
        if (cos < least) { least = cos; pick = j; }
      }
      return pick;
    });
    for (const [i, j] of best.entries()) {
      if (j < i || best[j] !== i) continue;
      const turn = Math.acos(Math.min(1, -out[i].dot(out[j])));
      const long = length.get(incident[i]) / length.get(incident[j]);
      if (turn < LEAST_TURN || long > 3 || long < 1 / 3) continue;
      // The two edges lean toward the inside of the bend.
      const bend = { turn, inward: out[i].clone().add(out[j]).normalize(), run: bends.length, edges: [incident[i], incident[j]] };
      bends.push(bend);
      held.get(incident[i]).push(bend);
      held.get(incident[j]).push(bend);
    }
  }
  const alike = (a, b) => a.turn / b.turn < 2.5 && b.turn / a.turn < 2.5 && a.inward.dot(b.inward) > 0;
  const root = i => { while (bends[i].run !== i) i = bends[i].run = bends[bends[i].run].run; return i; };
  for (const [a, b] of held.values()) if (b && alike(a, b)) bends[root(a.run)].run = root(b.run);
  const sizes = new Map();
  for (const i of bends.keys()) sizes.set(root(i), (sizes.get(root(i)) ?? 0) + 1);

  const found = [];
  for (const e of edges) {
    let own = held.get(e).filter(bend => sizes.get(root(bend.run)) >= 3);
    if (!own.length) continue;
    // Between two curves an edge is judged by the gentler.
    if (own.length === 2 && !alike(...own)) own = [own[0].turn < own[1].turn ? own[0] : own[1]];
    const turn = own.reduce((sum, bend) => sum + bend.turn, 0) / own.length;
    // Of the two faces of an edge, a cap belongs to the edges before and after
    // it as well. The other is a strip of the curve's own surface.
    const faces = edge => [edge.first, edge.other].filter(t => t !== null).map(t => triangles[t].face);
    const beside = own.flatMap(bend => bend.edges).filter(edge => edge !== e).flatMap(faces);
    const strip = [e.first, e.other].find(t => t !== null && !beside.includes(triangles[t].face)) ?? null;
    const along = points[e.v].clone().sub(points[e.u]).normalize();
    const out = own.reduce((sum, bend) => sum.sub(bend.inward), new Vector3());
    out.addScaledVector(along, -out.dot(along)).normalize();
    // A face shaded round has more than one normal at its corners.
    const round = [e.first, e.other].some(t => t !== null && !flat(triangles[t]));
    // How far the true curve stands off the middle of this edge.
    const rise = out.multiplyScalar(length.get(e) / 2 * Math.tan(turn / 4));
    found.push({ ...e, turn, sides: 2 * Math.PI / turn, round, strip, rise });
  }
  return found;
}
