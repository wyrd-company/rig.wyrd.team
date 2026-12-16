# 05a · Keel joints

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01, 02 |
| May write | `src/scene/levels/legs-and-keel/**`; in `src/scene/views/cameras.scene.js`, the entry for the legs stop only; in `tests/scene/solid-inventory.js`, the row for C11, as Coordination says |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Legs and keel". This piece makes the keel's supports and pipe meet what they hold.

## Definition of Done

- The keel meets every scenario of `docs/features/joints-and-fittings.yml` that is about the legs and keel, as piece 01 leaves it.
- The check from piece 02 passes with no case of this level waiting, and the inventory unchanged apart from the row for C11 if this piece declares it: the four supports meet the ring round the sphere, and the pipe meets the leg's joint.
- At the legs stop the Rig fills more of the frame than it does on the base, in each set, with every callout still seen.
- Xolotl is no worse than accepted. Shown by a side-by-side of Xolotl's view, now and as in `design/proof/accepted/`, for each frame set.
- The strict build passes: every destination resolves in each set, and every callout of the legs stop is seen in its shot.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on a branch rebased onto the epic head.
- Judged by the design lead, from the legs stop in each frame set and the five legs' close views: the vault reads as slung from the hull by supports that hold it; the pipe reads as joined to the leg; nothing in these views got worse.

## Constraints

- Xolotl is at the finish bar and is not changed.
- No new part: a flange or a bracket belongs to the part it is on.
- The walk still plants its feet: a leg's joints move as they did.
- Only this level's folder, the one named camera entry and, in `tests/scene/solid-inventory.js`, the row for C11 as Coordination says are written. A change another level or the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the level's folder, its declarations, the one camera entry and the C11 row of `tests/scene/solid-inventory.js` if this piece declares it.

## Context

Read first:

- `docs/features/joints-and-fittings.yml`: what must meet on the keel.
- `docs/concepts/legs-and-keel.yml`: the keel, the trunk and the vault.
- `src/scene/README.md`, the section piece 02 adds: how this level declares a case, including a piece of one body against another piece of it.

Background:

- `tests/scene/README.md`: the cable check follows a walking leg, so a joint that changes shape is a change to what it sweeps.

## Coordination

Beside pieces 03, 04 and 05b, and 06. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries: rebase onto the epic head before review. The Events and Credentials wires end on the keel: where a fitting moves, tell the orchestrator.

One case is shared with piece 05b, row C11 of the inventory in `docs/technical-designs/the-scene.yml`: the trunk's saddles stand clear of the plinth that 05b builds under the crane's tower, at the overlay deck's cut corner. If this piece is built first, it declares the case as to be built and names the plinth as the thing not built yet. If 05b is built first, the case is already declared with the saddles as the thing not built yet, and this piece builds them and runs it. Whichever is second moves neither the tower nor the other piece's work, and names the case in its reply if the two cannot both stand.

## Review

GPT-6.2 Sol at `high`, on the assembled scene. The design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A support cannot meet the ring without changing the vault's shape | That support as near as it comes, with a picture and what the vault would need | The other supports and the pipe |

Come back before finishing only if a fix would move a wire's fitting off its part.
