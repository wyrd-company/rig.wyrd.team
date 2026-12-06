import assert from "node:assert/strict";
import { Raycaster, Vector3 } from "three";
import { assemble } from "../../assembly.js";
import { definitions } from "../../registry.js";
import installPods from "./pods.scene.js";

export default function verify({ parts }) {
  // Put the pair on every host role at once, including both side rails
  // and the centreline seats. Only the pod geometry is under test.
  const legs = Object.entries(parts).filter(([, part]) => part.kind === "leg");
  const primary = "leg-01-infra";
  const others = legs.map(([slug]) => slug).filter((slug) => slug !== primary);
  const fixture = Object.fromEntries(legs);
  fixture["swarm-manager"] = parts["swarm-manager"];
  for (const slug of ["arcane-agent", "docker-socket-proxy"])
    fixture[slug] = {
      ...parts[slug],
      on: primary,
      also_on: others,
    };

  const defs = definitions({
    "./levels/legs-and-keel/pods.scene.js": installPods,
    fixture: ({ include }) => include((part) => part.kind === "leg"),
  });
  const { instances } = assemble(fixture, defs);
  const proxies = instances.get("docker-socket-proxy");
  assert.deepEqual(
    proxies.map((proxy) => proxy.carrier.part.slug),
    [primary, ...others],
  );
  for (const proxy of proxies) {
    const agent = instances
      .get("arcane-agent")
      .find((instance) => instance.carrier === proxy.carrier);
    const centre = proxy.frame.getWorldPosition(new Vector3());
    const below = proxy.frame.localToWorld(new Vector3(0, -1, 0));
    const down = below.clone().sub(centre).normalize();
    const [lid] = new Raycaster(centre, down).intersectObject(agent.frame);
    const [base] = new Raycaster(below, down.clone().negate()).intersectObject(
      proxy.frame,
    );
    const leg = proxy.carrier.part.slug;
    assert.ok(lid && base, leg + " must have both contact surfaces");
    const gap = base.point.distanceTo(lid.point);
    assert.ok(
      gap < 1e-6,
      leg + " proxy and lid are " + gap.toFixed(6) + " m apart",
    );
  }
}
