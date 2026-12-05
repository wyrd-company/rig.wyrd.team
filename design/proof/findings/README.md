# The Rig’s fourteen findings

All fourteen are closed in the working proof. The opened cabin uses a section camera with a far plane 18.4 metres from the eye. The scaffold stays at the left margin and the four crates stand against open ground. The six machines retain their previous positions and construction. [Live proof](http://127.0.0.1:4321/proof/) · [Opened cabin](http://127.0.0.1:4321/proof/?view=cabin)

| Finding | Result | What the picture shows |
|---|---|---|
| 1. Crease length | Closed | The rack skins and keel lettering at arrival, and the retained rims on the opened machinery. Both pairs use the pre-existing cameras. [Four frames](crease-comparison.webp) · [Keel crop](arrival-detail.webp) · [Short-segment ring check](crease-check.json) |
| 2. Default ink | Closed | The query-free ink selection is contour. The meter switched to original and back. [Selector](default-meter.webp) |
| 3. Leader coordinates | Closed | Entering Legs produces finite SVG paths. Both projected ends must exist before the path or its dot becomes visible. [Legs](final-legs.webp) · [Entry paths](leader-entry.json) |
| 4. Curves | Closed | The OpenBao vault, NATS drum and knee flanges retain round silhouettes at the two leg cameras. [Views and detail crops](curves.webp) |
| 5. Xolotl | Closed | An overlapping domed crown, dished and stiffened ears, cheek fasteners, lit eye, jaw and neck collars. The plate supplies the name. [Xolotl beside Signal Moth](specimen.webp) · [Five adjacent camera poses](crown-motion.webp) |
| 6. Plain | Closed | The heels and three toe blocks print along the planted stride grid. Small groups of stones break up the ground between the tracks. [Arrival and Legs beside their storyboards](plain.webp) |
| 7. Horizon | Closed | Each light and its receiving fitting. The R2 line reaches the brass contact on awscli. The registry line follows the roof lead to the lug. The recorder checked that each pair belongs to one rendered polyline. [Five pairs](horizon-fittings.webp) · [Endpoint coordinates](horizon-routes.json) |
| 8. Furniture | Closed | At 1440 × 900 the Legs altimeter ends at x = 287.9 and the nearest tag begins at 302. At arrival the altimeter ends at y = 319 and the caption begins at 334.1. All tag, caption and altimeter rectangles in both held views are disjoint. [Measured bounds](bounds.webp) · [Legs](final-legs.json) · [Arrival](final-ground.json) |
| 9. Text halo | Closed | Soft paper around the title and altimeter replaces the hard glyph stroke. [Matched lettering crops](text-halo.webp) |
| 10. Rack tools | Closed | Seven names on the upper rail and six on the lower. The Parts control changes the group. All thirteen have searchable manifest entries. Selecting a tool in the index opens its group and focuses its HTML callout. [Both groups](tool-callouts.webp) · [Manifest round trip](rack-tools.json) |
| 11. Names | Closed | All 52 distinct names in the proof’s callouts, event stops and manifest match a plate name, including capitalisation. [Legs, worker, bench and rack](plate-names.webp) · [Matched plate IDs](plate-names.json) |
| 12. Cabin framing | Closed | The session desk’s leader passes through the opening above the cabinet. The leg and cast shadow clear the lower machines and slung crates. [Framing and details](cabin-framing.webp) · [Equal-size full frames beside Signal Moth](opened-comparison.webp) |
| 13. Define and Provision | Closed | The stencil approaches the sill on its own slide. The key rises and both root plugs move into their sockets on Provision. The ordinary Cabins → New cabin interaction showed all five stage names in order. [Two stages and details](startup.webp) · [Observed stages](startup-order.json) |
| 14. Loose end | Closed | The amber cable hangs outside the tank silhouette. Its sleeved plug ends in two exposed contacts below the Caddy door. [Opened view and plug detail](loose-end.webp) |

## Cost of the crease change

The capture used the local Astro server, headless Chromium 158 on Linux and ANGLE Vulkan SwiftShader Device (Subzero). The viewport was 1440 × 900 CSS pixels at DPR 2. Each measurement is a held reduced-motion frame with the meter active. The after readings include the connected-fold filter, pressed cabin skins and clearance for the painted keel name, before the camera and other model changes. [Spike](../../../docs/spikes/rig-in-the-browser.yml)

| Pose | Contour | Admitted segments | Frame draws | Frame triangles | Mean interval | p95 | Intervals |
|---|---|---:|---:|---:|---:|---:|---:|
| Arrival | [Before](before-ground.json) | 27,808 | 128 | 355,338 | 1,030.0 ms | 1,083.3 ms | 5 |
| Arrival | [After](after-ground.json) | 22,234 | 128 | 242,546 | 425.0 ms | 583.3 ms | 12 |
| Opened cabin | [Before](before-cabin.json) | 22,258 | 81 | 347,888 | 1,445.8 ms | 1,483.3 ms | 4 |
| Opened cabin | [After](after-cabin.json) | 21,406 | 81 | 237,088 | 902.8 ms | 966.7 ms | 6 |

Segment counts include silhouette and crease segments admitted in camera-visible batches before depth testing. The baseline recorder evaluates the original shader’s face tests against the held geometry. The new renderer submits only the admitted instances. Draws and triangles include fills, shadows, wires and the rest of the frame. The meter reports animation-frame intervals over the preceding five seconds. [Recorder](capture.mjs)

## Finish and verification

At their site views, the cabin’s flywheel and pressure vessels and Xolotl’s shell and collars hold round profiles. The roof, engine and cheek carry seams, fittings or engraving. The rims, vice jaws and armour courses carry ink. Each cabin machine has its own silhouette, as do the hound’s muzzle, ears, cheek and collar. Their names are available in HTML. I inspected the moving edges at five nearby camera positions for each subject. [Flywheel samples](flywheel-motion.webp) · [Crown samples](crown-motion.webp)

The interaction suite covers native wheel, keyboard and pointer input, emulated touch, history and focus restoration, manifest filtering, the five event stops, resolution switching, reduced motion, disabled JavaScript and forced WebGL failure. [Contour results](contour/interaction-results.json) · [Original results](original/interaction-results.json)

I did not measure hardware GPU frame time, test physical touch devices or run Safari or Firefox. The nearby orbit samples cover the chosen details. I did not inspect every edge through the entire climb or run a new production transfer benchmark.

To reproduce final evidence from the worktree with Chromium’s executable in `CHROME`, run the following commands. The first command refreshes the four fallback posters using the live canvases. The before and after captures were taken on the baseline and then immediately after the crease work.

```sh
node design/proof/findings/crease-check.mjs
node design/proof/findings/capture.mjs final cabin bench rack xolotl ground legs leg02 manifest
node design/proof/findings/compare.mjs
SOFTWARE=1 INK=contour node design/proof/interactions.mjs http://127.0.0.1:4321 design/proof/findings/contour
SOFTWARE=1 INK=original node design/proof/interactions.mjs http://127.0.0.1:4321 design/proof/findings/original
```

