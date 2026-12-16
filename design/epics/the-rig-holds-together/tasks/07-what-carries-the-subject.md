# 07 · What carries the subject

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01 |
| May write | `src/proof/render.js`, `src/proof/edges.js`, `src/scene/stage.js`, `src/scene/batches.js`, `tests/scene/hairlines.*`; of `tests/scene/README.md`, the section "Rendered hairlines" only |

It answers findings from the design lead's reviews. The operator chose on 2026-12-15 that it runs.

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "What must stay true". This piece makes a focused thing stand on something: today a landing hangs in the air over sand, the opened cabin hangs from one slanted line, and Xolotl's neck ends in a cut face.

## Definition of Done

- What carries a focused thing is drawn as `DESIGN.md` says after piece 01: one step stronger than the rest of the unfocused Rig, and weaker than the thing itself.
- At each of the five landing stops the mast and the ladder through the landing read as a body, on sand and on sky.
- In the opened cabin's five steps the four slings are seen, and the registry's line reads as a feed beside them and not as what the cabin hangs from.
- In Xolotl's view the hull's prow under the neck is seen where the neck meets it.
- A body drawn unfocused casts a shadow of the unfocused strength, as `DESIGN.md` says after piece 01.
- The rendered checks in `tests/scene/hairlines.test.mjs` hold each of these, and each fails when its change is reverted. Shown.
- The count of draw calls for each of the 70 views is reported beside its count on the base.
- `pnpm test:scene` passes, and both frame sets render twice the same.
- Judged by the design lead, from all 70 views beside their pictures on the base: the focused thing still reads above everything else; what carries it reads and does not compete; no view lost something it needed.

## Constraints

- The focused thing's own line and paint are not changed. The unfocused line stays at its present weight everywhere but on what carries the subject.
- The blueprint views of the wires are not changed.
- Where WebGL gives no stencil, the existing fallback still applies.
- No geometry is changed: that belongs to the levels' pieces.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/scene/README.md`, its section "Rendered hairlines" only.

## Context

Read first:

- `DESIGN.md`, the rule piece 01 adds on what carries a focused thing, and on an unfocused body's shadow.
- `docs/technical-designs/the-scene.yml`, where it describes how unfocused parts are drawn.
- `tests/scene/README.md`, "Rendered hairlines": the pixel checks, and the fallback without a stencil.

Background:

- The first epic's pull request for the unfocused lines, and the design lead's review of it: where a landing hangs in the air, and why.

## Coordination

Beside any piece but 09 and 11: the three write `src/scene/stage.js`, one at a time, in the order 07, 09, 11, so those two wait for this one. It changes how every view is drawn, so a level's piece under review at the same time is judged on its own claims, on the epic head it was rebased onto.

## Review

GPT-6.2 Sol at `high`. The design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| What carries a thing cannot be told from the parts list and the scene's own records | That case, named, with what would have to be declared | The cases that can |
| A shadow cannot follow its caster's strength without a second shadow pass | The shadow as it is, with the cost of the pass | Everything else |

Come back before finishing only if a third strength of line cannot be drawn without changing the focused line.
