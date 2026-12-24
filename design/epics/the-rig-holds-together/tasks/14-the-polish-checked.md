# 14 · Checkpoint: the polish checked

| | |
|---|---|
| Executor | Opus 5.5, `high`; independent review by GPT-6.2 Sol, `xhigh` |
| Complexity | normal |
| Risk | high |
| Depends on | 12, and 13 where it ran |
| May write | `tests/results/**` |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Done when". This piece is the last checkpoint. It delivers the evidence that the bar's four items hold on the merged epic branch, and what the operator needs to accept.

## Definition of Done

- The epic head this checkpoint reads is fixed when the piece starts, and the reply names it. Nothing merges into the epic branch after that but a fix this checkpoint sent back, and then the checkpoint is run again from the new head.
- The two builds are made from that head by the one command piece 08 provides, from a clean checkout and one installed catalog of frames: the strict site build, which `check-dist` passes, and the inspection build, which is not given to it. The reply gives the commit each carries, read from the built pages, and both are that head.
- The first six conditions of `docs/technical-designs/the-scene.yml`, `the-first-milestone`, are each shown by their check on the strict build: the command, its output and the commit. The seventh, that the benchmark runs on the scene and reports what it submits, is shown on the inspection build, at `/proof/assembled/?bench=1` with and without the part index.
- The fifth condition is held at the desk's size with script off by the spec piece 10 adds: for each of the ten places, the words list every callout as a link with its caption. Its output is given.
- The check of solids that must stay apart and joints that must meet passes with no case waiting, and its inventory is given beside the points of `issue.md` each case answers. The points the inventory marks as judged by eye are listed with the picture each was judged from.
- The site's suite, the navigation spike's suite and the proof's interaction suite pass in Chromium here. The site's suite is also run in Firefox and WebKit on a sandbox; if a sandbox cannot be had, the reply says so and what was tried.
- A side-by-side of Xolotl, now and as in `design/proof/accepted/`, and of the workspace container's twelve steps, now and as in the approved drawings `design/briefs/cabin.md` links, for each frame set.
- A table of every point in `issue.md`, "The operator's critique, point by point": the piece that answered it, and the view on the inspection page where it can be seen, by the name the page lists it under. Each named view is shown to open on the served inspection build. A point with no view on the page is a failure of this checkpoint.
- The strict site build and the inspection build are both served for the operator, at desk and phone size, and the reply gives the addresses to the orchestrator.
- A search of the strict build finds no address under a source that `src/content/rig/links.yml` does not mark public.

## The benchmark on the Radeon 610M

The orchestrator runs this through an agent on that machine, in the machine's own Chrome. It is not asked of the operator. The steps are written to be handed over as they stand.

1. **The build.** One build: the inspection build of the epic head this checkpoint reads, made by the command piece 08 provides and served by the orchestrator. The path is `/proof/assembled/`.
2. **The browser.** The installed stable Chrome, with hardware acceleration on, on mains power, with no other tab or window open. One window, maximised on the machine's own display, kept visible and in focus for the whole of each run.
3. **Run one, cold.** Quit Chrome, start it, and open as its first page `/proof/assembled/?bench=matrix&index=1`. Leave it until the page prints its report. The matrix is five runs of the assembled scene with the part index drawn, one at each cap on the drawing buffer.
4. **Run two.** In the same window open `/proof/assembled/?bench=matrix`, the same five runs without the part index, and leave it until the page prints its report.
5. **A disturbed run is run again.** A run that reports `hidden`, `focus lost` or `resized`, or that marks itself to be repeated, is run again. The first attempt is kept and labelled.
6. **What comes back, for each run on each build.** The page's printed report, whole and unedited, and the value of `window.rigBenchmark` as JSON. Then, read from those, one table by run and phase:
   - the commit the page shows, and the renderer it reports. A run whose renderer is a software renderer is void;
   - the window's inner size and the drawing buffer's size;
   - the mean and the P95 frame time in each phase;
   - the start-up time, the time to the first frame and the time spent submitting a frame in each phase;
   - the number of frames over 50 ms, and each one's phase and length;
   - draw calls and triangles submitted for a frame, with the part index and without;
   - every disturbance the run reports.

The design lead records the reading in `docs/spikes/frame-time-on-the-laptop.yml` and says whether anything follows from it.

This reading is a recording step, for the record of the polished scene. It is not one of the bar's four items and not a prerequisite: the checkpoint finishes without it, and the operator's acceptance does not wait for it. The orchestrator keeps the inspection build of the fixed head served until the run has been made.

## Constraints

- This piece changes nothing in the scene or the site. What it finds wrong it reports, with the piece it belongs to.
- The repository is public: the results and the pull request carry no internal address. The served builds' addresses go to the orchestrator.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/results/` as the suites write them.

## Context

Read first:

- `design/epics/the-rig-holds-together/issue.md`: the critique, what must stay true and what done means.
- `docs/technical-designs/the-scene.yml`, `the-first-milestone`.
- `design/epics/the-rig-holds-together/tasks/12-the-rig-assembled-again.md`: the two builds, and the catalog both are made from.
- The first milestone's check, its pull request and its results: the form this evidence follows.

Background:

- The spec piece 10 adds for the desk's page with script off. The suite's own script-off project runs at a phone's size and asserts the phone's tags, so it does not stand in for it.
- The `boat` skill: a sandbox for the two browsers this workspace cannot start.

## Coordination

After piece 12, which itself waits for every piece but 13. Alone. The operator's pace, if it arrived before this piece started, is already in the head; if it arrives later it does not enter the epic branch, as piece 08 says.

## Prerequisites

- A sandbox, for Firefox and WebKit.
- Stable addresses to serve the two builds from, which the orchestrator provides.

## Review

GPT-6.2 Sol at `xhigh` reads the result against `issue.md`, independently of this piece's own evidence. The design lead looks at every picture that changed.

The operator's acceptance closes the epic. The operator is given the two served builds and the table of critique points, and is asked for:

1. A walk of the live scene on the inspection page, point by point down that table, including a drag to turn at the bench and at Own that stops at its arc. With it the operator accepts the workspace container: one play of its twelve steps, a pause, a step picked from the list, and the agents at work with the side down.
2. A look at the stills on the strict build, at phone size.
3. On a physical phone, a look at the small arrowhead inside a step's edge marker.
4. If it has not been made, the check owed from the first milestone: whether the 780-pixel pictures are sharp enough on an iPhone and on an Android phone. The answer does not gate this epic. It is recorded in `design/README.md` by the design lead as the input the plan for the phone's climb waits on.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A condition's check fails | It, with the output and the piece it belongs to | Every other check; the checkpoint is not passed |
| A point of the critique has no view on the inspection page that shows it closed | That point, named, with the view it would need. It goes back to piece 08 | The rest of the table; the checkpoint is not passed |
