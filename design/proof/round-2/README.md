# The Rig’s ink comparison

The contour method crossed the finish brief’s stop threshold on SwiftShader. One 30-second fixed run per method at 1440 × 900 CSS pixels and DPR 1 gave these readings. The cabin, Xolotl and the rest of the Rig had the same geometry in both runs.

| Fixed run | Original ink | Contour ink |
|---|---:|---:|
| Mean frame interval | 108.9 ms | 220.9 ms |
| 95th percentile | 300.0 ms | 733.3 ms |
| Recorded intervals | 270 | 133 |
| Draw calls on the results frame | 59 | 100 |
| Submitted triangles on the results frame | 42,564 | 111,716 |

Twice the original mean is 217.8 ms. The contour run exceeded that by 3.1 ms. Both used headless Chromium 158, ANGLE Vulkan SwiftShader, the same development server and the proof’s arrival, climb, Xolotl and events sequence. These are frame intervals from animation callbacks. The JSON file names come from the existing capture script. Its development-server transfer values include unbundled modules. [Original run](ink-before/production.json) · [Contour run](ink-after/production.json)

The proof opens with the original renderer. **Meter → Ink method** reloads the same view with either method. The original samples changes in the depth and normal buffers. The trial welds vertices within each piece, finds silhouettes from the two adjacent faces, and draws those edges and sharp creases as antialiased strips. Their nominal width is 1.5 CSS px. The contour renderer uses the device’s pixel ratio and multisamples the colour and depth of the scene. [Original legs](http://127.0.0.1:4321/proof/?view=legs&ink=original) · [Contour legs](http://127.0.0.1:4321/proof/?view=legs&ink=contour)

## Ink in the pictures

Each side-by-side keeps a 1440 × 900 CSS-pixel cell for each picture. The legs storyboard is fitted inside that cell with its aspect ratio preserved. DPR 2 captures contain 2880 × 1800 device pixels per cell. The higher-density reference is an enlargement of the supplied still. The crop sheets magnify source pixels four times with nearest-neighbour sampling.

| View | DPR 1 | DPR 2 |
|---|---|---|
| Original and contour ink | [Legs](comparisons/dpr-1/ink-methods.webp) | [Legs](comparisons/dpr-2/ink-methods.webp) |
| Contour ink and the legs storyboard | [Full frame](comparisons/dpr-1/legs.webp) | [Full frame](comparisons/dpr-2/legs.webp) |
| Vault and leg, original, contour, storyboard | [4× crops](comparisons/dpr-1/line-4x.webp) | [4× crops](comparisons/dpr-2/line-4x.webp) |
| Opened cabin and Signal Moth workspace | [Matched pair](comparisons/dpr-1/cabin.webp) | [Matched pair](comparisons/dpr-2/cabin.webp) |
| Xolotl and Signal Moth specimen | [Matched pair](comparisons/dpr-1/xolotl.webp) | [Matched pair](comparisons/dpr-2/xolotl.webp) |

The contour held across the sampled vault and leg edges. Subtracting black-ink and white-ink renders isolated the coverage left after depth testing and antialiasing. The script integrates that coverage across each scanline, corrects for the local slope, and divides by device pixel ratio. The windows, scan counts, minima and maxima are in the readings. [Measurement](line-width.json) · [Script](measure-line.mjs)

| Mean effective ink width | DPR 1 | DPR 2 |
|---|---:|---:|
| Vault | 1.45 CSS px | 1.47 CSS px |
| Leg | 1.43 CSS px | 1.48 CSS px |

## Finish findings

| Finding | Result at the stop |
|---|---|
| Ink | Open. The vault and leg carry the line in both samples. Coverage varied by scanline and the software frame-time limit failed. [Crops](comparisons/dpr-2/line-4x.webp) |
| Opened cabin | Open. The trays still hold rows of small boxes. Six distinct machines and six named wire fittings remain to be built. [Workspace comparison](comparisons/dpr-2/cabin.webp) |
| Curves | Open. The ink follows straight chords around the vault. The drums also retain their existing polygon counts. [Vault crop](comparisons/dpr-1/line-4x.webp) |
| Xolotl | Open. The jaw, cheeks and neck read as separate pieces. The crown and ears still have broad planar faces. [Specimen comparison](comparisons/dpr-2/xolotl.webp) |
| Callout collisions | Open. At DPR 1, the leg callout column begins at x = 274 and the altimeter extends to x = 292. At arrival the altimeter ends at y = 346 and the caption begins at y = 334. [Leg bounds](contour/dpr-1/leg02.json) · [Arrival bounds](contour/dpr-1/ground.json) |
| Text halo | Open. A hard pale rim is visible on the title and navigation. [Opened cabin](contour/dpr-1/cabin.webp) |
| Plain | Open. The faint polygonal footprints already in the proof are visible at ground level. The storyboard’s stone scatter is missing. [Ground](contour/dpr-1/ground.webp) · [Storyboard key](../../../public/storyboards/i/stills/00-key.png) |
| Tool names | Open. Thirteen painted names are visible. The rack has no HTML callouts and the manifest lists the rack as one entry. [Rack](contour/dpr-1/rack.webp) · [Manifest](contour/dpr-1/manifest.webp) |
| Names | Open. The proof still shows “Vault”, “Deck service”, “Seek service” and “Plan, build and release”. [Legs](contour/dpr-1/legs.webp) · [Worker leg](contour/dpr-1/leg02.webp) · [Rack](contour/dpr-1/rack.webp) |

## Six finish checks at the nearest views

These are scores for the existing models seen with contour ink. The cabin capture uses reduced motion to hold the fully opened Serve pose. A check that required motion or broader inspection and lacks that evidence fails acceptance here. [Cabin](comparisons/dpr-1/cabin.webp) · [Xolotl](comparisons/dpr-1/xolotl.webp)

| Check | Cabin | Xolotl |
|---|---|---|
| No facet on a curve | Fail. The wheel and dish show corners. | Fail. The collar rims have straight segments and the skull is built from a few broad planes. |
| No large bare face | Pass in the held view. The largest shell panels have ribs, windows or fixings. | Pass in the held view. The muzzle and cheek have engraving, fasteners and seams. |
| Continuous hard-edge ink | Fail acceptance. The main shell and crate edges carry ink. Continuity through the overlapping trays was not established. | Fail acceptance. The jaw and ears carry ink. Continuity across the dark stepped cheek and neck joins was not established. |
| Pieces differ by shape | Fail. The six Feature groups cannot be read from their shapes. | Pass. The vented cheek, muzzle, jaw, ears and stacked neck plates are distinguishable. |
| Painted lettering readable or absent | Fail. The little module tags require magnification. | Fail. The neck nameplate is crossed by a fitting. |
| Clean edges | Fail acceptance. The still has antialiased contours. Shimmer during the opening was not scored. | Fail acceptance. The still has antialiased contours. Shimmer during the camera flight was not scored. |

### Beside Signal Moth

| Comparison | Opened cabin against Workspace | Xolotl against Specimen |
|---|---|---|
| Form | Fail. The flat enclosure and repeated trays lack the separation of the three objects in Workspace. | Fail. The silhouette reads as a hound. The planar skull and uniform ears fall short of the moth’s compound eyes and folded wings. |
| Line | Fail. The outside of the shell reads, but the dark interior has overlapping edges and tiny tags. | Partial. The contour separates the muzzle from the ground. Its weight is difficult to distinguish within the dark cheek and jaw plates. |
| Colour | Partial. Teal identifies the shell. The small paint changes between trays carry too much of the identification. | Pass. The pale eye and mouth lead the eye, with brass, oxide and obsidian distinguishing the pieces. |
| Restraint | Fail. Six callouts, module tags and the ghosted machine compete with the small interior. | Pass. One plate leaves the eye, muzzle and engraved cheek visible. |

## Cost and verification

The production page transferred **312,140 bytes** cold at `/proof/`, including the first-paint poster, fonts, CSS, scripts, HTML and browser-reported response overhead. Model-file transfer was **0 bytes**. The same production check used the meter selector by keyboard, switched in both directions and restored the original draw counts. [Requests and switch readings](switch.json)

The cabin still has **3,988 source triangles in 24 motion batches**. The entire held cabin view submitted **88 draws and 79,640 triangles** with original ink and **127 draws and 148,000 triangles** with contour ink. There were 0 added bytes of cabin-specific geometry or art in this pass. The existing cabin is built in shared JavaScript and has no independent transfer size. [Original view](original/dpr-1/cabin.json) · [Contour view](contour/dpr-1/cabin.json) · [Model counts](switch.json)

The production interaction suite ran with both ink methods. It checks wheel climbing, keyboard, pointer and emulated touch selection, history and focus restoration, the manifest, all five events stops, the 2× control, reduced motion, disabled JavaScript and forced WebGL failure. During capture Chromium also logged a transient invalid SVG leader coordinate on entry to the legs view. The held captures have finite callout bounds. [Original suite](interactions/interaction-results.json) · [Contour suite](contour/interactions/interaction-results.json)

The stop came before a six-machine silhouette strip, further modelling or the smaller scene and layout fixes. Real GPU timing, physical devices, Safari, Firefox, trackpad feel, moving-edge shimmer and whole-scene line continuity remain unchecked. No change to `DESIGN.md` is proposed.

## Reproduce

Run the capture commands from the checkout with `CHROME` set to the Chromium executable and `SOFTWARE=1`. The timing comparison used the existing development server. The interaction, transfer and final picture checks use a production Astro build and preview. Output directories for the existing measurement and interaction scripts must already contain their `desktop` and, for interactions, `phone` subdirectories.

```sh
INK=original node design/proof/capture.mjs measure http://localhost:4321 design/proof/round-2/ink-before
INK=contour node design/proof/capture.mjs measure http://localhost:4321 design/proof/round-2/ink-after
node design/proof/round-2/switch.mjs http://127.0.0.1:4491
INK=original node design/proof/interactions.mjs http://127.0.0.1:4491 design/proof/round-2/interactions
INK=contour node design/proof/interactions.mjs http://127.0.0.1:4491 design/proof/round-2/contour/interactions
node design/proof/round-2/capture.mjs http://127.0.0.1:4491 1,2 legs,cabin,xolotl,ground,leg02,rack,manifest contour
node design/proof/round-2/capture.mjs http://127.0.0.1:4491 1,2 legs,cabin original
node design/proof/round-2/measure-line.mjs http://127.0.0.1:4491
node design/proof/round-2/compare.mjs
```

