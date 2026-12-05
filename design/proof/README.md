# The Rig in a browser

[Open the proof](http://127.0.0.1:4321/proof/) · [Open Xolotl](http://127.0.0.1:4321/proof/parts/xolotl/) · [Run the benchmark](http://127.0.0.1:4321/proof/?bench=1)

Scroll to climb. Drag horizontally or use the left and right arrow keys to look round. Choose Xolotl on the Rig, on its callout or in the manifest. Escape closes a plate and restores the previous view. On the ground, **Stand still** freezes the walk. **Meter** or **M** opens the five-second frame meter. The 2× checkbox renders the same ink at two samples per CSS-pixel axis. **Copy readings** copies the displayed numbers.

## Measure frame time on the laptop

Open the production matrix (`/proof/?bench=matrix` on a production build) at the window size you want to measure. Leave the tab in front for about seven minutes. It runs the same 42 seconds ten times, first at the proof’s own geometry and then at four times the load. Each load runs uncapped, then at 8, 6, 4 and 2 megapixels. **Window** means the whole window already fit under that cap. When **Benchmark matrix** appears, press **Copy readings** once for the table and all phase details. The affected row flags a frame gap, a hidden tab, loss of focus or a resize.

The [single fixed run](http://127.0.0.1:4321/proof/?bench=1) takes 42 seconds. Its headline covers the original 30 seconds through arrival, climb, Xolotl and events. The opened cabin at Serve and the mast each have a separate six-second hold. Add `cap=6` to limit the buffer to six megapixels, `load=4` to add finished machinery in the rack and along the legs, or `ink=original` to select the original line. Caps accept positive decimal megapixels. Loads accept positive whole numbers. With neither switch the proof uses its original buffer and geometry.

A gap must exceed 750 ms and five times the median of up to nine preceding accepted intervals. This keeps the Radeon's 233–550 ms stalls in the readings and detects a browser drawing exactly once a second after a normal stretch. Each gap extends the current phase by its full duration and leaves the reference pace unchanged. After ten consecutive gaps, the next draw that is still slow seeds a fresh history. The run flags **pace changed** and retains those frames. A return to the original pace on the next draw keeps the existing reference. Loss of focus alone flags the row and keeps every frame.

If gaps and frames measured after a pace change together take more than half the timed duration, the report says **unusable for performance comparison** and asks for a repeat. The warning appears above the figures and the matrix row says **repeat run**. The report gives the seconds excluded as gaps and the seconds retained after the pace changed.

The first four intervals are provisional. Each uses the other three as its reference. With no gaps, all four stay in the run. With a gap, arrival restarts after the four are checked. The start-up figure measures time from navigation (or the next matrix configuration change) to the first draw, or to the draw following the last start-up gap. The report lists each gap in milliseconds and the time measured in each phase.

On SwiftShader in a 1120 × 700 window at DPR 1.75, the uncapped load-4 run reported a 1070.2 ms headline mean with zero gaps. The indexed matrix exercised all ten configurations at that window size. A separate check stalled the main thread during start-up and at the mast and compared the clipboard with the displayed report. [Slow load-4 run](benchmark/software-slow-load4.txt) · [Indexed matrix](benchmark/software-cadence-matrix.txt) · [Forced gaps](benchmark/software-forced-gap.txt)

A clean replay before and after the change used repeating frame intervals of 100, 200, 300 and 1,000 ms. All six phase summaries and the 30-second headline matched with the index both off and on. A second replay at load 4 used only intervals over one second and also matched with the index on.

The historical Radeon reports give phase summaries. Replays model their timing patterns. For the fifth run without the index, a 16.7 ms clock with four one-second pauses in the cabin and two at the mast reports six gaps and 16.7 ms means in both phases. For the first indexed run, a 16.7 ms clock with 173 ordinary intervals followed by 999.9–1,000.1 ms intervals through completion reports ten gaps, a pace change, and a request to repeat. [Radeon matrix](benchmark/radeon-610m-matrix.txt) · [Radeon indexed matrix](benchmark/radeon-610m-matrix-index.txt) · [Synthetic clock results](benchmark/synthetic-clock-replay.txt)

Frame intervals measure time between consecutive drawn frames. Each phase reports its own peak total and each pass’s peak triangles and draw calls. Paint includes the contour sky pass. Original ink uses a full-screen resolve. The events blueprint omits the shadow once its transition completes. See the [software-renderer matrix](benchmark/software-matrix.txt) and [load comparison](benchmark/loads.webp).

Add `&index=1` to either benchmark to draw the part index and read seven points at a target of 10 Hz. The report gives the measured rate, the number of draws in each phase and the triangles and draw calls those frames submitted. [Software-renderer report](benchmark/software-index.txt) The report also sets the intervals that follow an index draw apart from the rest, with their own mean, 95th percentile and worst.

## Captures

The [desktop](desktop/) folder and the `phone/` folder, now in the archive named in the [design map](../README.md#references), contain full-viewport browser captures at 1440 × 900 and 390 × 844. They include the climb, each mast landing, the opened cabin, the rack, the manifest, Xolotl with and without script, the reduced-motion events route and the walk at night.

Each [comparison](comparisons/) has the proof on the left and the reference on the right. Both cells have the dimensions in the folder name’s device preset. The landscape references retain their full frames, with paper filling the unused space. The [Xolotl comparison](comparisons/desktop-xolotl-signal-moth.webp) shows the plated muzzle and cheek against the Signal Moth anatomy frame. The fixed-run recording, `fixed-run.mp4`, is in the archive named in the [design map](../README.md#references). It preserves the presentation times of the browser frames, including stalls. The recording is a separate run, so its end-screen timings can differ from the unrecorded JSON measurements.

## Measurements

The [desktop readings](production.json) and [phone-viewport readings](production-phone.json) cover separate runs with an empty browser cache. Both used the same headless Chromium and SwiftShader. Frame intervals come from consecutive animation callbacks during the scripted run. Those earlier fixed-run readings give timing over the original 30 seconds and draw calls and triangles for the last frame. Their JSON also gives peaks by phase. Instance count and repeated passes both contribute to submitted triangles. A physical laptop or phone can run the same URL and copy its own readings.

Chrome’s Element Timing entry for the poster gives the time from navigation to its paint. The interactive mark follows the first submitted scene frame with event handlers attached. Resource Timing supplies transferred bytes by type, including browser-reported HTTP overhead. All model and paint instructions arrive in the JavaScript chunk. [Model costs](model-cost.json) compare part geometry before batching against the storyboard geometry and test foot contacts along the arrival. [Interaction results](interaction-results.json) record the browser assertions.

## Reproduce

Install the locked dependencies with `pnpm install --frozen-lockfile`. With a current Chromium executable, ImageMagick and FFmpeg available, run the following from the checkout. The model comparison reads the checked-in storyboard module through the existing Astro dev server. The screenshot comparisons also require the two reference storyboards under `public/storyboards/`.

```sh
pnpm build
pnpm preview --host 127.0.0.1 --port 4489
```

In a second shell, set `CHROME` to the Chromium executable. The recorded measurements used `SOFTWARE=1` to select the SwiftShader backend. The clock replay uses the Astro development server to load the frozen benchmark modules for comparison. With that server on port 4321, run `node design/proof/benchmark/verify-clocks.mjs http://127.0.0.1:4321`.

```sh
export SOFTWARE=1
node design/proof/model-cost.mjs http://127.0.0.1:4321
node design/proof/interactions.mjs http://127.0.0.1:4489
node design/proof/benchmark/verify-gaps.mjs http://127.0.0.1:4489
node design/proof/benchmark/verify-gaps.mjs http://127.0.0.1:4489 slow
node design/proof/benchmark/verify-gaps.mjs http://127.0.0.1:4489 matrix
node design/proof/capture.mjs measure http://127.0.0.1:4489
PHONE=1 node design/proof/capture.mjs measure http://127.0.0.1:4489
node design/proof/capture.mjs record http://127.0.0.1:4489
node design/proof/capture.mjs views http://127.0.0.1:4489
node design/proof/compare.mjs
```

The `posters` capture mode updates the four first-paint WebP files from the live arrival and Xolotl frames with page furniture hidden. Rebuild before measuring a changed poster.

