# 03a · Landing tags on a phone

| | |
|---|---|
| Executor | GPT-6.2 Astra, `medium` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01, 03 |
| May write | `src/rig/phone-tag-layout.ts`, `tests/site/phone-tags.ts`, `tests/site/phone-only-callouts.spec.ts`, `tests/site/script-off.spec.ts` |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "The landings". At Own on a phone the tags stand on the landing they name: one covers the figure and another half the rail. This piece moves a landing's phone tags off the landing, on the cameras piece 03 leaves.

## Definition of Done

- The scenarios of `docs/features/the-landing-stops.yml` on where a phone's tags stand are met, as piece 01 leaves them. This piece is where they are held: at each of the five landing stops and the mast stop, at a phone's size, no tag covers the part it names, and each stands beside its part, joined to it.
- The site suite holds those six stops to it, with script and without. It fails on the first milestone's build at Own. Shown.
- The phone's tag count still holds: five at most at every stop, with script and without.
- No other stop's tags move. Shown by the suite's measured boxes for the legs, the cabins and the bench, before and after.
- The site suite passes in Chromium here, and in Firefox and WebKit on a sandbox. If a sandbox cannot be had, the reply says so and what was tried.
- Judged by the design lead, from a phone screenshot of the six stops, with script and without: the landing, its figure and its rail are seen whole, and each tag still reads as belonging to its part.

## Constraints

- The rule is that a tag does not cover the part it names. It is not that a tag stands on open ground: on the mast stop two tags stand over the stays, which the design lead accepted, and that stays as it is.
- No search is added. Where a tag has no place beside its part, it is left where it is and the stop is reported.
- Which callouts a phone shows as tags is not changed: that is declared in the scene's views.
- No camera is changed: the six stops' cameras are piece 03's.
- The look in `DESIGN.md` is not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- A local development server may be running. Do not restart it.

## Artifact Impact

None beyond the named files.

## Context

Read first:

- `docs/features/the-landing-stops.yml`, where it says how a phone's tags stand at a landing.
- `DESIGN.md`, "Layout", where it says how a phone's callouts stand.
- `docs/technical-designs/frames.yml`, where it describes the phone's tags and what the suite holds them to.

Background:

- The first milestone's second evidence gallery: Own on a phone.
- The first epic's fix piece for tags and markers, and its reviews: what a layout rule cost when it asked for more than a picture can hold.

## Coordination

After piece 03, on its cameras. Alone in `src/rig/phone-tag-layout.ts`: piece 10 does not write it.

## Prerequisites

- A sandbox for Firefox and WebKit.

## Review

GPT-6.2 Sol at `high`. The design lead on the screenshots. Merged into the epic branch on acceptance. The two-round rule in the epic applies: a third round on where a tag stands sends the rule back to the design lead.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A stop's frame has no room for a tag beside its part | That tag as it is, named, with what the stop's camera would need | The other tags and stops |

Come back before finishing only if a tag cannot be moved off its part without a search.
