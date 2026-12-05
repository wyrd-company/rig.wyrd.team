import * as T from "three";

// Build each source batch once. Empty mounts follow the Rig's own transform
// hierarchy. Each mounted contour has its own view-dependent edge selection.
export function loadParts(R, load) {
  const machines = new T.Group();
  for (const name of ["ansible", "t3", "dagu", "tanks", "engine", "bench"]) {
    const part = R.parts["hero:" + name];
    const copy = part.clone();
    copy.position.add(part.userData.ex);
    machines.add(copy);
  }
  function template(source, level, category) {
    const group = source.clone();
    group.position.set(0, 0, 0);
    group.quaternion.identity();
    group.updateMatrixWorld(true);
    return { group, level, category, mounts: [] };
  }
  // These fixed shelves share a motion batch just as the permanent rack does.
  // The hanging shelves face the open cabin. The third sits on the upper deck.
  const shelves = new T.Group();
  for (const [x, y, z] of [
    [0, -0.9, 2.5],
    [0, 5.5, -1.4],
  ]) {
    const shelf = machines.clone();
    shelf.position.set(x, y, z).applyMatrix4(R.hero.matrix);
    shelf.quaternion.copy(R.hero.quaternion);
    shelf.scale.setScalar(0.37);
    shelves.add(shelf);
  }
  const upper = machines.clone();
  upper.position.set(-4, 33.95, -4.5);
  upper.scale.setScalar(0.55);
  shelves.add(upper);
  const rack = template(shelves, 2, 7);
  const head = template(R.parts.xolotl, 1, 5);
  const leg = template(R.legs[1].thigh, 1, 6);
  function mount(part, parent, x, y, z, scale, turn = 0) {
    const node = new T.Object3D();
    node.position.set(x, y, z);
    node.rotation.y = turn;
    node.scale.setScalar(scale);
    parent.add(node);
    part.mounts.push(node);
  }
  for (let i = 0; i < load - 1; i++) {
    // Rows of machines on the hanging rack, and equipment on the upper deck.
    const tier = i % 3,
      bay = Math.floor(i / 3);
    mount(rack, R.parts.rack, bay * 2.5, 0, (tier - 1) * 3.4, 1);
    const limb = R.legs[[1, 0, 2, 3, 4][i % 5]];
    mount(leg, limb.thigh, 2.8, 0.5, 1 + bay * 2, 0.72);
    mount(head, limb.thigh, -2.4, 1, 4 + bay * 2, 0.55, Math.PI / 2);
  }
  return [rack, head, leg];
}
