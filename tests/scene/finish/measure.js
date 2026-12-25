// The measures of the finish table, made on the scene's own geometry and
// cameras. design/briefs/finish-rules.md says what each check passes.
import { Matrix4, Vector3 } from "three";
import { cutByRows, stretches, THIN, thickness } from "./faces.js";
import { blank, eachTriangle, fill, lens, NEAR, project, SETS } from "./picture.js";
import { drawn, views } from "./scene.js";
import { CREASE } from "./solids.js";

/** The largest share of the picture a bare face may cover. */
export const BARE = 0.1;
/** How far an outline may be from the true curve, in pixels. */
export const STEP = { paint: 0.5, line: 1 };
/** Shaded flat, a shape of fewer sides than this is held as one, and of more as
 * a curve too. */
const FLATS = 12;

/** Whether a curve of this radius is too small to be judged on its sides. */
const small = (radius, sides) => radius < 12 && sides >= 6 || radius <= 17 && sides >= 10;

/** The steps of a body's curves in one view. One that is `judged` is held to the
 * limit as a curve. One that is `flat` shows its flats and its body has not said
 * that they are meant: they are seen in paint, or the outline misses the limit. */
export function* steps(body, matrix, lens, placed, paint) {
  // Set on a mesh whose flat sides are its shape: a hex bolt, a lantern.
  if (body.mesh.userData.flats) return;
  const eye = lens.eye.clone().applyMatrix4(new Matrix4().copy(matrix).invert()), toEye = new Vector3(), mid = new Vector3(), out = new Vector3();
  const limit = paint ? STEP.paint : STEP.line, linear = new Vector3(), origin = new Vector3().setFromMatrixPosition(matrix);
  for (const edge of body.curves) {
    const { u, v, first, other, rise, turn, round, strip } = edge, sides = Math.round(edge.sides);
    const near = placed[3 * u + 2], far = placed[3 * v + 2];
    if (near <= NEAR || far <= NEAR) continue;
    // Only what is drawn as an outline: the rim of the shape, an open edge, or a fold sharp enough for ink.
    toEye.subVectors(eye, body.points[u]);
    const faces = t => body.triangles[t].normal.dot(toEye) > 0, front = faces(first);
    if (other !== null && front === faces(other) && !(front && body.triangles[first].normal.dot(body.triangles[other].normal) < CREASE)) continue;
    const dx = placed[3 * v] - placed[3 * u], dy = placed[3 * v + 1] - placed[3 * u + 1], length = Math.hypot(dx, dy);
    if (length < 1e-6) continue;
    mid.lerpVectors(body.points[u], body.points[v], 0.5);
    const at = project([mid, out.addVectors(mid, rise)], matrix, lens);
    const step = Math.abs((at[3] - at[0]) * dy - (at[4] - at[1]) * dx) / length;
    // Perspective can stretch a step past its length at the same distance in the
    // middle of the picture, and a turn can shorten it. The radius is the longer.
    const long = linear.copy(rise).applyMatrix4(matrix).distanceTo(origin) * lens.scale / ((near + far) / 2);
    const radius = Math.max(long, step) / (1 - Math.cos(turn / 2));
    if (small(radius, sides)) continue;
    const judged = round || sides >= FLATS;
    const flat = !round && (paint && strip !== null && faces(strip) || !judged && step > limit);
    if (judged || flat) yield { step, limit, radius, sides, edge, judged, flat };
  }
}

/** Whether most of an edge can be seen: the picture beside it shows its own piece. */
function shows(body, { u, v, first }, placed, { width, height, face, near }) {
  const { piece } = body.triangles[first], long = body.points[u].distanceTo(body.points[v]);
  let seen = 0;
  for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const x = Math.floor(placed[3 * u] * (1 - t) + placed[3 * v] * t), y = Math.floor(placed[3 * u + 1] * (1 - t) + placed[3 * v + 1] * t);
    const away = 1 / ((1 - t) / placed[3 * u + 2] + t / placed[3 * v + 2]);
    let found = false;
    for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(width - 1, x + 1); i++) {
      const at = j * width + i, own = body.faces[face[at] - body.firstFace];
      if (own?.piece === piece && Math.abs(1 / near[at] - away) < long) found = true;
    }
    seen += found;
  }
  return seen >= 3;
}

const none = () => ({ nearest: null, paint: null, bare: null, step: null, longest: null, flat: null });

/** Every measure of each part in each set, as a map from slug to set. Only the
 * parts in `wanted` are measured, and any part can still stand in front of one.
 * `shots(scene, set)` gives the views, which are the held ones by default. */
