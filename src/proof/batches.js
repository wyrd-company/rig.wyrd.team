import * as T from "three";
import { appendEdges, makeStrokeGeometry } from "./edges.js";
import { bodies } from "./part-index.js";
import { loadParts } from "./load.js";
import { colors } from "./tokens.js";

export function prepareBatches(R, contourInk, load) {
  const roots = new Set([
    R.visitor,
    R.paintedTags,
    R.define,
    R.provision,
    ...R.rootPlugs,
    ...R.heroParts,
    ...R.legs.flatMap((l) => [l.thigh, l.shin, l.foot]),
  ]);
  const layers = Array.from({ length: 4 }, () => new T.Group());
  const cabin = new Set([R.parts.rack, R.parts.wyrwood, R.parts.crane, R.hero]);
  for (const o of [...R.body.children]) {
    const layer = cabin.has(o)
      ? 1
      : o === R.parts.workbench
        ? 2
        : o === R.parts.mast
          ? 3
          : 0;
    layers[layer].add(o);
  }
  for (const g of layers) {
    R.body.add(g);
    roots.add(g);
  }
  R.world.updateMatrixWorld(true);
  const index = bodies(R);
  const categories = new Map([
    [R.parts.xolotl, 5],
    [R.hero, 7],
    [R.parts.rackPlan, 8],
  ]);
  for (const o of [R.legs[1].thigh, R.legs[1].shin, R.legs[1].foot])
    categories.set(o, 6);
  const routeParts = new Set([
    R.parts.trowelHome,
    R.parts.natsTrunk,
    R.cabins[2].g,
    R.parts.nats,
  ]);
  const atlas = document.createElement("canvas");
  atlas.width = 2048;
  const labels = new Map(),
    batches = new Map(),
    costs = {},
    lookup = new Map();
  const maps = new Set();
  R.world.traverse((o) => {
    if (o.material?.map) maps.add(o.material.map);
  });
  let nextX = 0,
    nextY = 0,
    rowHeight = 0;
  for (const map of [...maps].sort((a, b) => b.image.height - a.image.height)) {
    const art = map.image.height === 192,
      w = art ? 384 : 256,
      h = art ? 192 : 64;
    if (nextX + w > atlas.width) {
      nextX = 0;
      nextY += rowHeight;
      rowHeight = 0;
    }
    labels.set(map, [nextX, nextY, w, h]);
    nextX += w;
    rowHeight = Math.max(rowHeight, h);
  }
  atlas.height = nextY + rowHeight;
  const ctx = atlas.getContext("2d");
  ctx.fillStyle = colors.surface;
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  for (const [map, [x, y, w, h]] of labels)
    ctx.drawImage(map.image, x + 1, y + 1, w - 2, h - 2);
  const transform = new T.Matrix4(),
    inv = new T.Matrix4(),
    normalMatrix = new T.Matrix3(),
    v = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  function visit(
    o,
    root = R.body,
    level = 1,
    category = 0,
    onRoute = false,
    owner = 0,
  ) {
    owner =
      (o.userData.toolName
        ? index.owners[o.userData.toolName]
        : index.nodes.get(o)) ?? owner;
    if (roots.has(o)) root = o;
    if (layers.includes(o)) level = layers.indexOf(o) + 1;
    category = categories.get(o) ?? category;
    onRoute = onRoute || routeParts.has(o);
    if (o.isMesh && o.visible && o.material.opacity !== 0) {
      if (!batches.has(root))
        batches.set(root, {
          p: [],
          n: [],
          c: [],
          uv: [],
          id: [],
          owners: [],
          indices: [],
          lines: {
            start: [],
            end: [],
            left: [],
            right: [],
            part: [],
            runs: [],
            runCount: 0,
          },
        });
      const b = batches.get(root),
        geo = o.geometry,
        m = o.material,
        attrs = geo.attributes;
      const offset = b.p.length / 3,
        map = m.map,
        xy = map ? labels.get(map) : null;
      paint.copy(m.color).convertLinearToSRGB();
      inv.copy(root.matrixWorld).invert();
      transform.multiplyMatrices(inv, o.matrixWorld);
      normalMatrix.getNormalMatrix(transform);
      const light = m.isMeshBasicMaterial ? 1 : 0;
      for (let i = 0; i < attrs.position.count; i++) {
        v.fromBufferAttribute(attrs.position, i).applyMatrix4(transform);
        b.p.push(v.x, v.y, v.z);
        n.fromBufferAttribute(attrs.normal, i).applyNormalMatrix(normalMatrix);
        b.n.push(n.x, n.y, n.z);
        b.c.push(paint.r, paint.g, paint.b);
        if (map)
          b.uv.push(
            (xy[0] + 2 + attrs.uv.getX(i) * (xy[2] - 4)) / 2048,
            1 -
              (xy[1] + xy[3] - 2 - attrs.uv.getY(i) * (xy[3] - 4)) /
                atlas.height,
          );
        else b.uv.push(-1, -1);
        b.owners.push(owner);
        b.id.push(level, category, Number(onRoute), light);
      }
      if (contourInk && !light && !o.userData.plate)
        appendEdges(geo, transform, b.lines, [
          level,
          category,
          Number(onRoute) + 2 * owner,
        ]);
      const count = geo.index?.count ?? attrs.position.count;
      const mirrored = transform.determinant() < 0;
      for (let i = 0; i < count; i += 3) {
        for (const j of mirrored ? [0, 2, 1] : [0, 1, 2])
          b.indices.push(offset + (geo.index ? geo.index.getX(i + j) : i + j));
      }
      const key = category || level;
      costs[key] ??= { triangles: 0, meshes: 0, roots: new Set() };
      costs[key].triangles += count / 3;
      costs[key].meshes++;
      costs[key].roots.add(root);
      geo.dispose();
    }
    for (const child of o.children)
      visit(child, root, level, category, onRoute, owner);
  }
  visit(R.world);
  const extra = new Map();
  if (load > 1) {
    for (const { group, level, category, mounts } of loadParts(R, load)) {
      visit(group, group, level, category);
      extra.set(group, mounts);
    }
    R.world.updateMatrixWorld(true);
  }
  const texture = new T.CanvasTexture(atlas);
  texture.anisotropy = 4;
  const objects = [],
    strokes = [];
  for (const [root, b] of batches) {
    const geometry = new T.BufferGeometry();
    for (const [key, arr, size] of [
      ["position", b.p, 3],
      ["normal", b.n, 3],
      ["paint", b.c, 3],
      ["uv", b.uv, 2],
      ["part", b.id, 4],
      ["owner", b.owners, 1],
    ])
      geometry.setAttribute(key, new T.Float32BufferAttribute(arr, size));
    geometry.setIndex(b.indices);
    geometry.computeBoundingSphere();
    for (const mount of extra.get(root) ?? [root]) {
      const mesh = new T.Mesh(geometry, null);
      mesh.userData.loadCopy = extra.has(root);
      mesh.matrixAutoUpdate = false;
      objects.push(mesh);
      lookup.set(mesh, mount);
      if (!contourInk || !b.lines.start.length) continue;
      const stroke = new T.Mesh(
        makeStrokeGeometry(b.lines, geometry.boundingSphere),
        null,
      );
      stroke.matrixAutoUpdate = false;
      strokes.push(stroke);
      stroke.userData.loadCopy = mesh.userData.loadCopy;
      lookup.set(stroke, mount);
    }
  }
  return {
    texture,
    index,
    objects,
    strokes,
    layers,
    costs: Object.fromEntries(
      Object.entries(costs).map(([key, v]) => [
        key,
        {
          triangles: v.triangles,
          sourceMeshes: v.meshes,
          motionBatches: v.roots.size,
        },
      ]),
    ),
    paintedTags: objects.find((mesh) => lookup.get(mesh) === R.paintedTags),
    setLoad(active) {
      for (const mesh of lookup.keys())
        if (mesh.userData.loadCopy) mesh.visible = active > 1;
    },
    sync() {
      for (const [mesh, root] of lookup) {
        mesh.matrix.copy(root.matrixWorld);
        mesh.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
