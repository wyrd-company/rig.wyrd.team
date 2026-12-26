import { Box3, Vector3 } from "three";
import { location } from "../../assembly.js";
import { galleryFloor, galleryFoot } from "./masthead.js";
import { mastHead, mastRadius, mastTop } from "./structure.js";

const ladder = { body: "mast", piece: "ladder" };
const pole = { body: "mast", piece: "pole" };
const lines = pick => ({ body: "lantern-lines", piece: "lengths", pick: ({ frame }) => frame.children.filter(n => n.isMesh && pick(n)) });

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function landings({ step, instance, slugs = [] }) {
  if (step) return [];
  const cases = [];
  const mast = instance("mast");
  const steps = mast.joints?.get("treads") ?? mast.frame;
  for (const name of ["frame", "own", "prove", "review", "merge"]) {
    const body = "landing-" + name;
    const landing = instance(body);
    const floor = { body, piece: "floor" };
    for (const piece of landing.joints?.keys() ?? []) {
      if (piece.startsWith("post-"))
        cases.push({ id: `L1 ${name} ${piece}`, kind: "bears", a: { body, piece }, b: floor });
    }
    cases.push({ id: "L3 " + name, kind: "apart", a: ladder, b: floor });

    // A hand's breadth for the rim, the tub, the beam, the clamp and the rail.
    cases.push({ id: "L14 " + name, kind: "apart", a: { body }, b: ladder, gap: 0.1 });
    // The clamp goes round the mast on every side. Look beside a corner of the
    // mast, where its flats do not fall away from the ring.
    cases.push({
      id: "L8 " + name, kind: "meets", a: { body, piece: "clamp" }, b: pole,
      joint() {
        const { y } = landing.joints.get("clamp").position, radius = mastRadius(body, y), turn = 0.008;
        const at = new Vector3(radius * Math.sin(turn), landing.frame.position.y + y, radius * Math.cos(turn));
        return { at: mast.frame.localToWorld(at), direction: new Vector3(-Math.sin(turn), 0, -Math.cos(turn)).transformDirection(mast.frame.matrixWorld) };
      },
    });

    const local = p => landing.frame.worldToLocal(p);
    const mount = local(location(landing, "mount"));
    const inverse = landing.frame.matrixWorld.clone().invert();
    function bounds(mesh) {
      const transform = inverse.clone().multiply(mesh.matrixWorld);
      const { position } = mesh.geometry.attributes;
      const box = new Box3(), vertex = new Vector3();
      for (let i = 0; i < position.count; i++)
        box.expandByPoint(vertex.fromBufferAttribute(position, i).applyMatrix4(transform));
      return box;
    }
    const slab = landing.joints?.get("floor") ?? landing.frame.children.find(n => n.geometry?.type === "CylinderGeometry");
    const top = bounds(slab).max.y;
    const bottom = mount.clone().setY(top + 0.02);
    cases.push({
      id: "L5 " + name, kind: "clear", body,
      space: () => ({ kind: "cylinder", radius: 0.4, bottom, height: 1.98 }),
      allow: [{ body: "operators-and-agents", on: body }],
    });

    const treads = steps.children.map(bounds).sort((a, b) => a.max.y - b.max.y);
    const arrival = treads.findLastIndex(tread => tread.max.y <= top + 1e-7);
    for (const way of name === "merge" ? ["on"] : ["on", "off"]) {
      cases.push({
        id: `L4 ${name} ${way}`, kind: "clear", body, allow: [ladder],
        space() {
          const start = treads[arrival + Number(way === "off")]?.getCenter(new Vector3()).setY(bottom.y);
          if (!start || arrival < 0) throw Error("missing ladder tread");
          const delta = bottom.clone().sub(start);
          const depth = delta.length() - 0.4;
          return { kind: "box", width: 0.6, height: 1.9, depth, yaw: Math.atan2(delta.x, delta.z),
            bottom: start.addScaledVector(delta.normalize(), depth / 2) };
        },
      });
    }
  }
  const landing = name => ({ body: "landing-" + name });
  cases.push(
    { id: "L10 project ring", kind: "apart", a: landing("frame"), b: { body: "project-overlays" }, gap: 0.2 },
    { id: "L10 lantern line", kind: "apart", a: landing("frame"), b: { body: "lantern-lines" }, gap: 0.15 },
    { id: "L11", kind: "apart", a: landing("prove"), b: { body: "lantern-lines" }, gap: 0.2 },
    { id: "L12", kind: "apart", a: { ...landing("review"), piece: "floor" }, b: { body: "plumb-line" }, gap: 0.07 },
    { id: "L13 project ring", kind: "apart", a: { body: "lantern-designing" }, b: { body: "project-overlays" }, gap: 0.15 },
    { id: "L13 landing", kind: "apart", a: { body: "lantern-designing" }, b: landing("frame"), gap: 0.25 },
    { id: "L17", kind: "apart", a: { ...landing("merge"), piece: "clamp" }, b: { body: "lantern-lines" } },
  );
  // Each leg alone, since a check of both is met by the lower one.
  for (const [i, side] of ["left", "right"].entries()) {
    const pick = ({ joints }) => [joints.get("board").children.filter(n => n.geometry?.type === "ExtrudeGeometry")[i]];
    cases.push({ id: "L9 " + side, kind: "bears", a: { ...landing("own"), piece: side + " leg", pick }, b: { ...landing("own"), piece: "floor" } });
  }
  // The chart table stands on the foot of each of its four bars.
  for (let i = 0; i < 4; i++) {
    const pick = ({ joints }) => [joints.get("table").children.filter(n => n.geometry?.type === "ExtrudeGeometry")[i]];
    cases.push({ id: "L18 foot-" + (i + 1), kind: "bears", a: { ...landing("frame"), piece: "table foot", pick }, b: { ...landing("frame"), piece: "floor" } });
  }
  masthead(cases, instance);
  for (const body of slugs.filter(slug => slug.startsWith("lantern-") && slug !== "lantern-lines")) {
    const under = "under-" + body;
    // No line touches a lantern but at its ring and under its base.
    cases.push({
      id: "L15 " + body, kind: "apart",
      a: { body, piece: "housing", pick: ({ frame }) => frame.children.filter(n => n.geometry?.type !== "TorusGeometry") },
      b: lines(n => n.name !== under),
    });
    cases.push({
      id: "L16 " + body, kind: "meets",
      a: lines(n => n.name === under),
      b: { body, piece: "base", pick: ({ frame }) => frame.children.filter(n => n.name === "base") },
      joint() {
        const rope = instance("lantern-lines").frame.children.find(n => n.name === under);
        // Beside the middle of the rope, where its underside comes out of the base.
        const at = new Vector3(0.01, 0.005, 0.025 - rope.geometry.parameters.depth / 2);
        return { at: rope.localToWorld(at), direction: new Vector3(0, 0, -1).transformDirection(rope.matrixWorld) };
      },
    });
  }
  return cases;
}