export function measure(scene, sets = Object.keys(SETS), wanted = () => true, shots = views) {
  const { model, definitions, bodies } = scene;
  const owner = new Int32Array(scene.faces);
  for (const [i, body] of bodies.entries()) owner.fill(i, body.firstFace, body.firstFace + body.faces.length);
  const normal = id => { const body = bodies[owner[id]]; return body.faces[id - body.firstFace].normal; };
  // Paint with no ink of its own shows no edge against the same paint beside it.
  const same = (a, b) => {
    const one = bodies[owner[a]], two = bodies[owner[b]];
    return one.root === two.root && one.paint === two.paint && !(one.inked && two.inked) && normal(a).dot(normal(b)) > 0.9999;
  };
  const results = new Map(Object.keys(scene.parts).filter(wanted).map(slug => [slug, Object.fromEntries(sets.map(set => [set, none()]))]));

  for (const set of sets) for (const shot of shots(scene, set)) {
    model.pose(shot.pose);
    const camera = lens(definitions, shot.pose), { width, height } = camera;
    const all = blank(camera), paint = blank(camera), live = [], boxes = new Map();
    for (const body of bodies) {
      if (!drawn(body.mesh)) continue;
      const matrix = body.root.matrixWorld, placed = project(body.points, matrix, camera), painted = shot.painted(body.batch);
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
      const thick = painted && thickness(body, placed);
      eachTriangle(body, matrix, camera, placed, (triangle, at, a, b, c) => {
        const x0 = Math.min(at[3 * a], at[3 * b], at[3 * c]), x1 = Math.max(at[3 * a], at[3 * b], at[3 * c]);
        const y0 = Math.min(at[3 * a + 1], at[3 * b + 1], at[3 * c + 1]), y1 = Math.max(at[3 * a + 1], at[3 * b + 1], at[3 * c + 1]);
        if (x1 <= 0 || y1 <= 0 || x0 >= width || y0 >= height) return;
        left = Math.min(left, x0); right = Math.max(right, x1); top = Math.min(top, y0); bottom = Math.max(bottom, y1);
        fill(all, at, a, b, c, body.firstFace + triangle.face);
        if (painted && thick[triangle.piece] >= THIN) fill(paint, at, a, b, c, body.firstFace + triangle.face);
      });
      if (left > right) continue;
      live.push({ body, matrix, placed, painted });
      // A part's size is its largest copy's.
      if (!boxes.has(body.instance)) boxes.set(body.instance, { line: [], paint: [] });
      const own = boxes.get(body.instance), box = [Math.max(0, left), Math.max(0, top), Math.min(width, right), Math.min(height, bottom)];
      for (const kind of painted ? ["line", "paint"] : ["line"])
        own[kind] = own[kind].length ? [Math.min(own[kind][0], box[0]), Math.min(own[kind][1], box[1]), Math.max(own[kind][2], box[2]), Math.max(own[kind][3], box[3])] : box;
    }
    // A view that hides a part altogether does not draw it.
    const seen = new Set(), seenPaint = new Set();
    for (let i = 0; i < all.face.length; i++) {
      if (all.face[i] >= 0) seen.add(owner[all.face[i]]);
      if (paint.face[i] >= 0) seenPaint.add(owner[paint.face[i]]);
    }
    const shown = new Set([...seen, ...seenPaint].map(i => bodies[i].instance));
    for (const [instance, box] of boxes) {
      const result = results.get(instance.part.slug)?.[set];
      if (!result || !shown.has(instance)) continue;
      for (const [kind, name] of [["line", "nearest"], ["paint", "paint"]]) {
        if (!box[kind].length) continue;
        const [x0, y0, x1, y1] = box[kind], size = Math.sqrt((x1 - x0) * (y1 - y0));
        if (size > (result[name]?.size ?? 0)) result[name] = { size, view: shot.key };
      }
    }

    // Bare faces, where they are painted.
    const { label, found } = stretches(paint, same), largest = new Map();
    const letter = pixel => paint.face[pixel] >= 0 && bodies[owner[paint.face[pixel]]].lettering;
    for (const stretch of found) {
      const { slug } = bodies[owner[stretch.face]];
      if (!results.has(slug) || stretch.area <= (largest.get(slug) ?? 0)) continue;
      largest.set(slug, Math.max(largest.get(slug) ?? 0, cutByRows({ label, width }, stretch, letter)));
    }
    for (const [slug, area] of largest) {
      const result = results.get(slug)[set], share = area / (width * height);
      if (share > (result.bare?.share ?? 0)) result.bare = { share, view: shot.key };
    }

    // Curves, painted or in line. What has no ink is not drawn in line.
    for (const { body, matrix, placed, painted } of live) {
      const result = results.get(body.slug)?.[set];
      if (!result || !body.curves.length || (!painted && !body.inked)) continue;
      // The step that uses most of its view's limit decides. The longest in
      // pixels can be another, in a line view, where the limit is wider.
      const more = (found, kept) => found.step / found.limit > (kept ? kept.step / kept.limit : -1);
      for (const { edge, judged, flat, ...found } of steps(body, matrix, camera, placed, painted)) {
        const worst = judged && more(found, result.step), longest = judged && found.step > (result.longest?.step ?? -1), plain = flat && more(found, result.flat);
        if (!(worst || longest || plain) || !shows(body, edge, placed, painted ? paint : all)) continue;
        if (worst) result.step = { ...found, view: shot.key };
        if (longest) result.longest = { ...found, view: shot.key };
        if (plain) result.flat = { ...found, view: shot.key };
      }
    }
  }
  return results;
}

/** Triangles in each part, shown at rest or not, with all its copies. */
export function triangles({ parts, bodies }) {
  const counts = new Map(Object.keys(parts).map(slug => [slug, 0]));
  for (const { slug, count } of bodies) counts.set(slug, counts.get(slug) + count);
  return counts;
}
