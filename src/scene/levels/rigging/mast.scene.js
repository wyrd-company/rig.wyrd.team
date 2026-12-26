import { V } from "../../../proof/primitives.js";
import { figure, figureShadow } from "../../figures.js";
import { mountAt } from "../../fittings.js";
import { handrail, landing, reach, rim } from "./landing.js";
import { locker } from "./locker.js";
import { angle, mast, mastShadow, spiral } from "./mast.js";
import { light, lightHeight, lightShadow, pennant, pennantPitch, pennantShadow, pole, poleAt } from "./masthead.js";
import { plumbLine } from "./plumb-line.js";
import { deck, elevations, structure, yardHeight } from "./structure.js";

function placeLanding({ frame, part, index, count }) {
  const y = elevations.get(part.slug) ?? 37 + 24 * (index + 0.5) / count;
  frame.position.copy(spiral(y, reach));
  frame.rotation.y = -angle(y);
}

// Who stands where, and how far round from straight out of the mast they face,
// in degrees toward +z: what they are busy with, with their mark to the camera.
const standing = {
  "landing-frame": ["operator", 110],
  "landing-own": ["agent", -50],
  "landing-prove": ["agent", 110],
  "landing-review": ["reviewer", -20],
  "landing-merge": ["holder", 180],
};
function figures() {
  const seats = new WeakMap();
  // The scene shades each copy straight after it builds it.
  let kind;
  return [{
    ...structure(({ frame, joint, part }) => {
      const seat = seats.get(frame);
      [kind] = standing[seat?.part.slug] ?? ["agent"];
      // The balcony passenger stays with the cabin when the levels part in the
      // manifest, so take it off the lift the scene put this level on.
      if (seat?.part.slug === "cabin") mountAt(frame, seat, "balcony", part.slug);
      const person = figure(frame, kind);
      joint("feet", person);
      joint("coat", person, V(0, 0.728, 0));
    }, "coat", { mount: "feet" }),
    shadow({ frame }) { figureShadow(frame, kind); },
  }, ({ frame, carrier, part }) => {
    const [, facing] = standing[carrier.part.slug] ?? [];
    mountAt(frame, carrier, facing === undefined ? "balcony" : "mount", part.slug);
    frame.rotation.y = -(facing ?? 0) * Math.PI / 180;
    seats.set(frame, carrier);
  }];
}

const offset = (x, y, z) => ({ frame }) => frame.position.set(x, y, z);

export default function install({ include, defineBody, defineDefault, definePlacement, placePart }) {
  const structures = {
    mast: [{ ...structure(mast, V(0, yardHeight - deck, 5)), shadow: mastShadow }, ({ frame, carrier, part }) => mountAt(frame, carrier, "mast-foot", part.slug)],
    "skills-repository": [{ ...structure(light, V(0, 0.18, 0), { out: V(0.25, 0.25, -0.12), lanterns: V(0, 0.3, 0) }), shadow: lightShadow },
      offset(0, lightHeight - deck, 0)],
    "kaizen-locker": [structure(locker, V(0, 1.1, 0)), offset(-1.72, 0, 0.4)],
    "operators-and-agents": figures(),
    "instruction-pennants": [structure(pole, V(0, -3.84, 0)), offset(...poleAt.toArray())],
  };
  // Hang the bob one post round from the tip, over bare deck beside the rack.
  const { point, a } = rim[6];
  // The callout is named on the reel, clear of the round rail.
  structures["plumb-line"] = [structure(plumbLine(elevations.get("landing-review") + handrail - 35.16), V(-0.06, 0, 0)), ({ frame }) => {
    frame.position.copy(point);
    frame.rotation.y = -a;
    frame.translateX(0.22);
  }];

  include(p => p.level === "04");
  for (const [slug, [body, rule]] of Object.entries(structures)) {
    defineBody(slug, body);
    placePart(slug, rule);
  }
  defineDefault("landing", landing);
  definePlacement("landing", placeLanding);
  defineDefault("pennant", { anchor: V(-1.45, -0.32, 0), fittings: { line: V() }, build: pennant, shadow: pennantShadow });
  definePlacement("pennant", ({ frame, index }) => {
    frame.position.set(0, -pennantPitch * index, 0);
    frame.rotation.y = 1.05;
  });
}
