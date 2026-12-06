// The proof builds each machine as a single casting with unlabelled children.
// Separate the existing meshes at their physical seats before the scene batches
// them. The same geometry and pigment can then carry individual picking IDs.
import { Group } from "three";
import { buildCabin } from "../../../proof/cabin.js";

export const machines = {
  "group-setup-access": "ansible",
  "group-agent-sessions": "t3",
  "group-workflows-events": "dagu",
  "group-toolchains": "tanks",
  "group-docker": "engine",
  "group-local-build": "bench",
};
export const stores = {
  "crate-workspace": "workspace", "crate-state": "state",
  "crate-shared-mounts": "shared", "crate-repos": "repos",
};
export const seats = ["codex-cli", "claude-code-cli", "grok-cli", "antigravity-cli", "pi"];
export const keys = ["key-operator", "key-harness-app", "key-automation-app"];

let library;
export function cutaway() {
  if (library) return library;
  const proof = { hero: new Group(), heroParts: [], parts: {}, anchors: {}, dyn: [] };
  buildCabin(proof, () => {});
  const slides = Object.fromEntries(Object.entries(proof.parts).map(([name, root]) => [name.slice(5), root]));
  const shapes = new Map();
  function take(from, slug, select) {
    const nodes = from.children.filter(select);
    if (!nodes.length) throw Error("No proof meshes at the seat of " + slug);
    const body = new Group();
    body.add(...nodes);
    shapes.set(slug, body);
    return body;
  }
  const machine = name => slides[name].children.find(node => node.name);
  const setup = machine("ansible");
  const door = setup.children.find(n => n.isGroup);
  take(door, "telemetry-loose-end", n => n.isGroup || n.geometry.type === "TubeGeometry");
  take(door, "caddy-header-auth", n => n.position.x > 0.1);
  take(setup, "caddy-door", n => n === door);
  take(setup, "identity-keys", n => n.position.y === 2.25 && n.position.z < 0.5);
  keys.forEach((slug, i) => take(setup, slug, n => n.position.y > 2 && Math.abs(n.position.x - (-0.66 + 0.23 * i)) < 0.08));
  take(setup, "sshd", n => n.position.y === 0.38 && n.position.x > 0);
  take(setup, "chezmoi", n => n.position.x > 0 && n.position.y > 0.5);
  take(setup, "ansible-feature", n => n.position.x < 0 && n.position.y > 0.3 && n.position.y < 1.5 && n.position.z > 0.3);

  const sessions = machine("t3");
  take(sessions, "t3-code", n => n.isGroup);
  seats.forEach((slug, i) => take(sessions, slug, n => n.position.z > 0.65 && n.position.x === (i - 2) * 0.48));

  const clock = machine("dagu");
  take(clock, "trowel-dish", n => n.position.x > 0);
  take(clock, "dagu", n => n.position.x === -0.07);
  take(clock, "otel-collector", n => n.geometry.type === "LatheGeometry");
  take(clock, "vector", n => ["TubeGeometry", "CylinderGeometry"].includes(n.geometry.type));

  const tanks = machine("tanks");
  take(tanks, "homebrew-feature", n => n.isGroup && n.position.x < 0);
  take(tanks, "node-feature", n => n.isGroup && n.position.x > 0);
  take(tanks, "optional-toolchains", n => n.position.z === 0.88);
  const motor = machine("engine");
  take(motor, "docker-outside-of-docker", n => n.position.x > 0.8 && n.position.y > 0.4);
  take(motor, "docker-in-docker", n => n.position.y >= 0.35 || n.geometry.type === "TubeGeometry");
  take(machine("bench"), "local-build-feature", n => n.isGroup);

  const base = slides.shell;
  take(base, "configuration-owners", n => n.position.x > 2 && n.position.z > 1.5);
  take(base, "wyrwood-roots", n => n.position.x < -3.8);
  take(base, "crates", n => n.position.y === -0.02 || n.position.y === -0.14);
  take(slides.roof, "registry-line", n => ["TorusGeometry", "TubeGeometry"].includes(n.geometry?.type));
  take(slides["crate:workspace"], "menagerie-backup", n => n.position.x > 0.1 && n.position.z >= 0.64);
  library = { slides, shapes, define: proof.define, provision: proof.provision };
  return library;
}
