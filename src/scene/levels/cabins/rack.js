import { figure, figureShadow } from "../../figures.js";
import { cabin } from "./cabin.js";
import { C, V, box, flat, group } from "./cast.js";

// A single part in the list denotes the bank of running workspaces: thirteen of
// one body, told apart by their paint.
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

// Two of them have an agent at the door.
const AT_THE_DOOR = new Map([[5, -0.7], [8, 0.5]]);
/** The balcony at a cabin's door. Its thin bars are a line already. */
function balcony(car, corner) {
  // At the tower keep the half in front of the door (negative local z).
  const width = corner ? 1.6 : 3.2, centre = corner ? -0.8 : 0;
  flat(box(car, 1.2, 0.12, width, C.dark, 4.2, 0.1, centre));
  for (const side of [-1, 1])
    flat(box(car, 0.08, 0.9, 0.08, C.dark, 4.75, 0.55, centre + side * (width / 2 - 0.1)));
  flat(box(car, 0.08, 0.08, width - 0.1, C.dark, 4.75, 1, centre));
}
function stand(parent, { position, yaw }) {
  const car = group(parent, ...position.toArray());
  car.rotation.y = yaw;
  return car;
}

export function cabins({ frame, joint }) {
  const skin = ribs();
  for (const [i, bay] of bays.entries()) {
    const { position, yaw, paint, corner } = bay, car = stand(frame, bay), sill = cabin(car, skin, paint);
    car.name = "cabin-" + (i + 1);
    // The feet are let into the sill. Their centres follow the cross beams
    // in rack coordinates even where the cabin projects past a beam.
    const outer = yaw ? (corner ? -11.6 : -12.36) : 4.22;
    for (const [end, x] of [["outer", outer], ["aisle", yaw ? -5.64 : -2.22]]) {
      const along = (x - position.x) * (yaw ? -1 : 1);
      joint(`foot-${i + 1}-${end}`, flat(box(sill, 0.1, 0.04, 0.6, C.dark, along, -0.09, 0)));
    }
    balcony(car, corner);
    if (AT_THE_DOOR.has(i)) figure(car, "agent").position.set(4.25, 0.16, AT_THE_DOOR.get(i));
  }
}

/** The bank's outline in plain boxes, for its shadow. */
export function bankShadow({ frame }) {
  for (const [i, bay] of bays.entries()) {
    const car = stand(frame, bay);
    box(car, 7.2, 3.52, 3.8, C.dark, 0, 1.7, 0);
    balcony(car, bay.corner);
    if (AT_THE_DOOR.has(i)) figureShadow(car, "agent").position.set(4.25, 0.16, AT_THE_DOOR.get(i));
  }
}
