# 06 · Wires as cables and steps

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | high |
| Risk | normal |
| Depends on | 01 |
| May write | `src/scene/wires/**`, `scripts/check-rig.mjs` for the route rules, `tests/scene/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece defines the six wires in the scene as the design now states them.

## Definition of Done

- Each of the six wires is defined as one or more cables with its steps at named waypoints, as `the-scene.yml`, `wires`, specifies, and names its step at the cabin.
- The telemetry wire is two cables that do not meet, and its loose end is drawn loose. Shown in a picture.
- The content check binds each route to the words: every step in `src/content/rig/wires.yml` has a waypoint whose part is the step's `at`, every fitting exists on its part's body or its kind's default, and a wire has a `gap` exactly when a cable ends open. `node scripts/check-rig.mjs` fails on each of these, shown by a test that breaks one at a time.
- In a wire's view the part index reads a lit route's fitting as the step's part, and `where()` answers for a step by its name, `events/2`. The visitor is `ingress/1`.
- The pulse runs along each cable and stops where the cable does.
- Judged by the design lead, from one picture of each wire lit: the route follows the concept's, and no cable passes through a part it does not meet.

## Constraints

- Only the wires' folder is written. A fitting a body should declare and does not is reported to the piece that owns the body.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

The content check in `scripts/check-rig.mjs` gains the route rules; `the-scene.yml`, `wires`, is the specification.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `wires` and `where-a-part-is`: cables, steps, fittings, and what the index reads.
- `docs/concepts/wires.yml`: each wire's real route.
- `src/content/rig/wires.yml`: the steps, in order, with the part each stands at.
- `src/scene/`, the list of fitting names at its top.

Background:

- `src/proof/wires.js`: how the proof draws the routes today, and its loose end.

Known gaps:

- The proof draws all six routes but frames only the events wire.

## Coordination

Beside the four levels, the views and the renderer. It is written against the fitting names piece 01 lists; a body's own fittings arrive with its level, and the two meet at piece 10.

## Review

GPT-6.2 Sol at `high`, and the design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A waypoint's part is not registered yet | That waypoint, at its kind's default fitting | The rest of the route |
| A step cannot be put at a fitting without the route crossing a part | That step, at the nearest fitting that works | The rest; say which step and show it |

Come back before finishing only if the work cannot go on at all.
