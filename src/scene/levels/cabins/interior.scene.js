import { Group, MathUtils } from "three";
import { V } from "../../../proof/primitives.js";
import { defaultPlacements } from "../../defaults.js";
import { mountAt } from "../../fittings.js";
import { cabinFittings } from "../../routes.js";
import { cutaway, keys, machines, seats, stores } from "./cutaway.js";
import { pin, roofCorners, rope, seat, structure } from "./fittings.js";

// These seats are in the coordinate system of the proof machine that carries
// them. Its installed parts own the corresponding metal. A new, unshaped
// Feature takes the ordinary module body and a free position on the carrier.
const featureSeats = {
  "group-setup-access": {
    "ansible-feature": V(-0.43, 1.368, 0.66), chezmoi: V(0.29, 1.72, 0.41), sshd: V(0.30, 0.38, 0.53),
    "caddy-door": V(-1.24, 1.4, 0.05), "caddy-header-auth": V(-1.05, 0.77, 0.05),
  },
  "group-agent-sessions": {
    "t3-code": V(0, 1.4, -0.18),
    ...Object.fromEntries(seats.map((slug, i) => [slug, V((i - 2) * 0.48, 0.71, 0.9)])),
  },
  "group-workflows-events": {
    dagu: V(-0.07, 1.05, 0.57), vector: V(-0.87, 0.48, 0.28), "otel-collector": V(-0.94, 0.99, 0.14),
    "trowel-dish": V(0.52, 1.92, -0.22),
  },
  "group-toolchains": {
    "homebrew-feature": V(-0.62, 0.81, 0.38), "node-feature": V(0.6, 0.81, 0.40), "optional-toolchains": V(0, 0.4, 0.88),
  },
  "group-docker": { "docker-in-docker": V(0.52, 1, 0.69), "docker-outside-of-docker": V(1.28, 0.76, 0) },
  "group-local-build": { "local-build-feature": V(-0.62, 1.3, 0.22) },
};
const doorOrigin = V(-1.24, 0, -0.14);
const keyAt = i => V(-0.66 + 0.23 * i, 2.12, 0.5);
const machineAnchor = {
  ansible: [-0.42, 1.78, 0.47], t3: [1.34, 0.74, 0.42], dagu: [0.35, 0.2, 0.22],
  tanks: [0.83, 0.22, 0.48], engine: [-0.86, 0.23, 0.53], bench: [0.53, 0.78, 0.43],
};
const move = (t, lo, hi) => MathUtils.smoothstep(t, lo, hi);

function slide(ctx, name, start, template = cutaway().slides[name]) {
  const node = template.clone();
  ctx.frame.add(node);
  ctx.joint(name, node);
  const { home, ex } = template.userData;
  ctx.onPose(({ cabin }) => node.position.copy(home).addScaledVector(ex, move(cabin, start, start + 0.23)));
  return node;
}

function fitted(kind, slots) {
  return ctx => {
    const point = slots[ctx.carrier?.part.slug]?.[ctx.part.slug];
    if (!point || !ctx.carrier?.body.fittings.seats) return defaultPlacements[kind](ctx);
    mountAt(ctx.frame, ctx.carrier, "seats", ctx.part.slug);
    ctx.frame.position.add(point);
  };
}

function cast(slug, offset = V(), origin = V()) {
  const node = cutaway().shapes.get(slug).clone();
  node.position.copy(origin).sub(offset);
  return node;
}

