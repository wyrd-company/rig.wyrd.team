# 05b · The crane's feet

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01, 02, 05c |
| May write | The crane's body in `src/scene/levels/cabins/**`; in `src/scene/views/cameras.scene.js`, the entry for the cabins stop only; in `tests/scene/solid-inventory.js`, the rows for the crane's cases C6 to C10, and C11 as Coordination says |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`. This piece seats the Menagerie crane's four feet: two on the overlay deck, and two on a plinth that carries the deck past its cut corner.

The rest of what this piece once held, the cabin's plate, plugs, dish, gear and open wall, is gone. The workspace container replaces that cabin and has pieces of its own, built to `design/briefs/cabin.md`. Nothing here touches the cabin or the Toha template's board.

## Definition of Done

- The crane meets every scenario of `docs/features/joints-and-fittings.yml`, "The crane's tower stands on the deck".
- The check from piece 02 passes with cases C6 to C10 run and none of them waiting, and C11 as Coordination says.
- The tower, its jib and its hook are where they were above the deck's top, so whatever hangs from the hook has not moved.
- The strict build passes: every destination resolves in each set, and every callout of the cabins stop is seen in its shot.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on the epic head.
- The cabins stop and the crane's own view, before and after, for each frame set. Judged by the design lead: the feet stand on something that is seen, and nothing else changed.

## Constraints

- No new part: the plinth and its bracket belong to the crane.
- Only the crane's body, the one named camera entry and the crane's rows are written. A change another level or the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the crane's body, its declarations, the one camera entry and the crane's rows C6 to C11 of `tests/scene/solid-inventory.js`.

## Context

- `docs/features/joints-and-fittings.yml`, "The crane's tower stands on the deck": every number.
- `docs/technical-designs/the-scene.yml`, `bodies-apart-and-joints-that-meet`: rows C6 to C11.
- `DESIGN.md`, "What carries the subject": the crane's body declares the overlay deck as `fixedTo`, and this piece writes that declaration.

## Coordination

Beside pieces 03, 04 and 05a, and 06. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries. The workspace container, piece 05d, hangs from this crane's hook, which this piece does not move.

One case is shared with piece 05a, row C11 of the inventory in `docs/technical-designs/the-scene.yml`: the plinth this piece builds under the crane's tower stands clear of the saddles 05a gives the trunk. If this piece is built first, it declares the case as to be built and names the saddles as the thing not built yet. If 05a is built first, the case is already declared with the plinth as the thing not built yet, and this piece builds it and runs the case. Whichever is second moves neither the tower nor the other piece's work, and names the case in its reply if the two cannot both stand.

## Prerequisites

None beyond the pieces it depends on.

## Review

GPT-6.2 Sol at `high`, on the assembled scene. The design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| No plinth at that corner can clear the NATS trunk | The tower where it is, and the distance the plinth misses by | Everything else |
