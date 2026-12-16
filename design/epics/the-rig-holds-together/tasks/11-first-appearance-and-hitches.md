# 11 · First appearance and hitches

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 07, 08, 09 |
| May write | `src/scene/stage.js`, `src/scene/checkpoint.js`, `src/scene/checkpoint-benchmark.js`, `tests/scene/checkpoint.test.mjs` |

The operator chose on 2026-12-15 that it runs.

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "What must stay true". On the Radeon 610M the built scene held the screen's rate, with a start-up of 1.3 seconds and single frames of 100 to 500 ms in a different phase each run. This piece removes the pause as the Rig first appears, and makes the benchmark say what each long frame was and how much room a frame has.

## Definition of Done

- The scene has done its first-use work before the arrival's motion starts, so the first moving frame is not a long one. Shown twice: by the benchmark's own record of the first phase, before and after, on this machine's renderer; and on the Radeon 610M, by the procedure below, on the two commits of this piece's branch it names.
- The benchmark reports the time to the first frame apart from the phases' figures.
- For each frame over 50 ms the benchmark reports the phase, the frame's time and what it can tell of the cause, and says so plainly where the browser does not let the cause be known.
- The benchmark reports, for each phase, the time spent submitting a frame, so that a reading locked to the screen's rate still says how much room a frame has.
- The figures the benchmark already reports are unchanged in meaning, so a new reading compares with those recorded. Shown by a test over a recorded run.
- `pnpm test:scene` passes, and `/proof/assembled/?bench=1` completes with and without the part index.

## The benchmark on the Radeon 610M

The orchestrator runs this through an agent on that machine, in the machine's own Chrome. It is not asked of the operator. The steps are written to be handed over as they stand.

1. **The build.** Two builds, both of this piece's branch, so that both report every figure below and like is compared with like. The base is the branch at the commit that adds the benchmark's new reporting and changes nothing about how the Rig first appears. The other is the branch's head, with the first-use work moved ahead of the arrival. The epic head before this piece cannot be the base: its benchmark reports a mean and a P95 for each phase and the gaps over 750 ms, and keeps no count of frames over 50 ms. Each is an inspection build, made by the command piece 08 provides and served by the orchestrator. The path is `/proof/assembled/`.
2. **The browser.** The installed stable Chrome, with hardware acceleration on, on mains power, with no other tab or window open. One window, maximised on the machine's own display, kept visible and in focus for the whole of each run.
3. **Run one, cold.** Quit Chrome, start it, and open as its first page `/proof/assembled/?bench=matrix&index=1`. Leave it until the page prints its report. The matrix is five runs of the assembled scene with the part index drawn, one at each cap on the drawing buffer.
4. **Run two.** In the same window open `/proof/assembled/?bench=matrix`, the same five runs without the part index, and leave it until the page prints its report.
5. **A disturbed run is run again.** A run that reports `hidden`, `focus lost` or `resized`, or that marks itself to be repeated, is run again. The first attempt is kept and labelled.
6. **What comes back, for each run on each build.** The page's printed report, whole and unedited, and the value of `window.rigBenchmark` as JSON. Then, read from those, one table by run and phase:
   - the commit the page shows, and the renderer it reports. A run whose renderer is a software renderer is void;
   - the window's inner size and the drawing buffer's size;
   - the mean and the P95 frame time in each phase;
   - the start-up time, the time to the first frame, and the time spent submitting a frame in each phase;
   - the number of frames over 50 ms, and each one's phase and length;
   - draw calls and triangles submitted for a frame, with the part index and without;
   - every disturbance the run reports.

The design lead records the reading in `docs/spikes/frame-time-on-the-laptop.yml` and says whether anything follows from it.

## Constraints

- The benchmark's new reporting lands in a commit of its own, before any change to how the Rig first appears, so that it can serve as the base of the comparison.
- No draw call is merged and no geometry is changed. Whether to do either is decided from this piece's reading.
- The benchmark's rule for a gap is not changed.
- Look the browser's and three.js's behaviour up in their documentation before relying on it: what compiles when, and what a timer can measure.
- The look in `DESIGN.md` is not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time measured on a software renderer is a number to report. It is never a reason to stop, and it is not the reading this piece is for: that is the Radeon 610M's.

## Artifact Impact

None beyond the named files. The design lead records the reading in `docs/spikes/frame-time-on-the-laptop.yml`.

## Context

Read first:

- `docs/spikes/frame-time-on-the-laptop.yml`: the readings so far and what each settled.
- `docs/technical-designs/the-scene.yml`, the working limits and what the benchmark reports.
- `design/README.md`, "The Rig pauses as it first appears": carried since the first readings.

Background:

- `src/proof/benchmark.js`: the proof's benchmark and its rule for a gap, which the assembled scene's benchmark follows.

## Coordination

After pieces 08 and 09, which write `src/scene/checkpoint.js` and its test, and after pieces 07 and 09, which write `src/scene/stage.js`. Alone in those files. It does not write `src/scene/camera.js`.

## Prerequisites

- The two inspection builds of this piece's branch served, and the benchmark run on the Radeon 610M by the procedure above, which the orchestrator arranges once the branch is ready for review.

## Review

GPT-6.2 Sol at `high`, with the Radeon 610M's reading on both builds as part of what is reviewed. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| The cause of a long frame cannot be known from inside the page | The frame reported with its phase and time, and "cause not known" | Everything else |
| The time spent submitting a frame cannot be measured in a browser | What can be measured, named for what it is | Everything else |

Come back before finishing only if the first-use work cannot be done ahead of the arrival without showing a blank page for longer than today.
