# 07 · Views and cameras

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01 |
| May write | `src/scene/views/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece gives the scene its cameras for both frame sets.

## Definition of Done

- A view exists for each shot in the inventory of `frames.yml`, `shots`: 40 for the desk set and 30 for the phone set, each with its camera and its subject's focal point.
- The views module exports, for each frame set, which parts have a close view, and nothing else in the repository holds that table.
- The camera between two stops of the climb is addressed by a value from 0 to 1, as the pose requires.
- Judged by the design lead, from a contact sheet of each set drawn on whatever of the scene exists: in a view with a subject, sky or open ground is behind it; and the five leg and five rack views each show their subject whole.

## Constraints

- Only the views' folder is written.
- A camera is a starting point here. Piece 11 moves cameras to make every callout seen; do not chase that in this piece.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`src/rig/shots.ts` holds a table of close views today; piece 09 switches it to this export.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `views` and `the-pose`.
- `docs/technical-designs/frames.yml`, `shots`: the inventory.
- `src/proof/places.js` and `src/proof/shots.js`: the proof's cameras, the phone's among them.
- `design/phone/notes.md`: the phone's cameras as the concept drew them.
- `DESIGN.md`, Layout: what stands behind a subject.

Background:

- `design/README.md`, "The frames spike": which of the proof's phone pictures were not accepted, and why.

Known gaps:

- The proof has no close view of four of the five racks, or of four of the five legs.

## Coordination

Beside the four levels, the wires and the renderer.

## Review

GPT-6.2 Sol at `high`, and the design lead on the contact sheets. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A subject is not registered yet | That view, aimed where the concept puts the subject | The other views |

Come back before finishing only if the work cannot go on at all.
