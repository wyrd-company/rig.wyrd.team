# 05b · Cabin fittings

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | high |
| Depends on | 01, 02 |
| May write | `src/scene/levels/cabins/**`; in `src/scene/views/cameras.scene.js`, the entry for the cabins stop only; in `tests/scene/solid-inventory.js`, the rows for the crane's cases C6 to C10, and C11 as Coordination says |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Cabins". This piece puts the closed cabin's plate, plugs, dish and gear where a builder would put them.

## Definition of Done

- The cabin meets every scenario of `docs/features/joints-and-fittings.yml` that is about the cabin, as piece 01 leaves it: where the plate is before the cabin opens, where the plugs are and what holds them, and how the dish and the gear stand apart.
- The check from piece 02 passes with no case of this level waiting, and the inventory unchanged apart from the crane's rows this piece adds: the dish and the side wall's gear do not touch at the closed pose or at any of the cabin's five steps.
- The cabin's five steps still open in start order, each piece moving once along one axis, and the cabin's six wire fittings are where `cabinPorts` in `src/scene/routes.js` names them at every step.
- The cabin's open wall is as the operator chose.
- The Toha template's lettering reads in the template's close view, or is absent.
- The strict build passes: every destination resolves in each set, and every callout of the cabins stop is seen in its shot.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on a branch rebased onto the epic head.
- A side-by-side of the cabin's five steps, now and as in `design/proof/accepted/`, for each frame set.
- Judged by the design lead, from that side-by-side: each of the five opened steps is no worse than its accepted picture. The differences allowed are the ones the critique asks for and no others: the plate and the plugs where a step shows them, and the dish and the gear standing apart.
- Judged by the design lead, from the cabins stop, apart from the above: the closed cabin, which has no accepted picture, has its plate and plugs where the feature document puts them, and they tell why they are there.

## Constraints

- The opened cabin is at the finish bar. Its five steps' pictures change only where the critique asks: the plate, the plugs, and the dish and gear moved apart.
- No new part: a socket or a bracket belongs to the part it is on.
- The cabin's contents are drawn once, in the opened cabin.
- Only this level's folder, the one named camera entry and, in `tests/scene/solid-inventory.js`, the crane's rows C6 to C10 and C11 as Coordination says are written. A change another level or the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the level's folder, its declarations, the one camera entry and the crane's rows C6 to C11 of `tests/scene/solid-inventory.js`. The accepted pictures in `design/proof/accepted/` are not replaced by this piece: the operator accepts the closed cabin's change at piece 14.

## Context

Read first:

- `docs/features/joints-and-fittings.yml`: where the closed cabin's fittings are and why, and the operator's choice for the open wall.
- `docs/concepts/cabins.yml`: the cabin and how it opens.
- `docs/technical-designs/the-scene.yml`, `wires`: the cabin's six fittings and why each must stay where its part is.

Background:

- `src/scene/levels/cabins/interior.scene.js`: where the plate and the plugs are given their place as the cabin opens.
- `tests/scene/README.md`: the cable check moves with the cabin's slides, so a slide that changes is a change to what it sweeps.

## Coordination

Beside pieces 03, 04 and 05a, and 06. Piece 06 routes wires to the cabin's fittings: where a fitting moves, tell the orchestrator, and rebase onto the epic head before review. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries.

One case is shared with piece 05a, row C11 of the inventory in `docs/technical-designs/the-scene.yml`: the plinth this piece builds under the crane's tower stands clear of the saddles 05a gives the trunk. If this piece is built first, it declares the case as to be built and names the saddles as the thing not built yet. If 05a is built first, the case is already declared with the plinth as the thing not built yet, and this piece builds it and runs the case. Whichever is second moves neither the tower nor the other piece's work, and names the case in its reply if the two cannot both stand.

## Prerequisites

- The operator's choice for the cabin's open wall, recorded in `docs/features/joints-and-fittings.yml`. This piece does not start on the recommendation alone.

## Review

GPT-6.2 Sol at `high`, on the assembled scene. The design lead on the pictures and the side-by-side. Merged into the epic branch on acceptance. Risk is high because the cabin is at the finish bar.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| The plate cannot stay attached without changing how the cabin's first step reads | The plate as the feature document's fallback has it, with a picture of both | Everything else |
| Moving the dish or the gear apart changes an accepted picture more than a little | Both pictures, and the smallest move that clears them | Everything else |

Come back before finishing only if a fix would move one of the cabin's six wire fittings off its part.
