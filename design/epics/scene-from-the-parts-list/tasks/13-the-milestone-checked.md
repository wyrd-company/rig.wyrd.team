# 13 · Checkpoint: the milestone checked

| | |
|---|---|
| Executor | Opus 5.5, `high`; independent review by GPT-6.2 Sol, `xhigh` |
| Complexity | normal |
| Risk | high |
| Depends on | 11, 12 |
| May write | `tests/results/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece is the last checkpoint. It delivers the evidence that the seven conditions hold on the merged epic branch.

## Definition of Done

- Each of the seven conditions of `the-scene.yml`, `the-first-milestone`, is shown by its check, run on the merged epic branch from a clean checkout: the command, its output, and the commit.
- The site's suite, the navigation spike's suite and the proof's interaction suite pass in Chromium here. The site's suite is also run in Firefox and WebKit on a Boat sandbox; if a sandbox cannot be had, the reply says so and what was tried.
- A search of the built site finds no address under a source `src/content/rig/links.yml` does not mark public.
- The site from frames is served on a stable address for the operator, at desk and phone size, and the reply gives it.
- A side-by-side of the cabin's five steps and Xolotl, now and as in `design/proof/accepted/`, for each frame set.

## Constraints

- This piece changes nothing in the scene. What it finds wrong it reports, with the piece it belongs to.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/results/` as the suites write them.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `the-first-milestone`.
- `docs/technical-designs/content-and-pages.yml`, `build-and-deploy`: what a strict build is and what it may contain.
- `tests/site.config.ts`: how the suite runs in three browsers.

Background:

- The `boat` skill: a sandbox for the two browsers this workspace cannot start.

## Coordination

After pieces 11 and 12. Alone.

## Prerequisites

- A Boat sandbox, for Firefox and WebKit.
- A stable address to serve the built site from, which the orchestrator provides.

## Review

GPT-6.2 Sol at `xhigh` reads the result against `the-first-milestone`, independently of this piece's own evidence. The design lead looks at all 70 pictures. The operator's look at the served site is the acceptance that closes the milestone.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A condition does not hold | Nothing | Record it with its evidence and go on to the next; the milestone is not done, and the reply says which piece owns the fault |

Come back before finishing only if the work cannot go on at all.
