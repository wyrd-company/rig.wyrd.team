# 03 · Cabins

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | 01 |
| May write | `src/scene/levels/cabins/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece registers in the scene every part of level 02, Cabins.

## Definition of Done

- `node scripts/check-rig.mjs` reports all 49 parts of level 02, Cabins registered.
- Each is placed by its kind's rule on what `src/content/relations.yml` says carries it, once on each carrier where it has several. A part with a body in the proof keeps that body; any other has its kind's default.
- Each part's anchor is a point inside its own body, and each declares the fittings its kind's entry in the contract names.
- For every part of the level, `where()` answers in the level's view, and a press on it in the index returns its slug. Shown by a test over the level's parts.
- The opened cabin's six machines are carried unchanged: its five steps are compared, in each frame set, with the ten pictures `design/proof/accepted/cabin-step-*.webp`, and its triangle count is reported beside the proof's 60,552.
- The cabin's body declares the six fittings where the wires meet it, as `the-scene.yml`, `wires`, names them, and the loose end hangs below the Caddy door.
- Judged by the design lead, from one picture of the level for each frame set: every part is where the concept puts it, nothing floats or stands inside another part, and the level reads as the proof's.

## Constraints

- No part is finished beyond what the proof has.
- Only this level's folder is written. A change the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the level's folder.

## Context

Read first:

- `src/scene/`, the layout and contract written at its top: what a body, a placement rule and a default are.
- `docs/concepts/cabins.yml`: the cabin, its six machines, its wire ends and its start order.
- `src/proof/cabin.js`: the opened cabin, which is at the finish bar.
- `src/content/rig/parts.yml` and `src/content/relations.yml`: the level's parts and their carriers.

Background:

- `src/proof/rig.js`: where the proof builds this level, and under what names.

## Coordination

Beside the other three levels, the wires, the views and the renderer. No file is shared with them.

## Review

GPT-6.2 Sol at `xhigh`, and the design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A part's carrier is not registered yet, because it belongs to another level | Its placement, at a named point | Every other part; list the parts waiting on a carrier |
| The contract cannot place or draw a part of this level | That part, drawn with its kind's default at a named point | Every other part; report what the contract lacks |

Come back before finishing only if the work cannot go on at all.
