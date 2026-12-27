// Where a name stands on the live picture. src/scene/stage.js answers for a
// part, and reads the part index for it, which makes the page wait for the
// graphics card. Here is what it does not answer:
// - the name painted under a tool, and under a landmark's plate on its rack;
// - one copy of a part that stands in several places;
// - a name in a turn, where its place is worked out for every picture and what
//   covers it is the last answer there is, as the-scene.yml, `where-a-part-is`,
//   says.
import { PerspectiveCamera, Vector3 } from "three";
import { fixFrom } from "../../rig/frame-fit.ts";
import { placeCamera } from "../camera.js";
import { location, shown } from "../fittings.js";

/** The plate that `plateBody`, in levels/workbench/tools.scene.js, paints a name
 * on: its middle and its size. gh's hangs under its extensions. */
export const paintedName = slug => ({ middle: new Vector3(0, slug === "gh" ? -0.66 : -0.44, 0.22), width: 0.81, height: 0.18 });

/** The definitions to build the scene from, and in `copies` what they build:
 * each part's copies, in the order of what they stand on. */
export function watched(defs) {
  const copies = new Map();
  const watch = bodies => new Map([...bodies].map(([key, body]) => [key, {
    ...body,
    build(ctx) {
      const { part, frame } = ctx, joints = new Map(), mine = copies.get(part.slug) ?? [];
      copies.set(part.slug, mine);
      mine.push({ part, body, frame, joints, on: mine.length ? part.also_on[mine.length - 1] : part.on ?? null });
      return body.build({ ...ctx, joint(name, node, offset) {
        ctx.joint(name, node, offset);
        joints.set(name, offset ? node.children.at(-1) : node);
      } });
    },
  }]));
  return { copies, scene: { ...defs, bodies: watch(defs.bodies), defaults: watch(defs.defaults) } };
}

/** How long an answer to what covers a name stands while the view turns: the
 * index is drawn ten times a second at most. */
const FRESH = 100;

/** `drawing` is the scene's stage and `copies` what it built. `carrier()` is the
 * part the view is of, and `step(name)` the spot of a step of the wire it traces, or
 * null. `turned()` says whether the view is away from its own
 * angle, or on its way. */
