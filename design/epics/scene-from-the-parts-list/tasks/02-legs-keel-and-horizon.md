# 02 · Legs, keel and horizon

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01 |
| May write | `src/scene/levels/legs-and-keel/**`, `src/scene/levels/horizon/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece registers in the scene every part of level 01, Legs and keel, and the five lights on the horizon.

## Definition of Done

- `node scripts/check-rig.mjs` reports all 34 parts of level 01, Legs and keel, and the five lights on the horizon registered.
- Each is placed by its kind's rule on what `src/content/relations.yml` says carries it, once on each carrier where it has several. A part with a body in the proof keeps that body; any other has its kind's default.
- Each part's anchor is a point inside its own body, and each declares the fittings its kind's entry in the contract names.
- For every part of the level, `where()` answers in the level's view, and a press on it in the index returns its slug. Shown by a test over the level's parts.
- Xolotl is not worse than `design/proof/accepted/part-xolotl.phone.webp` and `part-xolotl.desk.webp`, and leg 02 than `leg02.desk.webp` beside them: each compared in a picture.
- The one part with no known carrier, the Wyrwood agent, is placed by name and the reply says where.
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
- `docs/concepts/legs-and-keel.yml`: what each part of the level is and where it stands.
- `src/content/rig/parts.yml` and `src/content/relations.yml`: the level's parts and their carriers.

Background:

- `src/proof/rig.js`: where the proof builds this level, and under what names.

## Coordination

Beside the other three levels, the wires, the views and the renderer. No file is shared with them.

## Review

GPT-6.2 Sol at `high`, and the design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A part's carrier is not registered yet, because it belongs to another level | Its placement, at a named point | Every other part; list the parts waiting on a carrier |
| The contract cannot place or draw a part of this level | That part, drawn with its kind's default at a named point | Every other part; report what the contract lacks |

Come back before finishing only if the work cannot go on at all.