export default function install({ include, defineBody, placePart, definePlacement }) {
  include(p => p.level === "02");
  placePart("new-cabin", ctx => {
    seat("mount")(ctx);
    ctx.frame.rotateY(1.53);
  });
  const floor = structure(ctx => {
    ctx.frame.add(cutaway().slides.shell.clone());
    const die = cutaway().define.clone(), ward = cutaway().provision.clone();
    ctx.frame.add(die, ward);
    ctx.joint("die", die);
    ctx.joint("ward", ward);
    ctx.onPose(({ cabin }) => {
      die.position.z = MathUtils.lerp(2.65, -1.76, move(cabin, 0, 0.2));
      ward.position.y = MathUtils.lerp(0.45, 3.82, move(cabin, 0.2, 0.4));
    });
  }, V(0, 0, 1.51), {
    ...cabinFittings, mount: V(), collector: pin("otel-collector", "out"),
    roof: pin("cabin-shell", "lug"), feed: pin("cabin-shell", "feed"), "roof-seat": pin("cabin-shell", "roof"),
  });
  defineBody("new-cabin", floor);
  placePart("cabin-shell", seat("mount"));
  defineBody("cabin-shell", structure(ctx => {
    const roof = slide(ctx, "roof", 0.4);
    const shutter = slide(ctx, "front", 0.4);
    // The panel tips outward, travels flat under the rising bonnet, then lowers into the rear guides.
    ctx.onPose(({ cabin }) => {
      const raised = move(cabin, 0.4, 0.465) - move(cabin, 0.545, 0.6);
      const tilt = Math.PI * 0.5 * raised;
      const across = move(cabin, 0.465, 0.545);
      shutter.rotation.x = -tilt;
      shutter.position.y += 2.25 * raised;
      shutter.position.z += 0.8 * Math.sin(tilt) * (1 - 2 * across);
    });
    ctx.joint("lug", roof, V(3.28, 0.59, 0.03));
    ctx.joint("bonnet", roof, V(0, -0.4, 1.57));
    ctx.joint("cleat", roof, V(-2.83, 0.69, 0.26));
    ctx.joint("lantern", roof, V(-3.15, 0.70, 0.31));
    roofCorners.forEach(([x, z], i) => ctx.joint("sling" + i, roof, V(x, 0.15, z)));
  }, "bonnet", {
    roof: "roof", mount: "roof", skills: "cleat", lantern: "lantern", lug: "lug", feed: pin("registry-line", "in"),
    ...Object.fromEntries(roofCorners.map((_, i) => ["sling" + i, "sling" + i])),
  }));

  definePlacement("module", fitted("module", featureSeats));
  const inlets = {
    "caddy-door": V(-1.24, 1.99, -0.005),
    // Mount on the outer collar's right side, clear of the support post.
    "trowel-dish": V(0.62, 1.92, -0.22),
  };
  for (const [slug, point] of Object.values(featureSeats).flatMap(Object.entries)) {
    const origin = slug === "caddy-header-auth" ? doorOrigin : V();
    const inlet = inlets[slug]?.clone().sub(point) ?? V();
    // The cable exits through the front wall of the funnel, above the Vector manifold.
    const outlet = slug === "otel-collector" ? V(-0.94, 0.99, 0.128).sub(point) : V();
    defineBody(slug, { anchor: V(), fittings: { in: inlet, out: outlet }, build: () => [cast(slug, point, origin)] });
  }

  definePlacement("group", ctx => {
    if (!Object.hasOwn(machines, ctx.part.slug)) return defaultPlacements.group(ctx);
    seat("mount")(ctx);
  });
  for (const [slug, name] of Object.entries(machines)) {
    const pt = V(...machineAnchor[name]);
    defineBody(slug, {
      anchor: "body",
      fittings: { mount: "extras", seats: "machine", in: "body", out: "body",
        ...(name === "t3" && { in: pin("cabin-shell", "skills"), out: "outlet" }) },
      build(ctx) {
        const root = slide(ctx, name, name === "ansible" ? 0.55 : ["t3", "dagu"].includes(name) ? 0.76 : 0.4);
        const machine = root.children.find(n => n.name);
        ctx.joint("machine", machine);
        ctx.joint("body", machine, pt);
        ctx.joint("extras", machine, V(0, 0.05, -1.1));
        // The deck lip projects beyond the left stand, leaving the outlet in a single casting.
        if (name === "t3") ctx.joint("outlet", machine, V(-0.9, 0.54, 0.46));
      },
    });
  }

  for (const slug of ["configuration-owners", "wyrwood-roots", "crates"]) placePart(slug, seat("mount"));
  defineBody("configuration-owners", structure(() => [cast("configuration-owners")], V(2.7, 0, 1.6)));
  defineBody("wyrwood-roots", structure(ctx => {
    const sockets = cast("wyrwood-roots");
    ctx.frame.add(sockets);
    sockets.children.filter(n => n.isGroup).forEach((socket, i) => {
      const plug = socket.children.find(n => n.isGroup);
      ctx.joint("plug" + i, plug);
      if (!i) ctx.joint("lead", plug, V(-0.64, -0.13, 1));
      ctx.onPose(({ cabin }) => { plug.position.z = (2.15 + i * 0.48) * (1 - move(cabin, 0.2, 0.4)); });
    });
  }, V(-3.86, -0.17, 1.52), { in: "lead", out: "lead" }));

  placePart("identity-keys", seat("key-rail"));
  defineBody("identity-keys", structure(() => [cast("identity-keys")], V(-0.11, 2.27, 0.445), { seats: V(), mount: V(-0.42, 2.25, 0.5) }));
  const keySlots = Object.fromEntries(keys.map((s, i) => [s, keyAt(i)]));
  definePlacement("key", fitted("key", { "identity-keys": keySlots }));
  for (const [slug, point] of Object.entries(keySlots))
    defineBody(slug, { anchor: V(), fittings: { mount: V() }, build: () => [cast(slug, point)] });
  placePart("telemetry-loose-end", seat("key-rail"));
  defineBody("telemetry-loose-end", structure(() => [cast("telemetry-loose-end", V(), doorOrigin)],
    V(-2.19, -2.22, 0.42), { out: V(-2.16, -2.46, 0.42) }));

  const crateWidths = [1.62, 1.44, 1.54, 1.4], crateHeights = [0.76, 0.93, 0.66, 0.83];
  const cradle = structure(ctx => {
    ctx.frame.add(cast("crates"));
    for (const s of Object.keys(cradle.spans)) rope(ctx, s, 0.04);
  }, V(3.68, -0.22, 1.42), { mount: V(), backup: pin("crate-workspace", "bin") });
  cradle.spans = {};
  definePlacement("crate", ctx => {
    if (!Object.hasOwn(stores, ctx.part.slug)) return defaultPlacements.crate(ctx);
    seat("mount")(ctx);
  });
  for (const [i, [slug, name]] of Object.entries(stores).entries()) {
    const fittings = { mount: "bin", bin: "bin" };
    const ends = [-1, 1].map((side, j) => {
      const which = name + j;
      // Seat the free tie halfway along the front brace, clear of the rear brace at their apex.
      const dx = side * crateWidths[i] * 0.43;
      const x = [-2.93, -0.98, 1, 2.98][i];
      const onCheek = Math.abs(x + dx) > 3.54;
      const soffit = onCheek ? -0.205 : -0.15;
      const support = onCheek ? cradle : floor;
      support.fittings[which] = V(x + dx, soffit, 0.33);
      cradle.spans[which] = [pin(onCheek ? "crates" : "new-cabin", which), pin(slug, which)];
      fittings[which] = which;
      return { which, dx, soffit };
    });
    defineBody(slug, { anchor: "case", fittings, build(ctx) {
      const bin = slide(ctx, "crate:" + name, 0.4);
      ctx.joint("bin", bin);
      ctx.joint("case", bin, name === "shared" ? V(0, 0, 0.5) : V(-0.3, 0, 0.51));
      // Only the free length below the underframe is exposed. The eye
      // retracts into the cradle as the crate rises home.
      const eyeHeight = crateHeights[i] / 2 + 0.245;
      for (const { which, dx, soffit } of ends) {
        const eye = new Group();
        eye.position.set(dx, eyeHeight, 0.33);
        bin.add(eye);
        ctx.joint(which, eye);
        ctx.onPose(() => { eye.position.y = Math.min(eyeHeight, soffit - bin.position.y); });
      }
    } });
  }
  defineBody("crates", cradle);
  placePart("menagerie-backup", seat("backup"));
  defineBody("menagerie-backup", structure(() => [cast("menagerie-backup")], V(0.275, 0.07, 0.65)));

  // The ferrule and last bent length exist on the roof even while the far
  // end awaits its horizon light. The long span follows both live fittings.
  placePart("registry-line", seat("roof-seat"));
  const line = structure(ctx => {
    ctx.frame.add(cast("registry-line"));
    rope(ctx, "supply", 0.021);
    rope(ctx, "drop", 0.021);
  }, V(3.28, 0.72, 0.03), { in: V(3.72, 0.83, -0.22), out: V(3.28, 0.59, 0.03) });
  defineBody("registry-line", { ...line, spans: {
    supply: [pin("horizon-registry", "line"), pin("menagerie-crane", "fairlead-in")],
    drop: [pin("menagerie-crane", "fairlead-out"), pin("new-cabin", "feed")],
  } });
}
