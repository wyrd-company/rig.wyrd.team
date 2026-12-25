// A finished cabin on the rack, as design/briefs/finish-cabins.md has it. Its
// own axes are the car's: x along it to the door end, y up from its sill and z
// across it.
import { C, V, add, box, glow } from "./cast.js";
import { skin } from "./loft.js";

const LONG = 7.2, DEEP = 3.8, BAND = 0.22, CAST = 0.3;
const SILL = 0.05, HEAD = 3.35;   // the middles of the sill and the head frame
const PROUD = 1.915;              // a window frame's face, 5 cm out from the ribs

/** Flat faces from corners taken four at a time. */
const quads = list => {
  const corners = list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]);
  return skin(corners, corners.map((_, i) => i));
};

/** The ribbed sides, from the outline that the bank's other skins are cut to.
 * The sill and the head frame cover its two ends, so it has none. */
const walls = (outline, high) => quads(outline.map(([x, z], i) => {
  const [nx, nz] = outline[(i + 1) % outline.length];
  return [V(nx, 0, nz), V(x, 0, z), V(x, high, z), V(nx, high, nz)];
}));

/** A band round a pane, and its four edges back to the skin. */
function surround(w, h, band, proud) {
  const at = (inset, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => V(x * (w / 2 - inset), y * (h / 2 - inset), z));
  const outer = at(0, 0), inner = at(band, 0), foot = at(0, -proud);
  return quads([0, 1, 2, 3].flatMap(i => {
    const j = (i + 1) % 4;
    return [[outer[i], outer[j], inner[j], inner[i]], [foot[i], foot[j], outer[j], outer[i]]];
  }));
}

/** Builds the car and gives back its mesh and its sill, which the feet are let into. */
export function cabin(parent, outline, paint) {
  const car = add(parent, walls(outline, 3.3), paint);
  // The sill and the head frame leave a corner for a casting at each end of their rails.
  const [sill] = [["sill", SILL], ["head", HEAD]].map(([name, y]) => {
    for (const side of [-1, 1]) {
      const z = side * (DEEP - CAST) / 2;
      box(car, LONG - 2 * CAST, BAND, CAST, C.dark, 0, y, z);
      for (const end of [-1, 1]) box(car, CAST, BAND, CAST, C.slate, end * (LONG - CAST) / 2, y, z)
        .name = `casting-${name}-${end > 0 ? "door" : "back"}-${side > 0 ? "right" : "left"}`;
    }
    return box(car, LONG, BAND, DEEP - 2 * CAST, C.dark, 0, y, 0);
  });
  for (const side of [-1, 1]) for (const x of [-2, 0.2, 2.2]) {
    glow(car, 1.1, 0.7, C.win, x, 2.2, side * 1.9, side > 0 ? 0 : Math.PI);
    add(car, surround(1.4, 1, 0.15, 0.12), C.dark, x, 2.2, side * PROUD).rotation.y = side > 0 ? 0 : Math.PI;
  }
  // The door end. Nothing on it is further out than the lit door.
  box(car, 0.15, 2.7, 3, C.dark, 3.53, 1.65, 0);
  glow(car, 1, 1.9, C.win, 3.62, 1.25, -0.6, Math.PI / 2);
  glow(car, 1.1, 0.8, C.win, 3.62, 2.1, 0.9, Math.PI / 2);
  for (const z of [-1.3, 0.1]) box(car, 0.12, HEAD - SILL - BAND, 0.08, C.slate, 3.56, (SILL + HEAD) / 2, z);
  return { car, sill };
}
