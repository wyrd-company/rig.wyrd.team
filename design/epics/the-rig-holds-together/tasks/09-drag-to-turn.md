# 09 · Drag to turn

| | |
|---|---|
| Executor | GPT-6.2 Astra, `medium` |
| Complexity | normal |
| Risk | low |
| Depends on | 01, 07, 08 |
| May write | `src/scene/checkpoint.js`, `src/scene/camera.js`, `src/scene/stage.js`, `tests/scene/checkpoint.test.mjs` |

The operator confirmed on 2026-12-15 that drag to turn is wanted.

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Motion": how a visitor looks round. This piece lets a drag on the desk turn the view round its subject, within a set arc.

## Definition of Done

- On the inspection page, at the desk's size, a drag turns the view as `docs/features/moving-between-places.yml` says after piece 01: round the present subject, through the arc the operator chose, and no further.
- At the arc's end, and when a new place is chosen while the view is turned, the view does what that document says. Shown by a test for each.
- The same turn can be made from the keyboard.
- `where()` answers for the turned view, so a mark placed from it stays on its part. Shown by a test.
- The bound is held by the scene's camera and not by the inspection page, so the live scene has it when it is mounted in the site's pages. Shown by a test that does not load the page.
- At a phone's size a drag does not turn the view.
- The benchmark is not affected by it.
- Judged by the design lead on the inspection page, at the bench and at Own: the turn shows what the stop's angle hides, and the subject stays the subject.

## Constraints

- A turn only: no free camera, no zoom and no pan. Every place still has one authored view, which is the phone's still and the address's picture.
- The frames are not affected: a picture is rendered from the authored view.
- The inspection page only, until the live scene is mounted.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.

## Artifact Impact

None beyond the named files.

## Context

Read first:

- `docs/features/moving-between-places.yml`: the turn, its arc and what happens at its end.
- `src/scene/checkpoint.js`: the inspection page already turns the view on a drag, without a bound.
- `docs/technical-designs/the-scene.yml`, where it describes `where()` and the pose a view is drawn at.

## Coordination

After piece 08, in the same files, and after piece 07, which also writes `src/scene/stage.js`. Piece 11 follows this one. Alone in those files.

## Prerequisites

- The arc the operator chose, recorded in `docs/features/moving-between-places.yml`. This piece does not start on the recommendation alone.
- An inspection build, made as piece 08 provides, of this piece's own branch rebased onto the epic head, which the orchestrator serves for the design lead's look before the piece is accepted. After it merges, the orchestrator serves the inspection build of the merged epic head for the operator.

## Review

GPT-6.2 Sol at `high`. The design lead on the page. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A view's subject cannot be told, so there is nothing to turn round | That view without a turn, named | Every other view |

Come back before finishing only if a turned view cannot keep its marks on their parts.
