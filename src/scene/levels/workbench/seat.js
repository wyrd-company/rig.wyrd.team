import { V } from "../../../proof/primitives.js";
import { mountAt } from "../../fittings.js";

export function seat({ frame, carrier, part }, fitting, x = 0, y = 0, z = 0) {
  mountAt(frame, carrier, fitting, part.slug);
  frame.position.add(V(x, y, z));
}
