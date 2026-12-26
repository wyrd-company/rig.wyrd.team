// The shapes the legs and their pods are made of, beside those in
// ../cabins/cast.js and ../../shapes.js.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { V, add } from "../cabins/cast.js";

/** A turned shape round y, from its outline as [radius, height] going up the
 * outside. Every corner of the outline is a hard edge, and each band between
 * two is shaded round. An end that is not in the outline is left open. */
export function spun(parent, outline, paint, sides, x = 0, y = 0, z = 0, lit = false) {
  const position = [], normal = [], index = [];
  for (let k = 1; k < outline.length; k++) {
    const [r0, h0] = outline[k - 1], [r1, h1] = outline[k], long = Math.hypot(h1 - h0, r0 - r1);
    const first = position.length / 3;
    for (let i = 0; i <= sides; i++) {
      const angle = 2 * Math.PI * i / sides, c = Math.cos(angle), s = Math.sin(angle);
      position.push(r0 * c, h0, r0 * s, r1 * c, h1, r1 * s);
      for (let end = 0; end < 2; end++) normal.push(c * (h1 - h0) / long, (r0 - r1) / long, s * (h1 - h0) / long);
      if (!i) continue;
      const at = first + 2 * i;
      if (r0) index.push(at - 2, at - 1, at);
      if (r1) index.push(at, at - 1, at + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return add(parent, geometry, paint, x, y, z, lit);
}

/** A box along z whose two ends differ, each { z, w, h } and, off the axis, { x, y }. */
export function taper(parent, from, to, paint) {
  const geometry = new BoxGeometry(1, 1, 1), at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const end = at.getZ(i) < 0 ? from : to;
    at.setXYZ(i, (end.x ?? 0) + at.getX(i) * end.w, (end.y ?? 0) + at.getY(i) * end.h, end.z);
  }
  geometry.computeVertexNormals();
  return add(parent, geometry, paint);
}

/** A roof with four slopes, from its eaves to a flat top, each [along x, along z]. */
export function hipped(parent, eaves, top, h, paint, x, y, z) {
  const geometry = new BoxGeometry(1, h, 1), at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [w, d] = at.getY(i) < 0 ? eaves : top;
    at.setXYZ(i, at.getX(i) * w, at.getY(i) + h / 2, at.getZ(i) * d);
  }
  geometry.computeVertexNormals();
  return add(parent, geometry, paint, x, y, z);
}

/** A root: a round bar, bent at each of its points, thick where it bends hardest
 * and `ends` of that at its two ends, which are left open. */
export function bent(parent, points, paint, thick = 0.15, sides = 8, ends = 0.7) {
  const path = points.map(p => V(...p)), position = [], normal = [], index = [];
  const along = path.slice(1).map((p, i) => p.clone().sub(path[i]).normalize());
  const across = new Vector3(), up = new Vector3(), out = new Vector3();
  // One direction for the whole bar, so that its sides do not twist.
  const side = V(0, 0, 1);
  for (const [k, at] of path.entries()) {
    const way = (along[k - 1] ?? along[k]).clone().add(along[k] ?? along[k - 1]).normalize();
    across.copy(side).addScaledVector(way, -side.dot(way)).normalize();
    up.crossVectors(way, across);
    const r = thick * (k === 0 || k === path.length - 1 ? ends : 1);
    for (let i = 0; i <= sides; i++) {
      const angle = 2 * Math.PI * i / sides;
      out.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
      normal.push(...out.toArray());
      position.push(...out.multiplyScalar(r).add(at).toArray());
      if (!k || !i) continue;
      const b = k * (sides + 1) + i, a = b - sides - 1;
      index.push(a - 1, a, b, a - 1, b, b - 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return add(parent, geometry, paint);
}

/** Points evenly round a circle that faces +y, each [x, y, z]. */
export const round = (count, radius, height) => Array.from({ length: count }, (_, i) => {
  const angle = (i + 0.5) * 2 * Math.PI / count;
  return [radius * Math.cos(angle), height, radius * Math.sin(angle)];
});