export function namePlaces({ drawing, copies, views, parts, carrier, step = () => null, turned }) {
  const camera = new PerspectiveCamera(32, 1, 0.5, 2400), authored = camera.clone(), at = new Vector3();
  let pose, box, area, framed, asked = 0, changes = 0;
  /** What is known of each name asked for since the view was last at its own
   * angle: where it hangs, whether it is seen, and how many readings in a row
   * have said it is not. */
  const known = new Map();

  function place(spot) {
    // A step that is outside the picture is marked where its cable leaves it.
    const way = [];
    for (const point of spot.way ?? []) {
      at.copy(point).project(camera);
      if (at.z < -1 || at.z > 1) break;
      way.push([(1 + at.x) / 2, (1 - at.y) / 2]);
    }
    at.copy(spot.world ?? (spot.point ? spot.node.localToWorld(spot.point.clone()) : location(spot.copy, spot.fitting)));
    const away = at.distanceTo(camera.position);
    at.project(camera);
    return at.z < -1 || at.z > 1 ? null : { ...fixFrom([(1 + at.x) / 2, (1 - at.y) / 2, 0, way], area), away };
  }
  /** Whether the part, or one that stands on it, is what is drawn there. */
  function covers(part, { x, y }) {
    for (let on = drawing.partAt(x, y); on; on = parts[on]?.on) if (on === part) return true;
    return false;
  }
  /** Asks the index. */
  function read(part, spot) {
    // A step has a pin of its own in the scene's index, and is no part.
    const pin = spot?.world ? spot : step(part);
    if (spot && !pin) {
      const fix = place(spot), seen = !!fix && fix.seen !== "off" && covers(part, fix);
      return { fix: fix && seen ? { ...fix, seen: "seen" } : fix, spot };
    }
    let fix = drawing.where(part);
    if (!fix) return { fix };
    // A picture that is slid is placed by another clear area than the page has.
    if (framed !== box) {
      const own = fixFrom([fix.x / area.w, fix.y / area.h, 0, fix.route], area);
      if (own.seen !== "off" && (fix.seen === "seen" || (fix.seen === "off" && covers(part, own)))) own.seen = "seen";
      fix = own;
    }
    if (pin) return { fix, spot: pin };
    // The one of its copies that this is the place of.
    const copy = (copies.get(part) ?? []).find(copy => {
      const own = shown(copy) && place({ copy });
      return own && Math.hypot(own.x - fix.x, own.y - fix.y) < 0.5;
    });
    return { fix, spot: copy && { copy } };
  }
  function ask(key, part, spot) {
    if (!pose) return null;
    let name = known.get(key);
    if (!name?.spot || !turned()) {
      const { fix, spot: found } = read(part, spot);
      // It was seen before the view was turned. The next reading settles it.
      name = { part, spot: found, seen: true, doubts: Number(fix?.seen === "covered"), settled: false };
      known.set(key, name);
      if (!found || !turned()) return fix;
      asked = performance.now();
    }
    const fix = place(name.spot);
    return fix && fix.seen !== "off" && name.seen ? { ...fix, seen: "seen" } : fix;
  }

  return {
    /** A picture has been drawn, as if in `nextFramed`, for a page that has
     * `nextBox`. True while a name asked for in a turn is still
     * to be read at the angle the view has come to. */
    drew(next, nextFramed, nextBox) {
      const still = pose && next.yaw === pose.yaw && nextBox === box && nextFramed.clear.left === framed.clear.left && nextFramed.clear.top === framed.clear.top;
      ({ pose, box, framed } = { pose: next, box: nextBox, framed: nextFramed });
      const { width, height, clear } = box;
      area = { x: 0, y: 0, w: width, h: height, left: clear.left, right: width - clear.right, top: clear.top, bottom: height - clear.bottom };
      placeCamera(camera, views, pose, framed);
      if (!turned()) {
        known.clear();
        return false;
      }
      const names = [...known.values()].filter(name => name.spot);
      if (!still) for (const name of names) name.settled = false;
      const now = performance.now();
      if (now - asked >= FRESH && names.some(name => !name.settled)) {
        asked = now;
        for (const name of names) {
          const { fix } = read(name.part, name.spot), seen = fix?.seen !== "covered";
          name.doubts = seen ? 0 : name.doubts + 1;
          // One reading can fall on an edge. Two in a row say it is covered.
          const is = seen || (name.seen && name.doubts < 2);
          name.settled = still && is === seen;
          if (is !== name.seen) changes++;
          name.seen = is;
        }
      }
      return names.some(name => !name.settled);
    },
    /** Where in a view's own picture a part comes to stand, in the pixels of the
     * box, or null. */
    standing(part, view, value) {
      const all = copies.get(part), copy = all?.find(copy => copy.on === carrier()) ?? all?.[0];
      if (!copy) return null;
      placeCamera(authored, views, { set: "desk", camera: view, yaw: 0 }, value);
      at.copy(location(copy)).project(authored);
      return at.z < -1 || at.z > 1 ? null : { x: (1 + at.x) / 2 * value.width, y: (1 - at.y) / 2 * value.height };
    },
    /** Goes up as a name is covered, or seen again, in a turn. */
    get changes() { return changes; },
    where(part) {
      const copy = copies.get(part)?.length > 1 && copies.get(part).find(copy => copy.on === carrier() && shown(copy));
      return ask(part, part, copy ? { copy } : undefined);
    },
    /** The place of a fitting on a part that stands once: a socket is no part. */
    fitting(part, name) {
      const [copy] = copies.get(part) ?? [];
      return copy ? ask(part + "." + name, part, { copy, fitting: name }) : null;
    },
    /** The place of the name painted under a tool or a landmark's plate, on the
     * rack the view is of. */
    painted(part) {
      const copy = copies.get(part)?.find(copy => copy.on === carrier());
      if (!copy || parts[copy.on]?.kind !== "rack") return null;
      const node = copy.joints.get("peg") ?? copy.frame, { middle, width, height } = paintedName(part);
      const fix = ask("painted:" + part, part, { node, point: middle });
      if (!fix) return null;
      const corners = [-1, 1].flatMap(x => [-1, 1].map(y =>
        place({ node, point: middle.clone().add(new Vector3(x * width / 2, y * height / 2, 0)) })));
      const span = axis => Math.max(...corners.map(c => c[axis])) - Math.min(...corners.map(c => c[axis]));
      return { ...fix, width: span("x"), height: span("y") };
    },
    /** The part under a press, or the one part near a press that just missed. */
    pressed(x, y) {
      const at = drawing.partAt(x, y);
      if (at) return at;
      // One reading of the whole index, and what is asked after it is answered from that.
      drawing.fixAll();
      const near = new Set();
      for (let dx = -6; dx <= 6; dx++) for (let dy = -6; dy <= 6; dy++)
        if (Math.hypot(dx, dy) <= 6) near.add(drawing.partAt(x + dx, y + dy));
      const found = [...near].filter(name => parts[name]);
      return found.length === 1 ? found[0] : null;
    },
  };
}
