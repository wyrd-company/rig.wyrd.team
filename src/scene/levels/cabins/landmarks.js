import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { V, C, M, add, beam, box, glow } from "../../../proof/primitives.js";
import { tag } from "../../../proof/catalog.js";
import { ALONG, HANGS, JIB } from "./measures.js";

// The tower origin is at the underside of the overlay deck.
const jibEnd = V(...JIB), jibBack = V(-4.5, 27.2, 3.3);
// The registry supply enters the upper face of the jib near the counterweight.
export const registryFairleads = {
  "fairlead-in": jibBack.clone().lerp(jibEnd, 0.10).add(V(0, 0.35, 0)),
  "fairlead-out": jibBack.clone().lerp(jibEnd, 0.36).add(V(0, -0.35, 0)),
};
export const hoist = V(0, 27, 0).lerp(jibEnd, ALONG);
export const hook = hoist.clone().add(V(0, -6, 0));
/** Where the container hangs, its sill under the hook. */
export const berth = V(hoist.x, HANGS, hoist.z);

const deckTop = 0.12;

function buildPlinth({ frame, joint }) {
  const plinth = add(frame, new Group());
  joint("plinth", plinth);

  // In tower coordinates the cut runs from (-1.5, 0.6) to (5, -2.4).
  const edge = x => 0.6 - (x + 1.5) * 3 / 6.5;
  const rim = new Shape([
    new Vector2(-1.1, edge(-1.1)), new Vector2(1.1, edge(1.1)),
    new Vector2(1.1, -1.1), new Vector2(-1.1, -1.1),
  ]);
  const thickness = 0.1;
  const shelf = new ExtrudeGeometry(rim, { depth: thickness, bevelEnabled: false });
  shelf.rotateX(Math.PI / 2);
  joint("shelf", add(plinth, new Mesh(shelf, M(C.oxide)), 0, deckTop, 0));

  // The web projects normal to the cut. Its top 2 cm bear against the deck edge.
  const web = new Shape([new Vector2(0, 0), new Vector2(0.9, 0), new Vector2(0, -0.65)]);
  const gusset = new ExtrudeGeometry(web, { depth: 0.24, bevelEnabled: false });
  gusset.translate(0, 0, -0.12);
  const bracket = add(plinth, new Mesh(gusset, M(C.dark)), 0, deckTop - thickness, edge(0));
  bracket.rotation.y = Math.atan2(6.5, -3);
  joint("bracket", bracket);
}

export function crane({ frame, joint }) {
  buildPlinth({ frame, joint });
  const tower = add(frame, new Group());
  joint("tower", tower);
  for (const [side, x] of [["left", -0.8], ["right", 0.8]]) {
    for (const [row, z] of [["outboard", -0.8], ["inboard", 0.8]]) {
      const post = box(tower, 0.3, 24 - deckTop, 0.3, C.oxide, x, (24 + deckTop) / 2, z);
      joint(row + "-" + side, post);
    }
  }
  for (let y = 1.5; y < 24; y += 2.2) {
    for (const sign of [-1, 1]) {
      const crossBrace = beam(tower, V(sign * 0.8, y, sign * 0.8), V(-sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
      const sideBrace = beam(tower, V(sign * 0.8, y, -sign * 0.8), V(sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
      // These narrow members already draw a line at the scale of the bank.
      crossBrace.userData.plate = true;
      sideBrace.userData.plate = true;
    }
  }
  box(frame, 2.8, 2.4, 2.8, C.oxide, 0, 25.2, 0);
  glow(frame, 2, 1, C.win, 1.42, 25.4, 0, Math.PI / 2);
  glow(frame, 2, 1, C.win, 0, 25.4, -1.42, Math.PI);
  tag(frame, "MENAGERIE CRANE", 2.7, 0.6, 0, 24.4, -1.42, Math.PI);
  beam(frame, jibBack, jibEnd, 0.9, 0.9, C.oxide);
  for (const tip of [jibEnd, jibBack]) {
    const stay = beam(frame, V(0, 31.5, 0), tip, 0.12, 0.12, C.dark);
    stay.userData.plate = true;
  }
  box(frame, 0.5, 5, 0.5, C.oxide, 0, 29, 0);
  box(frame, 2.2, 1.8, 2.2, C.dark, jibBack.x, 26.2, jibBack.z);
  beam(frame, hoist, hook, 0.1, 0.1, C.dark);
  box(frame, 0.8, 0.8, 0.8, C.mustard, hook.x, hook.y, hook.z);
}
