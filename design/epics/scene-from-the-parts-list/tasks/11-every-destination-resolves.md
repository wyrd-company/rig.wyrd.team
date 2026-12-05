# 11 · Every destination resolves

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | 10 |
| May write | `src/scene/views/**`, anchors and fittings under `src/scene/**`, `frames.standins.json`, `frames.unresolved.json`, `package.json`, `scripts/**` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece delivers conditions 4, 5 and 6 of the milestone: the strict build.

## Definition of Done

- `pnpm build` passes: all 218 destinations, the 185 addresses and 33 steps, have a frame and their marks in each set.
- Every callout of every place is seen in that place's own shot, in each set.
- `frames.standins.json` lists every destination shown by a carrier, and the check fails on one that is not listed.
- `frames.unresolved.json` and the `build:draft` command are removed.
- Each camera moved and each callout changed is recorded: which, why, and the picture before and after. Callouts changed are listed for piece 12 with the part each place should name instead.
- The site's suite passes against the strict build.
- Judged by the design lead: each stand-in left is a small part a visitor would accept shown on what carries it; and each moved camera still puts sky or open ground behind its subject.

## Constraints

- A destination is made to resolve by moving a camera, an anchor or a fitting, by adding a view the inventory allows, or by a place naming another part. Not by weakening a check, and not by adding a part to a list to make it pass.
- No part is finished.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`docs/technical-designs/frames.yml` if the inventory of shots changes: say so and why.

## Context

Read first:

- `docs/technical-designs/frames.yml`, `a-frame-for-every-address`: how a shot is chosen and what counts as resolved.
- `tests/results/shots-summary.json`: what does not resolve, by reason.
- `DESIGN.md`, Layout: where a callout may stand and what stands behind a subject.
- `src/scene/views/`: the cameras.

Background:

- `design/README.md`, "The integration slice": what the first count of 162 and 129 was made of.

## Coordination

After piece 10. Alone: it writes the cameras and the lists. It is a loop that can be run again when the operator's climb moves a camera.

## Review

GPT-6.2 Sol at `xhigh`, and the design lead on every picture that changed. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| A part cannot be seen in any view of a set without a new view the inventory does not have | That part, as a stand-in on its list | The rest; name the part and the view it would need |
| A callout cannot be seen from any camera that keeps its place's subject | That callout, proposed for change | The rest; it goes to piece 12 |

Come back before finishing only if the work cannot go on at all.
