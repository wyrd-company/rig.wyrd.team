import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { box, beam, C, M, V, figure, glow } from "../../../proof/primitives.js";
import { outline } from "../../../proof/fittings.js";
import { cabin } from "./cabin.js";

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
    for (const z of [-6.4, -2.2, 2.2, 6.4]) {
      const corner = x === -12.7 && z === -6.4;
      box(frame, 0.3, 12.48, 0.3, C.dark, corner ? -11.6 : x, 6.36, z);
    }

  // Heights to the tops of the beams, measured from the overlay deck's origin.
  for (const top of [0.44, 4.34, 8.24, 12.06]) {
    function girder(left, right, front, back) {
      return box(frame, right - left, 0.22, back - front, C.dark, (left + right) / 2, top - 0.11, (front + back) / 2);
    }
    girders.push(girder(-11.75, 4.9, -6.51, -6.29), girder(-12.9, 4.9, 6.29, 6.51));
    // Turn the end beam back to the next post, clear of the tower.
    girder(-11.75, -11.4, -6.4, -2.2);
    girder(-12.7, -11.6, -2.31, -2.09);
    girder(-12.8, -12.3, -2.2, 6.4);
    // The trunk needs more room beside the two lower tiers.
    girder(-5.75, top < 8 ? -5.44 : -5.2, -6.4, 6.4);
    girder(-2.8, -2.15, -6.4, 6.4);
    girder(4.15, 4.8, -6.4, 6.4);
  }
  for (let i = 0; i < 12; i++) {
    box(frame, 1.6, 0.14, 0.5, C.dark, -3.7, 0.6 + i * 0.33, -5.75 + i * 0.42);
    box(frame, 1.6, 0.14, 0.5, C.dark, -4, 4.5 + i * 0.33, 5.65 - i * 0.42);
  }
  outlineOnly(frame, girders);
}

// A single part in the list denotes the bank of running workspaces. Its bays,
// corrugated skins, windows and balcony figures are those of the proof.
const bays = [
  [1, 2, 0, C.oxide], [1, 1, 0, C.bone], [1, 0, 0, C.teal], [0, 2, 0, C.slate],
  [0, 0, 0, C.mustard], [1, 2, 1, C.mustard], [1, 0, 1, C.bone2], [0, 2, 1, C.teal],
  [0, 1, 1, C.oxide], [0, 0, 1, C.bone], [1, 1, 2, C.slate], [1, 0, 2, C.oxide], [0, 2, 2, C.bone],
].map(([row, col, floor, paint], i) => {
  const corner = !row && col === 0;
  const stagger = (row ? 0.5 : -0.3) * (i % 3 - 1) * 0.6;
  return {
    position: V(corner ? -8.2 : (row ? 1 : -9) + stagger, 0.5 + floor * 3.9, (col - 1) * 4.4),
    yaw: row ? 0 : Math.PI, paint, corner,
    // Keep the upper block beyond the descending Credentials cable, and
    // the lower fall beyond that block as the levels separate.
    lead: corner ? (floor === 0 ? 8.4 : 7.8) : 6.4,
  };
});

function onCar({ position, yaw }, x, y, z) {
  return V(x, y, z).applyAxisAngle(V(0, 1, 0), yaw).add(position);
}

// Both the visible shell and its lantern-line socket read the same berth.
export const bankFittings = {
  ...Object.fromEntries(bays.flatMap((bay, i) => {
    const roof = "roof-" + (i + 1);
    return [[roof, onCar(bay, 3.5, 3.46, 0)], [roof + "-lead", onCar(bay, bay.lead, 3.51, 0)]];
  })),
  balcony: onCar(bays[0], 4.25, 0.16, 0.9),
};

/** Every workspace the crane and the tree serve: these, and the one on the hook. */
export const workspaces = bays.length + 1;
// The teal one on the lower floor is the first to be finished. The others are
// built bare until they are.
const FINISHED = [2];

