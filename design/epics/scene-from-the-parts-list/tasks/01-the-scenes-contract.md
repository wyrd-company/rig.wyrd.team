# 01 · The scene's contract, proven on one slice

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | none |
| May write | `src/scene/**`, `scripts/check-rig.mjs`, `tests/scene/**`, the package manifest and lockfile; `src/proof/**` only to share a body's source; `src/content/relations.yml` and its schema only where the slice needs it |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece delivers the shape every other piece builds on: a scene module that draws the Rig from the parts list, and one slice of the Rig drawn through it from end to end.

## Definition of Done

- A scene module exists under `src/scene/` that reads the parts from `src/content/rig/parts.yml` and draws a registered part in the proof's look: three flat tones, one cast shadow, haze, and the contour ink line. Shown by a picture of the slice beside the proof's picture of the same view.
- The contract of `the-scene.yml` is in code and exported: a body with its anchor, its fittings and its low-detail stand-in; a default body and a placement rule for each of the sixteen kinds; a route; a pose; `drawPose`, `where` and `fixAll`. Each kind's default declares the fittings its kind needs, and the names of those fittings are written down in one place.
- One slice is drawn through it: leg 02 with its pods, placed by rule from `on` and `also_on`; the events wire's cable and steps on it; the legs view for both frame sets.
- A stack change is a line of data: a test adds a pod on leg 02 to a fixture parts list and the pod appears, placed, indexed and answerable by `where()`, with no other change.
- Each level, the wires and the views have a folder of their own that the scene finds without a shared index file, so pieces that run side by side do not edit the same file. The layout is written at the top of the module.
- `node scripts/check-rig.mjs` reports, for each level, how many of its parts the scene registers, and fails with `--strict` when the registry and the parts list differ.
- Nothing under `src/scene/` imports the Rig's element, the tour or the navigator. A check in the suite fails if it does.
- Judged by the design lead: the slice is the proof's Rig, not a second one. Leg 02 and its pods are not worse than in `design/proof/accepted/leg02.desk.webp`.

## Constraints

- No part is finished beyond what the proof has. A part with no body of its own in the proof gets its kind's default.
- A body's geometry exists once. Where the proof and the scene both need the opened cabin or Xolotl, they share the source; neither holds a copy.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- The scene draws the contour line and no other. The proof's switch for the older line is not carried into it.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`docs/technical-designs/the-scene.yml` is the specification. Where the code differs from it, the reply says where and why.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `parts-from-the-list`, `the-pose`, `the-stage`, `where-a-part-is`, `wires`, `who-owns-what`: the contract.
- `src/content/rig/parts.yml` and `src/content/relations.yml`: the parts, what carries each, and the two cases a single carrier does not cover.
- `src/rig/kinds.ts`: the sixteen kinds and what each may stand on.
- `src/proof/`: the look (`render.js`, `edges.js`, `batches.js`), the bodies (`rig.js`, `cabin.js`), the index (`part-index.js`) and `drawPose` in `machine.js`.

Background:

- `docs/spikes/rig-in-the-browser.yml` and `docs/spikes/frames-on-a-phone.yml`: what the proof learned, when a choice in it looks odd.
- `DESIGN.md`, Elevation & Depth and Shapes: the ink line's rule and the six finish checks.

Known gaps:

- The proof names 82 of the 173 parts, under names of its own; `src/proof/frame-parts.js` maps some to slugs.

## Coordination

First, alone. Pieces 02 to 08 start only when this is reviewed and merged. Piece 09 does not wait for it.

## Review

GPT-6.2 Sol at `xhigh`, and the design lead on the contract's fit to `the-scene.yml` and on the slice's pictures. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| The proof's look cannot be carried into the module without a part of it changing | That part of the look, as the proof has it | Everything else, with the difference shown in a picture |
| A kind has no sensible default body or placement | That kind | The other kinds; name the kind and what it needs |
| The parts list cannot express something the slice needs | Nothing | Add the least to `src/content/relations.yml` and its schema, and report it |

Come back before finishing only if the work cannot go on at all.
