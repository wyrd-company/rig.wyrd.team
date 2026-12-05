# Drawing the Rig from the parts list

Each level owns its folder under `levels/` — `legs-and-keel/`, `horizon/`, `cabins/`, `workbench/` and `rigging/`. Put cables in `wires/` and cameras in `views/`. Both the browser and the content check discover every `*.scene.js` file under these folders. Its default export is an installer. [Installer and stage types](./contracts.ts) · [Fitting names and kind defaults](./defaults.js)

## Draw a frame

Read the drawing fields from the parts list at build time with `readSceneParts()` from `parts.node.js`. Pass that plain record to the browser. Load the proof’s Syne and Martian Mono fonts before constructing a scene so that the housing plates use their engraved lettering.

```js
import { createScene } from "./index.js";

const stage = createScene(canvas, parts);
stage.resize({ width: 1920, height: 1200, clear: { top: 0, right: 0, bottom: 0, left: 0 } });
stage.drawPose({
  set: "desk", camera: "leg02", yaw: 0, focus: { parts: ["leg-02-worker"] },
  ground: "dusk", cabin: 0, apart: 0, stride: 0, pulse: null,
});
const pod = stage.where("trowel-pod");
const record = stage.fixAll();
stage.dispose();
```

A body builds geometry in its own frame. An anchor or fitting is a local point. Declare a joint with the same name to make the point follow that joint through a pose. The joint named `anchor` carries the body’s anchor. A body can supply a simpler `shadow(ctx)` in its own frame. Without one, the shadow pass projects its paint geometry. For moving assemblies, register an `onPose` callback that sets the joints directly from the pose.

## Register a level

```js
// levels/workbench/tools.scene.js
export default function install({ include }) {
  include(part => part.level === "03" && part.kind === "tool");
}
```

Each level owns the kind-wide definitions for its single-level kinds. Legs and keel owns leg and pod, horizon owns light, cabins owns group, module, crate and key, workbench owns rack, tool, hoist and extension, and rigging owns landing, lantern and pennant. Structure and landmark span levels. Give either a body with `defineBody(slug, body)` and a placement with `placePart(slug, rule)`. Installers cannot replace their built-in defaults by kind.

An included slug gets its kind’s default body and placement. Add `defineBody(slug, body)` to use a part’s own geometry. The body declares all the [fittings for its kind](./defaults.js). The placement rule receives the carrier instance and all included siblings of the same kind on that carrier, in parts-list order. The instance frame starts attached to its carrier. A rule may move it onto a joint. Use `placePart(slug, rule)` for an individual placement or `definePlacement(kind, rule)` for a kind. During partial assembly a `placeUntilCarried(slug, rule)` provides a surveyed position when a carrier has yet to be built. A part marked `on_unknown` needs a named placement.

Each `also_on` adds an instance with the same picking index. The primary carrier answers first. A visible secondary takes precedence over a hidden primary. `where` and `fixAll` report CSS pixels through the same clear-area decoder as the frames stage.

Use `defineRoute(name, { cables, steps, cabin })` to register a wire. Each step gives its zero-based cable and waypoint indices. The named step in `where("events/2")` and the cabin step number start at one. Fittings move with their bodies. `through` accepts a vector or a coordinate triple. `definePoint` supplies world coordinates for ground or open ends. Each cable has its own path, so a pulse can run along disconnected lengths without drawing a connection.

Use `defineView(name, { desk, phone })` to add a camera. Both sets declare an eye, target, field of view, minimum subject width and fractional focal point. A pose can name one view or interpolate between two by `{ from, to, t }`.

## Verify a slice

Run `pnpm test:scene` and `node scripts/check-rig.mjs`. Add `--strict` to the latter to require the whole parts list. With the checkout’s Astro development server running, `node tests/scene/render.mjs <origin> <output-directory>` draws the desk and phone views, reads back their indices, and captures the new pod from the fixture. Set `CHROME` to select a Chromium executable.
