# 10 · Markers and the reading page

| | |
|---|---|
| Executor | GPT-6.2 Astra, `medium` |
| Complexity | low |
| Risk | normal |
| Depends on | 01 |
| May write | `src/rig/marker-layout.ts`, `src/rig/rig.css`, `src/rig/Stills.astro`, `tests/site/marker-*.ts`, `tests/site/one-marker.spec.ts`, one new spec under `tests/site/` for the desk's page with script off, `tests/site.config.ts` |

Small follow-ups from the first milestone's reviews. The operator chose on 2026-12-15 that it runs.

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "What must stay true". This piece closes three follow-ups in the site that the first milestone's reviews left open.

## Definition of Done

- A part's edge marker takes the dot's paint, so it shows on a light ground and on a dark one. The site suite holds it on both.
- Nothing shows at the tip of a part's edge marker where it meets the picture's edge.
- The site suite checks the desk's page with script off, in a spec of its own. It holds each place's words to list every one of its callouts as a link with its caption, as `docs/technical-designs/content-and-pages.yml` says. It fails when a callout is left out of the words. Shown.
- The marker checks over all 218 destinations still pass in each set.
- The site suite passes in Chromium here, and in Firefox and WebKit on a sandbox. If a sandbox cannot be had, the reply says so and what was tried.
- Judged by the design lead, from a screenshot of a part's edge marker over a light part and over a dark one: it is found at once on both.

## Constraints

- The marker rule in `DESIGN.md` is not changed: which markers carry a name, the four places a name may stand, and what happens where none fits. No search is added.
- Where a phone's tags stand is not this piece's: `src/rig/phone-tag-layout.ts` and `tests/site/script-off.spec.ts` are piece 03a's.
- No camera is changed.
- The look in `DESIGN.md` is not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- A local development server may be running. Do not restart it.

## Artifact Impact

None beyond the named files.

## Context

Read first:

- `DESIGN.md`, under "Components", the marker rule, and what it says of an edge marker.
- `docs/technical-designs/frames.yml`, where it describes the marker check.
- `docs/technical-designs/content-and-pages.yml`, where it says what a page's frame carries with script off at each size.

Background:

- The first epic's fix piece for tags and markers, its fifth round: the part's edge marker as drawn, and the design lead's review of it.

## Coordination

Beside any piece. Piece 14 holds the first milestone's fifth condition at the desk's size by the spec this piece adds.

## Prerequisites

- A sandbox for Firefox and WebKit.

## Review

GPT-6.2 Sol at `high`. The design lead on the screenshots. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| The suite cannot load a page with script off at the desk's size | What was tried, and the check as a script of its own outside the suite | Everything else |