/** The bank's ribbed skin from above, x along it and z across. */
function ribs() {
  const points = [];
  for (const sign of [-1, 1]) {
    const start = -sign * 3.5;
    points.push([start, -sign * 1.8]);
    for (let i = 0; i < 8; i++) {
      const x = start + sign * (i + 0.5) * 7 / 8;
      for (const [offset, relief] of [[-0.15, 0], [-0.055, 0.065], [0.055, 0.065], [0.15, 0]])
        points.push([x + sign * offset, -sign * (1.8 + relief)]);
    }
    points.push([-start, -sign * 1.8]);
  }
  return points;
}

/** A cabin that is not finished yet. Its sill alone has an ink line. */
function bare(frame, shape, paint) {
  const car = new Mesh(shape, M(paint));
  frame.add(car);
  const sill = box(car, 7.2, 0.22, 3.8, C.dark, 0, 0.05, 0);
  box(car, 7.2, 0.22, 3.8, C.dark, 0, 3.35, 0);
  box(car, 0.15, 2.7, 3, C.dark, 3.53, 1.65, 0);
  glow(car, 1, 1.9, C.win, 3.62, 1.25, -0.6, Math.PI / 2);
  glow(car, 1.1, 0.8, C.win, 3.62, 2.1, 0.9, Math.PI / 2);
  for (const sign of [-1, 1])
    for (const x of [-2, 0.2, 2.2]) glow(car, 1.1, 0.7, C.win, x, 2.2, sign * 1.9, sign > 0 ? 0 : Math.PI);
  outlineOnly(car, [sill]);
  return { car, sill };
}

/** The balcony at a cabin's door, with whoever stands on it. */
function balcony(car, corner, i) {
  const g = new Group();
  car.add(g);
  // At the tower keep the half in front of the door (negative local z).
  const width = corner ? 1.6 : 3.2, centre = corner ? -0.8 : 0;
  box(g, 1.2, 0.12, width, C.dark, 4.2, 0.1, centre);
  for (const side of [-1, 1])
    box(g, 0.08, 0.9, 0.08, C.dark, 4.75, 0.55, centre + side * (width / 2 - 0.1));
  box(g, 0.08, 0.08, width - 0.1, C.dark, 4.75, 1, centre);
  if (i === 5 || i === 8) figure(g, 4.25, 0.16, i === 5 ? -0.7 : 0.5, C.dark, i === 5 ? C.pale : C.teal);
  return g;
}

export function cabins({ frame, joint }) {
  const skin = ribs(), shape = new ExtrudeGeometry(new Shape(skin.map(([x, z]) => new Vector2(x, -z))), { depth: 3.3, bevelEnabled: false });
  shape.rotateX(-Math.PI / 2);
  for (const [i, { position, yaw, paint, corner }] of bays.entries()) {
    const { car, sill } = FINISHED.includes(i) ? cabin(frame, skin, paint) : bare(frame, shape, paint);
    car.position.copy(position);
    car.rotation.y = yaw;
    // The feet are let into the sill. Their centres follow the cross beams
    // in rack coordinates even where the cabin projects past a beam.
    const outer = yaw ? (corner ? -11.6 : -12.36) : 4.22;
    for (const [end, x] of [["outer", outer], ["aisle", yaw ? -5.64 : -2.22]]) {
      const along = (x - position.x) * (yaw ? -1 : 1);
      const foot = box(sill, 0.1, 0.04, 0.6, C.dark, along, -0.09, 0);
      outlineOnly(foot);
      joint(`foot-${i + 1}-${end}`, foot);
    }
    outlineOnly(balcony(car, corner, i));
  }
}

/** The bank's outline in plain boxes, for its shadow. */
export function bankShadow({ frame }) {
  for (const [i, { position, yaw, corner }] of bays.entries()) {
    const car = new Group();
    frame.add(car);
    car.position.copy(position);
    car.rotation.y = yaw;
    box(car, 7.2, 3.52, 3.8, C.dark, 0, 1.7, 0);
    balcony(car, corner, i);
  }
}
