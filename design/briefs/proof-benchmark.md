# Brief: benchmark switches for the proof

You are adding measuring switches to a working 3D proof of a website's central object, a machine called the Rig. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

One address, opened on the operator's laptop and left alone, produces one table that says how the Rig's frame time moves with the size of the drawing buffer and with the number of triangles drawn. Opened with none of the new switches, the proof behaves exactly as it does now.

The proof's fixed run has been read once on real hardware, a small integrated chip, and it held the floor. But that reading was at one window size, under the older ink line, at the proof's present weight, and it did not include the two heaviest views. Four limits in the technical design wait on a better one: how large the drawing buffer may be, how many triangles a finished Rig may submit, and the frame time both are held to. The operator is not a graphics engineer and his first reading went wrong because the meter did not say what it showed. So the run does the stepping and he copies one result.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/spikes/frame-time-on-the-laptop.yml` | The three questions the table answers. |
| `docs/technical-designs/the-scene.yml`, `budgets` | The four candidate limits, and how the two triangle limits relate. |
| `src/proof/tour.js` | The fixed run and the meter. The run already keeps each phase's intervals and peak counts in `audit.benchmark.phases`; the meter prints only the last frame's counts. |
| `design/proof/small-fixes/meter-live.txt`, `meter-running.txt`, `meter-complete.txt` | The meter's wording in its three states, settled in the last pass. Keep it. |
| `src/proof/render.js` | Where the drawing buffer is sized. |

## What is fixed

- **The default.** Without the new switches, nothing about the proof changes: its look and its readings.
- **The thirty-second reading stays comparable.** `?bench=1` still reports one headline over the same four phases and thirty seconds, under the heading it has now, so a new reading can be set beside the ones already taken. The two new holds are reported beneath it as their own rows and are not folded into it.
- **The meter's wording.** It names what it is showing and the ink line, shows seconds elapsed while a run is under way, and copies exactly what it displays. Any label that states a length states the real one.
- **The contour line is the line measured.** `?ink=original` still works.
- **The local dev server** stays running. Do not restart it. The frozen copy the operator reads is rebuilt by whoever dispatched you, not by you.

## What to build

1. **A buffer cap.** `?cap=<megapixels>` limits the drawing buffer to that many megapixels by lowering the render scale; the canvas keeps its size on the page. Absent, the buffer is uncapped as now.
2. **A geometry load.** `?load=<n>` raises what is submitted to about `n` times the proof's own, by drawing further copies of the finished parts (the opened cabin's machines, Xolotl, leg 02) through all three passes: paint, shadow and ink. Put the copies where a finished Rig will have its weight, in the cabin rack and along the legs, inside the views the run holds, so they are drawn and not culled. Absent, or 1, nothing is added.
3. **A longer fixed run.** After the present four phases the run holds the opened cabin for six seconds and the mast for six, forty-two seconds in all. The cabin is held fully open, at its last step. Each phase is reported on its own.
4. **What a run reports,** for each phase: the mean, the 95th percentile and the worst frame interval, and the number of intervals; the peak triangles and draw calls submitted in that phase, split by pass (paint, shadow, ink, wires). And once for the run: the buffer's size in pixels and megapixels, the device pixel ratio, the cap in force, the load, the multisample count the browser gave, the ink line, the graphics renderer's name, and the commit the build came from.
5. **The matrix.** `?bench=matrix` runs the longer fixed run at each cap in none, 8, 6, 4 and 2 megapixels, at loads 1 and 4, ten runs one after another, with a line on screen saying which run of ten is under way and how long is left. It ends on one table, a row for each run and a column for each phase's mean and 95th percentile, with the run-wide facts above it. One control copies the whole of it as text. A cap larger than the window's own buffer is reported as the window's.
6. **A run that is disturbed says so.** If the page is hidden or the window resized during a run, that run is marked in the table.

## What is yours to decide

How the render scale is applied. Where exactly the copies stand. The table's layout, as long as it pastes as plain text.

## What to deliver

- **The proof, updated,** with the switches documented in a short section of `design/proof/README.md` or beside the meter's code.
- **One run of the matrix on your software renderer,** to show it completes, with its table. Its frame times mean nothing and need no comment.
- **Your reply,** in this shape: the addresses; the submitted triangle count at load 1 and load 4 for each phase; what you did not check.

Write only under `src/proof/` and `design/proof/`. Commit only if whoever dispatched you says to.

## What it is checked against

- `/proof/?bench=1` giving the same first four phases as before, and `design/proof/interactions.mjs` passing under both ink lines.
- The table: every figure in item 4 present, and the load's triangle count near four times the proof's at load 4.
- A picture at load 4: the copies stand in the views the run holds.

## When to stop and come back

- Drawing the copies through all three passes would need the proof's batching rebuilt. Deliver the cap, the longer run and the report, and say what the load would need.

A frame time measured on a software renderer is a number to report. It is never a reason to stop: there is no graphics card where you work, and the readings that count come from the operator's laptop.
