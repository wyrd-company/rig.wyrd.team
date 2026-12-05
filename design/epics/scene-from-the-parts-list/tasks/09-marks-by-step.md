# 09 · Marks by step, in the site

| | |
|---|---|
| Executor | Opus 5.5, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | none |
| May write | `src/rig/**`, `tests/site/**`, `tests/results/**`, `scripts/check-frames.mjs` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece makes the site's side read a wire's steps the way the design now records them.

## Definition of Done

- `shotFor` marks a wire's shot by step, `events/2`, as `frames.yml`, `a-frame-for-every-address`, specifies, and reads which parts have a close view from the scene's views module.
- A wire's page, the frames stage and the tour place each step's marker from the record's entry for that step, numbered, with an edge marker for one that is out. Shown by the site's suite on a fixture record that holds fittings by step.
- A destination shown by a carrier is held to `frames.standins.json`, and the suite fails on one that is not listed.
- The site's suite and the navigation spike's suite pass.

## Constraints

- The proof's files are not changed.
- Until piece 08's records arrive, the accepted frames hold no fittings by step. The pages must still build with them, in a draft.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/results/` as the suite writes them.

## Context

Read first:

- `docs/technical-designs/frames.yml`, `a-frame-for-every-address` and `the-record`.
- `src/rig/shots.ts`, `src/rig/frames-stage.ts`, `src/rig/tour.ts`, `src/rig/Stills.astro`: where a mark is a part's slug today.
- `tests/site/shots.spec.ts`: the strict assertion and the two committed lists.

Background:

- `design/README.md`, "The technical design, reviewed a third time": why this was moved here.

## Coordination

Beside every piece from 02 to 08, and it does not wait for piece 01: the close-views table is read through one import that piece 07 fills. The two sides meet at piece 10.

## Review

GPT-6.2 Sol at `high`. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| The views module does not exist yet when this is ready | The import, behind the present table | Everything else; say what remains to switch |

Come back before finishing only if the work cannot go on at all.
