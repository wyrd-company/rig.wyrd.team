import * as T from "three";
import { focusedJoints } from "./shot-pose.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { appendEdges, makeStrokeGeometry } from "../proof/edges.js";

// The proof samples all engraving from one atlas. Pack the source images at
// its two resolutions, keeping a texel of clearance at their borders.
function atlas(world) {
  const maps = new Set();
  world.traverse((node) => {
    if (node.material?.map) maps.add(node.material.map);
  });
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  const tiles = new Map();
  let x = 0,
    y = 0,
    row = 0;
  for (const map of [...maps].sort((a, b) => b.image.height - a.image.height)) {
    const [w, h] = map.image.height === 192 ? [384, 192] : [256, 64];
    if (x + w > canvas.width) {
      x = 0;
      y += row;
      row = 0;
    }
    tiles.set(map, { x, y, w, h });
    x += w;
    row = Math.max(row, h);
  }
  canvas.height = Math.max(1, y + row);
  const ctx = canvas.getContext("2d");
  for (const [map, tile] of tiles)
    ctx.drawImage(map.image, tile.x + 1, tile.y + 1, tile.w - 2, tile.h - 2);
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return { texture, tiles, canvas };
}

function attribute(tuple, count) {
  const values = new Float32Array(tuple.length * count);
  for (let i = 0; i < count; i++) values.set(tuple, i * tuple.length);
  return new T.BufferAttribute(values, tuple.length);
}

