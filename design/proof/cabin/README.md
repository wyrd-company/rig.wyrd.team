# The opened workspace cabin

The six machines can be distinguished from their outlines at the opened cabin's camera distance. My score is six of six finish checks with contour ink and four of six with original ink. Both versions still fall short of Signal Moth's restraint. [Live cabin, contour ink](http://127.0.0.1:4321/proof/?view=cabin&ink=contour) · [Live cabin, original ink](http://127.0.0.1:4321/proof/?view=cabin&ink=original)

| Finish check | Original | Contour | What I saw at the opened view and in the isolated machines |
|---|---|---|---|
| Curves | Pass | Pass | The gauge, tank shoulders, flywheel, dish and bent hook hold round profiles at the represented size. The flat cuts on the gear teeth and vice jaws hold their corners. [Machinery](contour/dpr-2/machines.webp) |
| Large faces | Pass | Pass | Windows and ribs divide the roof. The shutter has vents, the floor has seams and the engine has a finned head. The hexagonal caps, drawer pulls and lock plate remain legible. [Opened cabin](contour/dpr-2/opened.webp) |
| Hard edges carry ink | Fail | Pass | Original loses the engine fins' long lower edges and the flywheel's inner rim. Contour follows both and the jaws of the vice. In this enlargement original is on the left and contour on the right. [Matched detail](ink-detail.webp) |
| Shape distinguishes the pieces | Pass | Pass | The cabinet has a door and key rack, the desk a screen and seats, the clockwork a toothed rim and dish, the cradle two tank heads, the engine a flywheel and the bench an open hook. [Unlabelled silhouettes](contour/dpr-2/silhouettes.webp) |
| Lettering | Pass | Pass | All six names are HTML callouts. The screen carries a diagram and the brass stencil has three actual cut-outs. There is no painted type to decipher. [Opened cabin and reference](contour/dpr-1/comparison.webp) |
| Edges remain clean | Fail | Pass | At DPR 1 the original tooth flanks and funnel lip step as the camera turns. The contour runs smoothly around those rims. The strip shows five adjacent poses, original above and contour below. [Moving-edge comparison](motion-detail.webp) · [Original orbit](original/dpr-1/edge-motion.webp) · [Contour orbit](contour/dpr-1/edge-motion.webp) |

## Beside Signal Moth

| Aspect | Maker's score | Observation |
|---|---|---|
| Form | Pass | The desk, gear and drums each have a dominant shape. The shell clears the upper rank and all six machines remain visible. |
| Line | Original fails, contour passes | The two methods differ most at the internal openings in the wheels and along the sloping head of the engine. |
| Colour | Pass | Bone and teal connect the shell to its fittings. Oxide picks out the setup drawers, engine and vice. The six signal colours terminate at the named fittings. |
| Restraint | Fail | The desk leader crosses the cabinet. The scaffold, leg and cast shadow compete with the lower rank and its crates. Signal Moth leaves open space around its three objects and leaders. |

Each comparison puts two equal-size frames side by side. Controls and HTML labels are present in the live frame. At DPR 2 the reference is enlarged from its native 1440 × 900 source. [Original 1×](original/dpr-1/comparison.webp) · [Original 2×](original/dpr-2/comparison.webp) · [Contour 1×](contour/dpr-1/comparison.webp) · [Contour 2×](contour/dpr-2/comparison.webp)

## Machines, storage and startup

The two ranks keep the tall setup cabinet, screen and dish above the toolchain cradle, engine and local build bench. The four slung stores have a diagonal timber brace, a latched case, an open stillage and an archive bin. The backup tag hangs from the workspace crate. The three ownership fittings on the front sill use bone for the definition, oxide for the playbook and teal for chezmoi. [Full-size opened view](contour/dpr-2/opened.webp)

| Machine in its nearest site view | Fittings to look for |
|---|---|
| [Setup and access](contour/dpr-2/setup-and-access.webp) | Ansible drawers, chezmoi locker, SSH hatch, arched Caddy door, lock plate and three keys |
| [Agent sessions](contour/dpr-2/agent-sessions.webp) | The T3 Code screen and five separately cut seat hoods |
| [Workflows and events](contour/dpr-2/workflows-and-events.webp) | Dagu wheel, Vector manifold, collector funnel and Trowel dish |
| [Toolchains](contour/dpr-2/toolchains.webp) | Homebrew and Node pressure vessels and seven capped optional connections |
| [Docker](contour/dpr-2/docker.webp) | Enclosed engine, shaft through a wall section and spare mounting holes on the bedplate |
| [Local build](contour/dpr-2/local-build.webp) | Work surface, vice, suspension arm and open hook |

The stencil slides into the sill at Define. The Menagerie key rises into its binding at Provision. At Build the bonnet lifts, the shutter moves aft, the lower machines travel to their stops and the crates descend. The setup cabinet rises at Configure. The session desk and clockwork rise at Serve. The first two changes are small at cabin scale. All five stage names appeared in order when entering from the rack with normal motion. Reduced motion presented the open assembly at Serve. [Five-stage contact sheet](contour/dpr-2/opening.webp) · [Observed HTML stages and return to rack](startup.json)

The six endpoints are the door lamp, paired root sockets, dish collar, desk conduit, roof cleat and loose cable. Each panel in the fitting sheet is a crop of the same live Serve frame, centred on its projected fitting. The roof also has a brass registry lug registered as `hero:registry` for the separate horizon-line work. [Wire ends](contour/dpr-2/wire-ends.webp)

## Measured cost

The cabin contains **60,552 source triangles**, 317 meshes and 15 motion batches. Gzip-compressed production JavaScript transfer increased by **5,670 B**, from 178,418 B to 184,088 B. Of the increase, 5,661 B are in the machine chunk and 9 B in the tour chunk. Geometry and pigment add zero model or image requests. [Cold production loads](production-transfer.json)

| Ink | Cabin draws / submitted triangles | Whole frame draws / submitted triangles | DPR 1 mean / p95 | DPR 2 mean / p95 |
|---|---:|---:|---:|---:|
| Original | 30 / 121,104 | 56 / 190,740 | 125.4 / 133.4 ms | 401.3 / 483.3 ms |
| Contour | 45 / 219,072 | 81 / 347,888 | 650.0 / 683.4 ms | 958.3 / 1,000.0 ms |

The renderer was Chromium with ANGLE Vulkan SwiftShader Device (Subzero). At 1440 × 900 CSS pixels the open view's meter kept drawing for a five-second sampling window. It collected 40 and 13 intervals at densities 1 and 2 under original ink, and 8 and 6 under contour. The draw-count difference comes from hiding the cabin's batches in the same camera pose. That leaves the Rig's shared cable pass in the total for both frames. [Original 1×](original/dpr-1/readings.json) · [Original 2×](original/dpr-2/readings.json) · [Contour 1×](contour/dpr-1/readings.json) · [Contour 2×](contour/dpr-2/readings.json)

## Verification and reproduction

Both isolated Astro production builds completed. The existing interaction suite passed with each ink method, including the climb, Xolotl selection, focus and history restoration, events, manifest, emulated touch, reduced motion and the reading fallback. [Original results](original/interactions/interaction-results.json) · [Contour results](contour/interactions/interaction-results.json)

Run the recorder from the checkout with `CHROME` set to a Chromium executable. Each combination writes the live page, comparison, machine isolates, silhouette row, opening, fittings, motion sample and meter readings in its own directory.

```sh
for ink in original contour; do
  for density in 1 2; do
    node design/proof/cabin/capture.mjs "$ink" "$density"
  done
done
```

The opened-page captures and meter use the normal proof. On a second navigation the recorder exposes the live camera and draw batches inside that browser tab. It advances the production opening drive to five fixed times with the camera held, then hides surrounding geometry to draw each machine at its actual screen size. A white card sits behind the subject in the isolated views. Its transform, pigment, lighting and ink come from the opened scene. The silhouette row uses the same batch positions with black pigment. The evidence recorder measures eight small yaw changes separately from frame timing. [Recorder](capture.mjs) · [Specimen and motion captures](specimens.mjs)

For production transfer, build the baseline at `3434ca1de2a71ef6bf1d8d4234bdb8d4598259db` and the working source with the same Astro configuration and lockfile. Pass the two absolute `dist` paths to the production check. It compares cold navigations at gzip level 6 and runs the interaction suite against the second build. [Production check](production.mjs)

Hardware GPU timing, physical touch, Safari, Firefox and an independent reader's identification of the silhouettes remain unchecked. I propose keeping the current design and cabin concept.
