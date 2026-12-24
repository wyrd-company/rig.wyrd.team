# 04 · Bench layout

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01, 02, 05e |
| May write | `src/scene/levels/workbench/**`; in `src/scene/views/cameras.scene.js`, the entries for the bench stop, the five racks' close views and the bench's landmarks' close views only |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Workbench". This piece lays the bench out so that every rack faces the visitor and nothing on the deck passes through anything else, and sets the stop and the close views that show it.

## Definition of Done

- The bench meets every scenario of `docs/features/the-bench-stop.yml` as piece 01 leaves it, on the desk and on a phone.
- The check from piece 02 passes with no case of this level waiting, and the inventory unchanged: no rack touches Wyrwood's trunk, and the Beholder's base touches no handrail.
- The ring on the Beholder's eye is as the feature document describes it.
- Each rack still carries its tools by rule, and `pnpm test:scene` shows it.
- The strict build passes: every destination resolves in each set, every callout of the bench is seen in its shot, and each tool is seen in its rack's close view.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on a branch rebased onto the epic head.
- Judged by the design lead, from the bench stop in each frame set, the five racks' close views and the Beholder's: every rack shows its front at the stop; no leader crosses the racks; the Beholder reads as a fitting someone mounted; nothing in these views got worse.

## Constraints

- The trunk rises through the deck, as `docs/concepts/` has it. What moves is the rack.
- No new part: the Beholder's platform belongs to the Beholder.
- No tool is finished beyond what it has.
- Only this level's folder and the named camera entries are written. A change another level or the contract needs is reported, not made.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

None beyond the level's folder, its declarations and the named camera entries.

## Context

Read first:

- `docs/features/the-bench-stop.yml`: what the stop must show, and which way the racks face.
- `docs/concepts/workbench.yml`: what stands on the deck.
- `src/scene/README.md`, the section piece 02 adds: how this level declares a case.

Background:

- The first milestone's pictures of the bench stop and its close views, in its evidence gallery.

## Coordination

Beside pieces 03, 05a and 05b, and 06. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries: rebase onto the epic head before review. The lantern lines of the rigging pass over this deck: the existing cable check must still pass with the racks where this piece puts them.

## Prerequisites

- The operator's choice of which way the racks face, recorded in `docs/features/the-bench-stop.yml`. This piece does not start on the recommendation alone.

## Review

GPT-6.2 Sol at `high`, on the assembled scene. The design lead on the pictures. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A rack cannot face the visitor and clear a lantern line | That rack where it clears, with what the line would need | The other racks |
| A scenario of the feature document cannot be met on a phone | The phone's camera at its best, with which floor gave way and why | The desk |

Come back before finishing only if the racks cannot all face one side on this deck.
