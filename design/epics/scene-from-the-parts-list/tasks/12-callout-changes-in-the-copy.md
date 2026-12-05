# 12 · Callout changes in the copy

| | |
|---|---|
| Executor | Gemini 4 Neon, `medium` |
| Complexity | low |
| Risk | low |
| Depends on | 11, and only if it lists any |
| May write | `design/copy/**`, `src/content/rig/**` as generated |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece writes the words for each callout piece 11 changed.

## Definition of Done

- For each place piece 11 lists, `design/copy/copy.yml` names the new part in its callouts with a caption from the foundation notes, and the old one is removed.
- `yq -o=json design/copy/copy.yml | node design/copy/check.mjs` reports no errors, and `node scripts/copy-to-collections.mjs --check` passes after regenerating.
- A place still has at most seven callouts.

## Constraints

- Everything under "What is fixed" in `design/briefs/copy-plates.md`. Only the callouts listed are changed.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`src/content/rig/places.yml`, regenerated from the copy.

## Context

Read first:

- `design/copy/voice.md` and `design/copy/copy.yml`: the voice and the callouts as they stand.
- Piece 11's reply: the places and the parts.
- `docs/foundation/`: the only source of facts.

Background:

- `docs/concepts/`: what each part is on the Rig.

## Coordination

After piece 11. If piece 11 changes no callout, this piece is closed unworked.

## Review

The design lead reads each new caption beside its source. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A caption cannot be written truthfully from the notes | That callout | The others; say which |

Come back before finishing only if the work cannot go on at all.
