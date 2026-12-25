# Drawing the Rig from the parts list

Each level owns its folder under `levels/` — `legs-and-keel/`, `horizon/`, `cabins/`, `workbench/` and `rigging/`. Put cables in `wires/` and cameras in `views/`. Both the browser and the content check discover every `*.scene.js` file under these folders. Its default export is an installer. [Installer and stage types](./contracts.ts) · [Fitting names and kind defaults](./defaults.js)

This file is the reference for adding a body, a wire or a view. The design it follows, with the reason for each rule, is [the scene's technical design](../../docs/technical-designs/the-scene.yml), sections `parts-from-the-list`, `wires` and `the-pose`.

## Draw a frame

Read the drawing fields from the parts list at build time with `readSceneParts()` from `parts.node.js`. Pass that plain record to the browser. Load the proof’s Syne and Martian Mono fonts before constructing a scene so that the housing plates use their engraved lettering.

```js
import { createScene } from "./index.js";

const stage = createScene(canvas, parts);
stage.resize({ width: 1920, height: 1200, clear: { top: 0, right: 0, bottom: 0, left: 0 } });
stage.drawPose({
  set: "desk", camera: "leg02", yaw: 0, focus: { parts: ["leg-02-worker"] },
  ground: "dusk", container: { step: 12 }, apart: 0, stride: 0, pulse: null,
});
const pod = stage.where("trowel-pod");
const record = stage.fixAll();
stage.dispose();
```

A body's origin is the point its placement puts on its carrier, with +Y up and distances in metres. The leg starts at the hip and the trunk starts in the plane of its ring. A vector anchor or fitting is always body-local. A string instead reads the origin of the named joint. For a fitting on a moving arm, declare `fittings: { mount: "arm-tip" }` and call `joint("arm-tip", arm, localOffset)` during build. Omit the offset when the joint is already at the tip. A vector never acquires a second offset from a joint of the same name. A body can supply a simpler `shadow(ctx)` in its own frame. Without one, the shadow pass projects its paint geometry. For moving assemblies, register an `onPose` callback that sets the joints from the supplied pose alone. A cold render and a return to that pose must agree.

To connect independent parts, declare each segment's endpoints on the body, for example `spans: { feed: [{at: "horizon-registry", fitting: "line"}, {at: "new-cabin", fitting: "feed"}] }`. In `build`, add the segment mesh to the frame and call `joint("feed", mesh)`. The mesh extends from −0.5 to +0.5 on its local Z axis. The stage moves its ends after the rigid bodies take their pose. Its midpoint can serve as the body's anchor. The paint, contour and picking passes all see the owning part's geometry.

Build a bent line from several named segments. Each segment stays hidden until both endpoint parts and their fittings exist, including the targets of fitting aliases. Other segments draw as soon as their endpoints are ready. `check-rig` names each omitted segment and its missing dependencies. An omitted segment fails `--strict`.

## Show it live

[live-stage.js](./live/live-stage.js) puts the scene behind the site's `Stage` interface, with a module beside it for each thing that moves (flights, the turn, the container and the pulse) and [frame-loop.js](./live/frame-loop.js) to ask it for pictures; [contracts.ts](./live/contracts.ts) says what each part of it is for.

## Register a level

```js
// levels/workbench/tools.scene.js
export default function install({ include }) {
  include(part => part.level === "03" && part.kind === "tool");
}
```

Each level owns the kind-wide definitions for its single-level kinds. Legs and keel owns leg and pod, horizon owns light, cabins owns group, module and key, workbench owns rack, tool, hoist and extension, and rigging owns landing, lantern and pennant. Structure and landmark span levels. Give either a body with `defineBody(slug, body)` and a placement with `placePart(slug, rule)`. Installers cannot replace their built-in defaults by kind.

An included slug gets its kind’s default body and placement. Add `defineBody(slug, body)` to use a part’s own geometry. The body declares all the [fittings for its kind](./defaults.js). The placement rule receives the carrier instance and all included siblings of the same kind on that carrier, in parts-list order. The instance frame starts attached to its carrier. A rule may move it onto a joint. Use `placePart(slug, rule)` for an individual placement or `definePlacement(kind, rule)` for a kind. During partial assembly a `placeUntilCarried(slug, rule)` provides a surveyed position when a carrier has yet to be built. A part marked `on_unknown` needs a named placement.

Use `surveyed(x, y, z)` from `fittings.js` with `placePart` for an established standing position. It converts the standing-world origin and orientation into the carrier's local frame once, so the part follows that carrier thereafter. Use `placeUntilCarried` only for a temporary location that should give way to the final carrier rule. A cable waypoint can offset a fitting in its local axes with `{at, fitting, offset: [x, y, z]}`, so nearby bends move with the fitting.

| Fitting | Meaning |
| --- | --- |
| hip, thigh, knee, foot | Leg origin, start and end of the thigh rail, and foot attachment. The detailed rail's local +Z runs toward the knee. Pods sit on the thigh. |
| in, out | Entry and exit points on the housing for a route. |
| mount | General seat for a child on this carrier. |
| rail | Front tool rail on a rack. |
| line | Cable or suspension point on a light, lantern or pennant. |
| collector | The workspace's telemetry cable outlet. |

The built-in row rules for landmark, structure, group, module, key, hoist, rack and extension start at the carrier's `mount`. Pod uses `thigh` and tool uses `rail`. Leg and light are root placements. Landing, lantern and pennant use offsets in the carrier frame. A missing fitting on a present carrier raises an error naming the child, carrier and fitting. Give a landmark such as the Menagerie crane on a leg a per-slug rule at the intended fitting.

Each `also_on` adds a mounted copy with its own slot. To paint one piece of equipment, name its part and joint in [shot-pose.js](./shot-pose.js), as Prove does with `{ part: "boat", joint: "hardware" }`. This gives the joint a separate slot on every copy. Naming the part paints all its slots and what stands on it. Naming the joint paints only that piece. Naming a rack paints the plate of each landmark it carries and not the landmark's hardware, which stands on the deck. Keep the subject first because it decides the carrier.

The nine pixels at an anchor vote by mounted copy, counting its slots together. A press reads the winning copy’s surface, including any plate it opens. The primary carrier answers first. A visible secondary takes precedence over a hidden primary. `where` and `fixAll` report CSS pixels through the same clear-area decoder as the frames stage.

Use `defineRoute(name, { cables, steps, cabin })` to register a wire. Number steps, cables and waypoints from one. For example, `steps: [[1, 2]]` puts the first step at the second waypoint of the first cable. `stepWaypoint(route, n)` reads that waypoint. A route waits until all of its parts, fittings and named ends are available. The stage draws the remaining routes and `check-rig` lists what the omitted wire needs. In strict mode an omitted wire fails the check. Fittings move with their bodies. `through` accepts a vector or a coordinate triple. `definePoint` supplies world coordinates for ground or open ends. Each cable has its own path, so a pulse can run along disconnected lengths without drawing a connection.

The shared contract in [routes.js](./routes.js) names each wire's step at the workspace, its fitting on `new-cabin`, and the physical waypoint. The cabins installer spreads `...cabinFittings` into the container body's fittings. These are references to the actual fittings on its parts, so a named port follows the same geometry. The wires installer uses `cabinPorts[wire].waypoint` and `cabinPorts[wire].step`. Step markers pick the physical part. The telemetry cable leaves the strip's Telemetry socket and terminates at the open end below it. A step that no cable reaches is written as its fitting with `reached: "inside"`, as the skills wire's last step is. A cable that starts inside marks its first waypoint with `lights: true`, and that end lights as the pulse gets there.

| Wire | Cabin step | Cabin fitting | Physical body and fitting |
| --- | ---: | --- | --- |
| ingress | 5 | caddy | caddy-socket.in |
| credentials | 4 | roots | wyrwood-roots.in |
| events | 4 | trowel | trowel-unit.in |
| model-exchanges | 1 | xolotl | t3-code.out |
| telemetry | 3 | loose-end | telemetry-loose-end.out (open end) |
| skills | 5 | skills | skills-unit.in |

Use `defineView(name, { desk, phone })` to add a camera. Both sets declare an eye, target, field of view, minimum subject width and fractional focal point. A pose can name one view or interpolate between two by `{ from, to, t }`.

## The workspace container

A pose's `container` says how far the workspace on the crane's hook has been put together. `{ step: 12 }` is rest. [sequence.js](./levels/cabins/sequence.js) is the one place that turns it into what is drawn, how far a thing has rolled and what is lit, and [measures.js](./levels/cabins/measures.js) has the sizes. A body reads `workspace(pose.container)` in its `onPose` callback. A joint that moves of its own accord is listed in [motion.js](./levels/cabins/motion.js) with a bound on its speed, which the clearance sweep uses.

A joint that is hidden hides whatever stands on it, and a cable is drawn only while every fitting it is held by is. A piece can open another part's plate: set `node.userData.opens` to that part's slug before registering the node as a joint. It keeps its own body's focus. `node.userData.paintedWith` names a second part: the piece is painted only where its own body and that part are both in focus. A lead that a traced wire runs in carries the wire's name in `mesh.userData.lead`, and the clearance check excuses that wire's cable from it, and no other.

How the steps play is in [player.js](./levels/cabins/player.js), which holds no clock and draws nothing: `advance(seconds)` moves it on and `picture` gives the container and the camera. The inspection page at `/proof/assembled/` shows it, with the list of steps, the control and each step's address in [checkpoint-steps.js](./checkpoint-steps.js).

The letters and marks are flat polygons in `outlines.js`. To paint a new word, add it to the list in [outlines.py](./levels/cabins/outlines.py) and run the command at its head.

## Verify a slice

Run `pnpm test:scene` and `node scripts/check-rig.mjs`. Add `--strict` to the latter to require the whole parts list. With the checkout’s Astro development server running, `node tests/scene/render.mjs <origin> <output-directory>` draws the desk and phone views, reads back their indices, and captures the new pod from the fixture. Set `CHROME` to select a Chromium executable.

Add a `*.browser.mjs` file anywhere inside your level folder. The runner discovers it and opens a fresh scene before calling its default export. `parts` is the parts list keyed by slug. `draw(pose, width, height)` returns the fixes, each corresponding `where()` and the slug picked at that pixel. `expectPick(result, slug)` requires a visible anchor and an exact slug match. Use multiple poses when a single view covers parts, and `capture(name, pose, width, height)` to save a picture and its fixes. For example, a level author can check the slugs expected in a close view:

```js
export default async function verify({ draw, expectPick }) {
  const result = await draw({ camera: "leg02", set: "desk", focus: { parts: ["leg-02-worker"] } }, 960, 600);
  expectPick(result, "trowel-pod");
}
```

## Declare where solids meet or stay apart

Put a `*.solids.js` file in the level’s folder. The [scene tests](../../tests/scene/README.md#solids-and-joints) discover its default export and call it after each pose. Return one [SolidCase](./contracts.ts) per applicable entry in the [inventory](../../tests/scene/solid-inventory.js). Step zero is the Rig at rest, with the container at its twelfth step. Steps one through eleven are the container's own. Use `instance(slug, on)` to read a posed body, giving the carrier slug for a repeated body.

```js
/** @type {import("../../contracts.ts").SolidInstaller} */
export default function bench({ step }) {
  if (step) return [];
  return [{
    id: "B4", kind: "bears",
    a: { body: "beholder", piece: "base" },
    b: { body: "beholder", piece: "platform" },
  }];
}
```

Give a whole body by slug. For a piece, register its mesh or group with `joint("base", mesh)` in the body’s builder. Use a joint without an offset so it contains the paint. Until the builder names a piece, supply `pick(instance)` alongside `piece` and return its meshes or groups as an array. Only paint owned by that instance counts. For example, the [landing declarations](./levels/rigging/landing.solids.js) allow the figure carried by that landing in its standing space.

- `apart` checks `a` against `b`. Give `gap` in metres when the inventory calls for more than 0.02 m.
- `meets` also needs `joint()` returning world vectors `{ at, direction }`. Place `at` at the intended seat, pointing from `a` into `b` through solid material. For a plate with a seat, include the plate mesh as `through` so the line must hit the plate itself. See the [plug and socket declarations](./levels/cabins/fittings.solids.js).
- `bears` puts the lowest horizontal face of `a` on the upward face of `b`. Select the foot and the supporting mesh when a body has several such faces.
- `clear` gives the frame’s `body`, an array of permitted things in `allow`, and `space()`. Return the bottom centre as a body-local `Vector3` and the height in metres. For `kind: "box"`, add width along X, depth along Z and yaw in radians about Y. For `kind: "cylinder"`, add radius.

Name each rail post with a `post-` joint and each trunk saddle with a `saddle-` joint. The five leg seats use `saddle-1` through `saddle-5`. Give extra saddles at bends distinct names and declare each against the hull and every leg. A future piece must use its exact inventory joint. As soon as that joint exists it needs paint and the case runs. Remove a repaired case’s exact pose from the level’s `waiting` export.