function bake(mesh, transform, id, art, lines) {
  const source = mesh.geometry,
    material = mesh.material;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", source.attributes.position.clone());
  geo.setAttribute("normal", source.attributes.normal.clone());
  const n = geo.attributes.position.count;
  geo.setIndex(source.index?.clone() ?? Array.from({ length: n }, (_, i) => i));
  geo.applyMatrix4(transform);
  if (transform.determinant() < 0) {
    const indices = geo.index.array;
    for (let i = 0; i < indices.length; i += 3)
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const uv = attribute([-1, -1], n);
  const tile = art.tiles.get(material.map);
  if (tile)
    for (let i = 0; i < n; i++) {
      uv.setXY(
        i,
        (tile.x + 2 + source.attributes.uv.getX(i) * (tile.w - 4)) /
          art.canvas.width,
        1 -
          (tile.y + tile.h - 2 - source.attributes.uv.getY(i) * (tile.h - 4)) /
            art.canvas.height,
      );
    }
  geo.setAttribute("uv", uv);
  geo.setAttribute(
    "paint",
    attribute(material.color.clone().convertLinearToSRGB().toArray(), n),
  );
  geo.setAttribute(
    "part",
    attribute([1, 0, 0, Number(!!material.isMeshBasicMaterial)], n),
  );
  geo.setAttribute("owner", attribute([id], n));
  if (lines && !material.isMeshBasicMaterial && !mesh.userData.plate)
    appendEdges(source, transform, lines, [1, 0, 2 * id]);
  return geo;
}

export function makeBatches(model, joints = focusedJoints) {
  const art = atlas(model.world);
  const objects = [],
    strokes = [],
    mounts = [],
    shadowSelection = [];
  // Keep the primary picking IDs (including route pins). Give extra copies their
  // own mask slots, so both ink and paint can select the actual mounted body.
  const names = [...model.names], owners = [], paintIds = new Map();
  for (const [slug, instances] of model.instances) {
    for (const [i, instance] of instances.entries()) {
      const id = i ? names.push(slug) - 1 : instance.id;
      owners[id] = instance;
      paintIds.set(instance, id);
    }
  }
  // A joint with an offset stores the pin inside its moving root.
  const jointSlots = new Map(), roots = new Map(), deckHardware = new Set();
  // The plate hangs on the rack. The machine stands on the deck, so give
  // it a slot even when no landing names it separately.
  const machines = [];
  for (const [part, copies] of model.instances)
    if (copies.some(copy => copy.part.kind === "landmark" && copy.carrier?.part.kind === "rack"))
      machines.push({ part, joint: "hardware" });
  for (const { part, joint } of [...machines, ...joints]) {
    for (const copy of model.instances.get(part) ?? []) {
      const pin = copy.joints.get(joint);
      if (!pin) throw Error(part + " lacks focus joint " + joint);
      const root = model.motion.has(pin) ? pin : pin.parent;
      if (roots.has(root)) continue;
      const id = names.push(part) - 1;
      owners[id] = copy;
      roots.set(root, id);
      if (joint === "hardware" && copy.carrier?.part.kind === "rack") deckHardware.add(id);
      if (!jointSlots.has(part)) jointSlots.set(part, new Map());
      const slots = jointSlots.get(part);
      if (!slots.has(joint)) slots.set(joint, []);
      slots.get(joint).push(id);
    }
  }
  const groups = new Map();
  function collect(node, root) {
    if (model.motion.has(node)) root = node;
    if (!node.visible) return;
    if (root && node.isMesh && node.material.opacity !== 0) {
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(node);
    }
    for (const child of node.children) collect(child, root);
  }
  collect(model.world, null);
  function attach(geometry, root, list) {
    const mesh = new T.Mesh(geometry, null);
    mesh.matrixAutoUpdate = false;
    list.push(mesh);
    mounts.push([mesh, root]);
    return mesh;
  }
  // A piece that opens another part's plate stays its own body's to focus, and
  // answers a press with the part it names. A piece painted with another part
  // is painted only where its own body and that part both are.
  const partners = new Map();
  function slotOf(root) {
    const instance = model.motion.get(root), { opens, paintedWith } = root.userData;
    for (let node = root; node && node !== instance.frame; node = node.parent)
      if (roots.has(node)) return roots.get(node);
    if (!opens && !paintedWith) return paintIds.get(instance);
    const id = names.push(opens ?? instance.part.slug) - 1;
    owners[id] = instance;
    if (paintedWith) partners.set(id, model.instances.get(paintedWith)[0]);
    return id;
  }
  for (const [root, sources] of groups) {
    const id = slotOf(root);
    const inverse = root.matrixWorld.clone().invert();
    const lines = {
      start: [],
      end: [],
      left: [],
      right: [],
      part: [],
      runs: [],
      runCount: 0,
    };
    const geometry = mergeGeometries(
      sources.map((source) =>
        bake(
          source,
          inverse.clone().multiply(source.matrixWorld),
          id,
          art,
          lines,
        ),
      ),
    );
    geometry.computeBoundingSphere();
    const mesh = attach(geometry, root, objects);
    // A fitted rope has no ink rim. When it carries the subject, print one
    // stroke down its centre, following the same moving span as its paint.
    const instance = owners[id];
    const rope = root.userData.plate && Object.keys(instance.body.spans ?? {})
      .some(name => instance.joints.get(name) === root);
    if (rope) {
      lines.start.push(0, 0, -0.5);
      lines.end.push(0, 0, 0.5);
      lines.left.push(0, 0, 0);
      lines.right.push(0, 0, 0);
      lines.part.push(1, 0, 2 * id);
      lines.runs.push(-1);
    }
    if (lines.start.length) {
      const stroke = attach(makeStrokeGeometry(lines, geometry.boundingSphere), root, strokes);
      stroke.userData.owner = id;
      stroke.userData.rope = rope;
    }
    if (model.shadows.has(model.motion.get(root).frame))
      shadowSelection.push({ mesh, shadowOnly: false });
  }
  for (const [frame, proxy] of model.shadows) {
    proxy.updateMatrixWorld(true);
    // A piece that names a joint casts in that joint's slot, and so in its focus.
    const instance = model.motion.get(frame), slots = new Map();
    (function cast(node, id) {
      const { casts } = node.userData;
      if (casts) {
        const pin = instance.joints.get(casts);
        id = pin && roots.get(model.motion.has(pin) ? pin : pin.parent);
        if (!id) throw Error(instance.part.slug + " lacks focus joint " + casts + " for its shadow");
      }
      if (node.isMesh) {
        if (!slots.has(id)) slots.set(id, []);
        slots.get(id).push(bake(node, node.matrixWorld, id, art));
      }
      for (const child of node.children) cast(child, id);
    })(proxy, paintIds.get(instance));
    // A mesh whose bounds are out of the picture is not drawn, and its shadow can
    // still be in it. So each piece keeps the bounds of the whole.
    const whole = slots.size > 1 ? mergeGeometries([...slots.values()].flat()) : null;
    whole?.computeBoundingSphere();
    for (const pieces of slots.values()) {
      const mesh = attach(mergeGeometries(pieces), frame, objects);
      if (whole) mesh.geometry.boundingSphere = whole.boundingSphere;
      mesh.visible = false;
      shadowSelection.push({ mesh, shadowOnly: true });
    }
  }
  names.length = Math.max(256, 2 ** Math.ceil(Math.log2(names.length)));
  return {
    objects,
    strokes,
    texture: art.texture,
    // shotPose puts the subject first, followed by any related equipment.
    // For repeated subjects follow the copy the frame record will name.
    carriers(subject, seen) {
      const copies = model.instances.get(subject);
      if (!copies) return [];
      const copy = copies.length === 1 ? copies[0] : copies.find(seen);
      const support = copy?.body.fixedTo ? copy.primary(copy.body.fixedTo) : copy?.carrier;
      return support ? [...owners.keys()].filter(id => owners[id] === support) : [];
    },
    focusCopies(slugs) {
      const selected = new Set();
      for (const entry of slugs) {
        if (typeof entry === "string") continue;
        const { part, joint } = entry;
        const ids = jointSlots.get(part)?.get(joint);
        if (!ids) throw Error(part + " lacks focus joint " + joint);
        for (const id of ids) selected.add(id);
      }
      const inFocus = (instance, id) => {
        for (let at = instance; at; at = at.carrier) {
          if (at === instance.carrier && deckHardware.has(id)) continue;
          if (slugs.includes(at.part.slug)) return true;
          // A leg's role runs the landmark, but the landmark stands elsewhere.
          if (at.part.kind === "landmark" && at.carrier?.part.kind === "leg") return false;
        }
        return false;
      };
      return [...owners.keys()].filter(id => selected.has(id) ||
        (inFocus(owners[id], id) && (!partners.has(id) || inFocus(partners.get(id)))));
    },
    index: { names, contains: (key, id) => key === id, copyOf: id => paintIds.get(owners[id]) ?? id },
    covers(instance, id) {
      for (let at = owners[id]; at; at = at.carrier)
        if (at === instance) return true;
      return false;
    },
    sync() {
      // A joint that is hidden hides what stands on it.
      const drawn = new Map([[null, true]]);
      const isDrawn = node => {
        if (!drawn.has(node)) drawn.set(node, node.visible && isDrawn(node.parent));
        return drawn.get(node);
      };
      for (const [mesh, root] of mounts) {
        mesh.visible = mesh.userData.drawn = isDrawn(root);
        mesh.matrix.copy(root.matrixWorld);
        mesh.matrixWorldNeedsUpdate = true;
      }
    },
    // Three calls this before it culls and submits the scene for each pass.
    selectShadowMeshes() {
      for (const { mesh, shadowOnly } of shadowSelection)
        mesh.visible = mesh.userData.drawn && mesh.material.uniforms.shadow.value === shadowOnly;
    },
  };
}
