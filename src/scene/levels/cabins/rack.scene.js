import { V } from "../../../proof/primitives.js";
import { surveyed } from "../../fittings.js";
import { bankFittings, bankShadow, cabins } from "./rack.js";
import { crane, craneShadow } from "./crane.js";
import { overlay, overlayShadow } from "./deck.js";
import { berth, hook, registryFairleads } from "./landmarks.js";
import { slingLugs } from "./container.js";
import { TOWER, TURN } from "./measures.js";
import { pin, rope, seat, structure } from "./fittings.js";
import { scaffold, scaffoldShadow } from "./scaffold.js";
import { tree, treeShadow } from "./wyrwood.js";

export default function install({ include, defineBody, placePart }) {
  const fixed = {
    "overlay-deck": [overlay, V(0, 0.11, -6.95), surveyed(0, 22, 0), { mount: V(0, 0, 0) }, overlayShadow],
    "cabin-rack": [scaffold, V(4.7, 10, -6.4), seat("mount"), { mount: V(0, 0, 0) }, scaffoldShadow],
    // On the lower floor, which the container on the hook leaves in view.
    cabin: [cabins, V(2.55, 2.75, -6.21), seat("mount"), {
      ...bankFittings, mount: pin("new-cabin", "mount"), collector: pin("group-connection-strip", "telemetry"),
    }, bankShadow],
    // Inside the trunk over the lifting bar, so that it is seen from both its views.
    wyrwood: [tree, V(-7.2, 29.4, 2.4), surveyed(1, 10.6, 0), { in: V(0, 3.25, 0), out: V(-5.437, 21.102, 0.102) }, treeShadow],
  };
  // One seat on the hook block's underside for each sling, on the side its lug
  // on the lifting bar is.
  const up = V(0, 1, 0);
  const hookSeats = Object.fromEntries(slingLugs.map(({ x, z }, i) => [
    "sling" + i, hook.clone().add(V(Math.sign(x) * 0.22, -0.4, Math.sign(z) * 0.18).applyAxisAngle(up, TURN)),
  ]));
  const slings = Object.fromEntries(slingLugs.map((_, i) => [
    "sling" + i, [pin("menagerie-crane", "sling" + i), pin("new-cabin", "sling" + i)],
  ]));
  const derrick = structure(ctx => {
    crane(ctx);
    for (const name of Object.keys(slings)) rope(ctx, name, 0.045);
  }, V(-0.8, 18, -0.8), {
    in: V(0, 25.98, -1.39), out: V(0, 25.98, -1.39), mount: berth,
    ...hookSeats, hook: hook.clone().add(V(0, -0.4, 0)),
    ...registryFairleads,
  });
  defineBody("menagerie-crane", { ...derrick, shadow: craneShadow, spans: slings, fixedTo: "overlay-deck" });
  placePart("menagerie-crane", surveyed(...TOWER));
  include(p => p.slug === "menagerie-crane" || Object.hasOwn(fixed, p.slug));
  for (const [slug, [build, anchor, placement, fittings, shadow]] of Object.entries(fixed)) {
    defineBody(slug, { ...structure(build, anchor, fittings), shadow });
    placePart(slug, placement);
  }
}