/** The lantern lines on their way down past the mast, and what is at its head. */
function masthead(cases, instance) {
  const line = instance("lantern-lines").frame;
  // Each line whole, but not the saddles that hold it to the yards.
  for (let n = 1; n <= 13; n++) {
    const own = lines(length => length.userData.line === "roof-" + n);
    cases.push({ id: "L19 roof-" + n, kind: "apart", a: own, b: { body: "mast" }, gap: 0.03 });
  }
  for (const [i, saddle] of line.children.filter(n => n.name === "saddle").entries()) {
    const upper = saddle.position.y > line.worldToLocal(location(instance("mast"), "in")).y + 1;
    cases.push({
      id: "L20 saddle-" + (i + 1), kind: "meets", a: lines(n => n === saddle), b: { body: "mast", piece: upper ? "upper-yard" : "long-yard" },
      joint() {
        const side = Math.sign(saddle.position.x), at = line.localToWorld(new Vector3(side * 0.06, saddle.position.y, saddle.position.z));
        return { at, direction: new Vector3(-side, 0, 0).transformDirection(line.matrixWorld) };
      },
    });
  }
  // Each line's top length comes out of the gallery. The place is on the side of
  // the rope that faces down, where it passes the gallery's underside.
  for (let n = 1; n <= 13; n++) {
    const top = length => length.userData.top && length.userData.line === "roof-" + n;
    cases.push({
      id: "L35 roof-" + n, kind: "meets", a: lines(top), b: { body: "skills-repository", piece: "gallery" },
      joint() {
        const rope = line.children.find(top), { height, depth } = rope.geometry.parameters, under = instance("skills-repository").frame.localToWorld(new Vector3(0, galleryFoot, 0)).y;
        const [a, b] = [-depth / 2, depth / 2].map(z => rope.localToWorld(new Vector3(0, -height / 2, z)));
        return { at: a.lerp(b, (under - a.y) / (b.y - a.y)), direction: new Vector3(0, 1, 0) };
      },
    });
  }
  // They end in it. Nothing but the light is in the light, from a centimetre under
  // the gallery's floor to over its rail, which takes in the foot of the panes.
  cases.push({
    id: "L38", kind: "clear", body: "skills-repository", allow: [{ body: "skills-repository" }],
    space: () => ({ kind: "cylinder", radius: 0.47, bottom: new Vector3(0, galleryFloor - 0.01, 0), height: 0.2 }),
  });
  // The lines on the crane's side, where they go from one yard to the other.
  const belayed = own => lines(length => length.userData.belayed && (length.userData.line === own.line) === own.is);
  for (const n of [4, 5, 8, 9, 10, 13]) {
    const line = "roof-" + n;
    cases.push({ id: "L27 " + line, kind: "apart", a: belayed({ line, is: true }), b: belayed({ line, is: false }), gap: 0.05 });
  }
  const all = { body: "lantern-lines" };
  cases.push(
    { id: "L21", kind: "apart", a: all, b: { body: "deck-horn" }, gap: 0.03 },
    { id: "L22 workspace", kind: "apart", a: all, b: { body: "workspace-overlay" }, gap: 0.03 },
    { id: "L22 project", kind: "apart", a: all, b: { body: "project-overlays" }, gap: 0.03 },
  );
  const light = piece => ({ body: "skills-repository", piece }), pennants = piece => ({ body: "instruction-pennants", piece });
  // An arm of the pennants' pole goes into the side of a round body, whose radius
  // where it does is `radius`.
  const held = (id, piece, b, radius) => cases.push({
    id, kind: "meets", a: pennants(piece), b,
    joint() {
      const { frame } = instance("mast"), at = frame.worldToLocal(instance("instruction-pennants").joints.get(piece).getWorldPosition(new Vector3()));
      const inward = new Vector3(-at.x, 0, -at.z).normalize(), side = at.clone().setX(0).setZ(0).addScaledVector(inward, 0.005 - radius(at.y));
      return { at: frame.localToWorld(side), direction: inward.transformDirection(frame.matrixWorld) };
    },
  });
  held("L23 light", "arm", light("foot"), () => 0.39);
  held("L23 mast", "lower-arm", pole, y => mastRadius("landing-merge", y - instance("landing-merge").frame.position.y));
  cases.push({
    // Just inside the mast's edge, where its wall starts right under the light.
    id: "L34 light", kind: "meets", a: light("foot"), b: pole,
    joint() {
      const { frame } = instance("mast");
      return { at: frame.localToWorld(new Vector3(0, mastTop, mastHead + 0.0001)), direction: new Vector3(0, -1, 0).transformDirection(frame.matrixWorld) };
    },
  });
  const deck = { body: "bench-deck", piece: "deck" };
  cases.push(
    { id: "L28 pole", kind: "apart", a: all, b: { body: "instruction-pennants" }, gap: 0.05 },
    { id: "L28 pennant-core", kind: "apart", a: all, b: { body: "pennant-core" }, gap: 0.05 },
    { id: "L28 landing-merge", kind: "apart", a: all, b: { body: "landing-merge" }, gap: 0.03 },
    { id: "L29", kind: "apart", a: { body: "plumb-line" }, b: { body: "bench-deck" }, gap: 0.05 },
    { id: "L30", kind: "apart", a: { body: "kaizen-locker" }, b: { body: "landing-frame" }, gap: 0.15 },
    { id: "L32", kind: "apart", a: { body: "pennant-core" }, b: { body: "skills-repository" }, gap: 0.04 },
    { id: "L33", kind: "apart", a: { body: "workspace-overlay" }, b: { body: "menagerie-crane" }, gap: 0.1 },
    { id: "L34 locker", kind: "bears", a: { body: "kaizen-locker", piece: "plinth" }, b: deck },
    { id: "L34 mast", kind: "bears", a: { body: "mast", piece: "step" }, b: deck },
  );
  for (const piece of ["pole", "cap"]) cases.push({ id: "L24 " + piece, kind: "apart", a: light("gallery"), b: pennants(piece), gap: 0.03 });
  const flown = ["core", "harness", "workspace", "repository"].map(name => ({ body: "pennant-" + name }));
  for (const { body } of flown) cases.push({ id: "L31 " + body, kind: "apart", a: { body }, b: { body: "mast" }, gap: 0.1 });
  // Each ring is round the pole and all but touches it. The place is near the
  // ring's foot, where it comes closest.
  for (const { body } of flown) for (const ring of ["upper-ring", "lower-ring"]) cases.push({
    id: `L37 ${body} ${ring}`, kind: "meets", a: { body, piece: ring }, b: pennants("pole"),
    joint() {
      const node = instance(body).joints.get(ring);
      return { at: node.localToWorld(new Vector3(-0.05, -0.0295, 0)), direction: new Vector3(1, 0, 0).transformDirection(node.matrixWorld) };
    },
  });
  cases.push({
    // The clamp is round the rail, and stands on the cap of the post under it.
    id: "L36", kind: "meets", a: { body: "landing-review", piece: "post-7" }, b: { body: "plumb-line", piece: "clamp" },
    joint() {
      const post = instance("landing-review").joints.get("post-7");
      return { at: post.localToWorld(new Vector3(0, 0.94, 0)), direction: new Vector3(0, 1, 0).transformDirection(post.matrixWorld) };
    },
  });
  for (const [i, body] of flown.slice(1).entries()) cases.push({ id: "L25 " + body.body, kind: "apart", a: flown[i], b: body, gap: 0.1 });
  cases.push({ id: "L26", kind: "apart", a: { body: "kaizen-locker" }, b: { body: "mast", piece: "step" }, gap: 0.05 });
}
