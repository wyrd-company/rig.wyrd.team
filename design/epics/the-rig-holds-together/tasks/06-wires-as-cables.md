# 06 · Wires as cables

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | 01, and 05c and 05d for the cabin's ends |
| May write | `src/scene/wires/**`, `src/scene/cables.js`, `tests/scene/wire-*.js`, `tests/scene/wires.browser.mjs`; of `tests/scene/README.md`, the section "Cable and span clearance" only; in `src/scene/views/cameras.scene.js`, the six wires' entries only |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "The wires". This piece makes a traced wire read as a cable that connects things, where today it reads as a line drawn over the picture.

## Definition of Done

- Each of the six wires meets every scenario of `docs/features/a-traced-wire.yml` as piece 01 leaves it, in its desk view and its phone view.
- The Credentials wire's route by the crane is as the feature document describes it, and its end on the desk is seen.
- Every step is still at a fitting, the telemetry wire's loose end is still loose, and each cabin step still matches `cabinPorts` in `src/scene/routes.js`.
- The existing limits on a wire still hold and are still checked: the number of bends between fittings, the opening at a turn, and no running back along a stay.
- `pnpm test:scene` and `pnpm test:scene:clearance` pass on the assembled scene, on a branch rebased onto the epic head. The time the sweep takes is reported beside its time on the base.
- The strict build passes: every step of every wire resolves in each set, with its mark.
- Judged by the design lead, from the six wires' views in each frame set beside their first-milestone pictures: each wire reads as a thing that hangs between fittings; none crosses a part's face as a stroke; the Credentials wire by the crane no longer reads as awkward; no wire's route is harder to follow than it was.

## Constraints

- A wire's steps, their order and their fittings are as `docs/concepts/wires.yml` and the copy have them. Only how the cable runs between fittings changes.
- A wire's colour is its own and is used for nothing else.
- The pulse still travels a route at a constant speed.
- Only the named files are written. A fitting that would have to move belongs to its level's piece: report it.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A render time or a sweep time measured here is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/scene/README.md`, its section "Cable and span clearance" only, where it describes what a cable is tested as. Piece 02 adds a section of its own and piece 07 owns "Rendered hairlines".

## Context

Read first:

- `docs/features/a-traced-wire.yml`: what makes a wire read as a cable, with its pictures.
- `docs/technical-designs/the-scene.yml`, `wires`: cables, steps, fittings and `cabinPorts`.
- `tests/scene/README.md`, "Cable and span clearance": what the sweep holds a cable to today, including that a cable drawn in screen space is tested along its centreline.

Background:

- The first epic's wires pull request and its reviews: the standards the design lead held each route to, and where each route gave trouble.
- The first milestone's pictures of the six wires, in its evidence gallery.

## Coordination

Beside pieces 02 and 08 at first, then beside 03, 04 and 05a. Piece 05a may move a fitting on the keel, and piece 04 moves the racks: bring the epic head in before each review.

**The cabin's ends come last.** Piece 05d replaces the cabin with the workspace container and defines the connection strip's sockets as the cabin's ends in `cabinPorts`. Once it has merged, this piece reroutes the six wires' runs at the cabin to them, as `docs/features/a-traced-wire.yml` says under "A cable enters the workspace container only by its connection strip": four end at the strip, the events cable ends in the NATS trunk, and the skills cable ends at `skills sync`. The names and distances measured at the earlier cabin's dish, agent sessions outlet and key rail go with that cabin, and the new ends are measured afresh. Five pieces write `src/scene/views/cameras.scene.js`, each its own stops' entries.

## Review

GPT-6.2 Sol at `xhigh`, on the assembled scene. The design lead on the pictures, one wire at a time. Merged into the epic branch on acceptance. The two-round rule in the epic applies in full here: a third round on one rule sends the rule back to the design lead.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A wire cannot hang where the feature document asks without touching a part | That span as it clears, with a picture and what is in its way | The other spans and wires |
| A cable that hangs cannot be certified by the sweep as it stands | That wire, with what the sweep would need | The other wires; do not extend the sweep without asking |

Come back before finishing only if a cable cannot be drawn at a width that follows distance in this renderer.
