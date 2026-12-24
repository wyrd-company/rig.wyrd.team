import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { box, beam, C, M, V, figure, glow } from "../../../proof/primitives.js";
import { outline, roofDish } from "../../../proof/fittings.js";

// The bank reads against the blueprint through its floor sills and long girders.
// The other surfaces keep their paint; the plate flag omits the extra ink contour.
function outlineOnly(root, outlined = []) {
  root.traverse(mesh => {
    if (mesh.isMesh && !outlined.includes(mesh)) mesh.userData.plate = true;
  });
}

// The keel owns the hull through 22 m. The overlay is the walking surface above it.
export function overlay({ frame, joint }) {
  const skin = new ExtrudeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, z))), {
    depth: 0.12, bevelEnabled: false,
  });
  skin.rotateX(Math.PI / 2);
  const deck = new Mesh(skin, M(C.bone));
  deck.position.y = 0.12;
  const rail = new Group();
  frame.add(deck, rail);
  joint("deck", deck);
  joint("rail", rail);
  for (const [i, [x, z]] of outline.entries()) {
    const [nx, nz] = outline[(i + 1) % outline.length];
    const a = V(x, 0, z), b = V(nx, 0, nz);
    const posts = Math.max(2, Math.round(a.distanceTo(b) / 2.2));
    for (let j = 0; j < posts; j++) {
      const p = a.clone().lerp(b, j / posts);
      box(rail, 0.12, 1.1, 0.12, C.dark, p.x, 0.55, p.z);
    }
    for (const y of [0.6, 1.1]) beam(rail, a.setY(y), b.setY(y), 0.1, 0.1, C.dark);
  }
  outlineOnly(frame);
}

export function scaffold({ frame }) {
  const girders = [];
  for (const x of [-12.7, -5.3, -2.7, 4.7])
    for (const z of [-6.4, -2.2, 2.2, 6.4])
      box(frame, 0.3, 12.48, 0.3, C.dark, x, 6.36, z);
  for (const y of [0.38, 4.15, 8.05, 11.95]) {
    for (const z of [-6.4, 6.4]) girders.push(box(frame, 17.8, 0.22, 0.22, C.dark, -4, y, z));
    for (const x of [-12.7, -5.3, -2.7, 4.7]) box(frame, 0.22, 0.22, 12.8, C.dark, x, y, 0);
  }
  for (let i = 0; i < 12; i++) {
    box(frame, 1.6, 0.14, 0.5, C.dark, -4, 0.6 + i * 0.33, -5.4 + i * 0.42);
    box(frame, 1.6, 0.14, 0.5, C.dark, -4, 4.5 + i * 0.33, 5.4 - i * 0.42);
  }
  outlineOnly(frame, girders);
}

// A single part in the list denotes the bank of running workspaces. Its bays,
// corrugated skins, windows and balcony figures are those of the proof.
const bays = [
  [1, 2, 0, C.oxide], [1, 1, 0, C.bone], [1, 0, 0, C.teal], [0, 2, 0, C.slate],
  [0, 0, 0, C.mustard], [1, 2, 1, C.mustard], [1, 0, 1, C.bone2], [0, 2, 1, C.teal],
  [0, 1, 1, C.oxide], [0, 0, 1, C.bone], [1, 1, 2, C.slate], [1, 0, 2, C.oxide], [0, 2, 2, C.bone],
].map(([row, col, floor, paint], i) => ({
  position: V((row ? 1 : -9) + (row ? 0.5 : -0.3) * (i % 3 - 1) * 0.6, 0.5 + floor * 3.9, (col - 1) * 4.4),
  yaw: row ? 0 : Math.PI, paint,
}));

function onCar({ position, yaw }, x, y, z) {
  return V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw).add(position);
}

// Both the visible shell and its lantern-line socket read the same berth.
export const bankFittings = {
  ...Object.fromEntries(bays.flatMap((bay, i) => {
    const roof = "roof-" + (i + 1);
    return [[roof, onCar(bay, 3.5, 3.46, 0)], [roof + "-lead", onCar(bay, 6.4, 3.51, 0)]];
  })),
  balcony: onCar(bays[0], 4.25, 0.16, 0.9),
};

export function cabins({ frame }) {
  const skin = new Shape();
  for (const sign of [-1, 1]) {
    const start = -sign * 3.5;
    if (sign < 0) skin.moveTo(start, -1.8);
    else skin.lineTo(start, 1.8);
    for (let i = 0; i < 8; i++) {
      const x = start + sign * (i + 0.5) * 7 / 8;
      for (const [offset, relief] of [[-0.15, 0], [-0.055, 0.065], [0.055, 0.065], [0.15, 0]])
        skin.lineTo(x + sign * offset, sign * (1.8 + relief));
    }
    skin.lineTo(-start, sign * 1.8);
  }
  skin.closePath();
  const shape = new ExtrudeGeometry(skin, { depth: 3.3, bevelEnabled: false });
  shape.rotateX(-Math.PI / 2);
  for (const [i, { position, yaw, paint }] of bays.entries()) {
    const car = new Mesh(shape, M(paint));
    frame.add(car);
    car.position.copy(position);
    car.rotation.y = yaw;
    const sill = box(car, 7.2, 0.22, 3.8, C.dark, 0, 0.05, 0);
    box(car, 7.2, 0.22, 3.8, C.dark, 0, 3.35, 0);
    box(car, 0.15, 2.7, 3, C.dark, 3.53, 1.65, 0);
    glow(car, 1, 1.9, C.win, 3.62, 1.25, -0.6, Math.PI / 2);
    glow(car, 1.1, 0.8, C.win, 3.62, 2.1, 0.9, Math.PI / 2);
    for (const sign of [-1, 1])
      for (const x of [-2, 0.2, 2.2]) glow(car, 1.1, 0.7, C.win, x, 2.2, sign * 1.9, sign > 0 ? 0 : Math.PI);
    box(car, 1.2, 0.12, 3.2, C.dark, 4.2, 0.1, 0);
    for (const z of [-1.5, 1.5]) box(car, 0.08, 0.9, 0.08, C.dark, 4.75, 0.55, z);
    box(car, 0.08, 0.08, 3.1, C.dark, 4.75, 1, 0);
    roofDish(car, -2.6, 3.3, 1);
    box(car, 0.9, 0.4, 0.9, C.slate, 1.8, 3.6, -0.8);
    if (i === 5 || i === 8) figure(car, 4.25, 0.16, i === 5 ? -0.7 : 0.5, C.dark, i === 5 ? C.pale : C.teal);
    outlineOnly(car, [sill]);
  }
}
