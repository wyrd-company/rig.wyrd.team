# 08 · The renderer and its records

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01 |
| May write | `scripts/frames.mjs`, the render page under `src/pages/`, `frames.toolchain.json` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece renders both frame sets from the new scene.

## Definition of Done

- `node scripts/frames.mjs` renders from `src/scene/` every view the views module holds, with the tools pinned in `frames.toolchain.json`, and two cold runs give the same files, byte for byte.
- A record is in the form `frames.yml`, `the-record`, specifies. In a wire's shot it holds that wire's fittings by step, `events/2`, and for a part on several carriers the instance the design names.
- Each picture is inside the byte limit for its set, and the phone set inside its total, or the reply lists which are not.
- The render page is built only when asked for, and is not in a build of the site.

## Constraints

- No picture is placed or retouched by hand.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`frames.toolchain.json` if a pin changes; `docs/technical-designs/frames.yml` is the specification.

## Context

Read first:

- `docs/technical-designs/frames.yml`, `shots`, `the-record`, `the-renderer`, `budgets`.
- `scripts/frames.mjs` and `src/pages/proof/render/`: the renderer as the proof has it.
- `src/scene/`: `drawPose` and `fixAll`.

Background:

- `docs/spikes/frames-on-a-phone.yml`, `renderer`: how repeatability was shown.

## Coordination

Beside the four levels, the wires and the views. Until piece 10 it renders whatever of the scene exists.

## Review

GPT-6.2 Sol at `high`. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| Two cold runs differ | Nothing | Report which files differ and by how much, keep the first run, and go on |
| A picture is over its limit | Nothing | Report it with its size |

Come back before finishing only if the work cannot go on at all.
