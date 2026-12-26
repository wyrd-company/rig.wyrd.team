import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { V, C, M, add } from "../../../proof/primitives.js";
import { ALONG, HANGS, JIB, JIB_BACK } from "./measures.js";

// The tower origin is at the underside of the overlay deck.
const jibEnd = V(...JIB), jibBack = V(...JIB_BACK);
// The registry line is held at both ends inside the jib's closed box.
export const registryFairleads = {
  "fairlead-in": jibBack.clone().lerp(jibEnd, 0.10).add(V(0, 0.35, 0)),
  "fairlead-out": jibBack.clone().lerp(jibEnd, 0.36).add(V(0, -0.35, 0)),
};
export const hoist = V(0, 27, 0).lerp(jibEnd, ALONG);
export const hook = hoist.clone().add(V(0, -6, 0));
/** Where the container hangs, its sill under the hook. */
export const berth = V(hoist.x, HANGS, hoist.z);

export const deckTop = 0.12;

export function plinth({ frame, joint }) {
  const base = add(frame, new Group());
  joint("plinth", base);

  // In tower coordinates the cut runs from (-1.5, 0.6) to (5, -2.4).
  const edge = x => 0.6 - (x + 1.5) * 3 / 6.5;
  const rim = new Shape([
    new Vector2(-1.1, edge(-1.1)), new Vector2(1.1, edge(1.1)),
    new Vector2(1.1, -1.1), new Vector2(-1.1, -1.1),
  ]);
  const thickness = 0.1;
  const shelf = new ExtrudeGeometry(rim, { depth: thickness, bevelEnabled: false });
  shelf.rotateX(Math.PI / 2);
  joint("shelf", add(base, new Mesh(shelf, M(C.oxide)), 0, deckTop, 0));

  // The web projects normal to the cut. Its top 2 cm bear against the deck edge.
  const web = new Shape([new Vector2(0, 0), new Vector2(0.9, 0), new Vector2(0, -0.65)]);
  const gusset = new ExtrudeGeometry(web, { depth: 0.24, bevelEnabled: false });
  gusset.translate(0, 0, -0.12);
  const bracket = add(base, new Mesh(gusset, M(C.dark)), 0, deckTop - thickness, edge(0));
  bracket.rotation.y = Math.atan2(6.5, -3);
  joint("bracket", bracket);
}
