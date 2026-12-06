// A seat needs a complete painted casting. A draw call may expose only a
// subset of its triangles; those triangles still obstruct foreign segments.
import { BufferGeometry } from "three";

function triangleCount(geometry) {
  return geometry.index?.count ?? geometry.attributes.position.count;
}
export function fullyDrawn(mesh) {
  const g = mesh.geometry, count = triangleCount(g);
  if (!g.isBufferGeometry || count < 3 || count % 3 || g.drawRange.start !== 0 || !(g.drawRange.count >= count)) return false;
  if (!g.groups.length) return !Array.isArray(mesh.material) && mesh.material.visible;
  if (!Array.isArray(mesh.material) && !mesh.material.visible) return false;
  let cursor = 0;
  for (const group of [...g.groups].sort((a, b) => a.start - b.start)) {
    if (group.start !== cursor || !Number.isSafeInteger(group.count) || group.count <= 0 || group.count % 3) return false;
    if (Array.isArray(mesh.material) && !mesh.material[group.materialIndex]?.visible) return false;
    cursor += group.count;
  }
  return cursor === count;
}

export function drawnGeometry(mesh) {
  const geometry = mesh.geometry, count = triangleCount(geometry);
  const { start, count: length } = geometry.drawRange;
  const groups = Array.isArray(mesh.material) ? geometry.groups.filter(g => mesh.material[g.materialIndex]?.visible)
    : mesh.material.visible ? [{ start: 0, count }] : [];
  const indices = [];
  for (const group of groups) {
    const end = Math.min(count, start + length, group.start + group.count);
    for (let i = Math.max(0, start, group.start); i + 2 < end; i += 3) {
      for (let j = i; j < i + 3; j++) indices.push(geometry.index ? geometry.index.getX(j) : j);
    }
  }
  const drawn = new BufferGeometry();
  drawn.setAttribute("position", geometry.attributes.position);
  drawn.setIndex(indices);
  return drawn;
}
