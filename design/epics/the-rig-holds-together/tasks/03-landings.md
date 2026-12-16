# 03 · Landings

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | normal |
| Depends on | 01, 02 |
| May write | `src/scene/levels/rigging/**`; in `src/scene/views/cameras.scene.js`, the entries for the mast stop and the five landing stops only |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "The landings", and "Going up the rigging, the camera ends too close". This piece makes each of the five landings a place a person could stand, and sets the six stops that show them.

## Definition of Done

- Each landing meets every scenario of `docs/features/the-landing-stops.yml` as piece 01 leaves it, on the desk and on a phone, but those on where a phone's tags stand. Those are piece 03a's, and a tag that still covers a landing does not hold this piece back.
- The check from piece 02 passes with no case of this level waiting, and the inventory unchanged: no post passes through a platform's edge, no ladder passes through a floor except by its opening, nothing crosses the space a person stands in at Review, and at Own the board stands clear of where each ladder arrives.
- The five landings are made by one rule, so a change to the rail or the floor changes all five. Shown by a test that the five differ only in what the feature document says tells them apart.
- At Prove no lantern stands between the camera and the rail.
- The strict build passes: every destination resolves in each set, and every callout of these six stops is seen in its shot.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on a branch rebased onto the epic head.
- Judged by the design lead, from the six stops' pictures in each frame set and one picture of each landing from above: the points the inventory marks as judged by eye for this level, which are where each rail's gap is and which way each post faces; a person could climb onto each landing, stand on it and be kept from falling; each landing reads as the others' sibling; nothing at any of the six stops got worse.

## Constraints

- The board at Own and the locker at Frame keep their kind's default body. Finishing them is not this piece.
- No new part: a hatch, a gap in a rail or a bracket belongs to the landing or the mast.
- The heights of the landings and what stands on each are as `docs/concepts/rigging.yml` gives them.
- Only this level's folder and the six named camera entries are written. A change another level or the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the level's folder, its declarations and the six camera entries.

## Context

Read first:

- `docs/features/the-landing-stops.yml`: what each landing and its stop must show.
- `docs/concepts/rigging.yml`: the mast, its landings, and what stands on them.
- `src/scene/README.md`, the section piece 02 adds: how this level declares a case, including a piece of one body against another piece of it, and a space nothing may enter.

Background:

- The first milestone's pictures of the six stops, in its evidence gallery: what the operator saw.
- `src/scene/views/landing-focus.test.mjs`: what is already held about a landing's focus.

## Coordination

Beside pieces 04, 05a and 05b, and 06. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries: rebase onto the epic head before review. Where a phone tag covers the landing after this piece's camera is set, say so: piece 03a follows this one and owns where a landing's tags stand.

## Review

GPT-6.2 Sol at `high`, on the assembled scene. The design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A yard or a line cannot clear a landing without moving a part another level owns | That clash, declared and waiting, with what would have to move | The other landings |
| A scenario of the feature document cannot be met at one stop in one set | That stop's camera at its best, with which floor gave way and why | The other stops |

Come back before finishing only if the five landings cannot share one rule.
