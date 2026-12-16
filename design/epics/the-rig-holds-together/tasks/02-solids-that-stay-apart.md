# 02 · Solids that stay apart

| | |
|---|---|
| Executor | GPT-6.2 Astra, `high` |
| Complexity | normal |
| Risk | normal |
| Depends on | 01 |
| May write | `tests/scene/**`, of `tests/scene/README.md` a new section of its own only, `src/scene/contracts.ts`, `src/scene/README.md`, one declarations file in each level's folder under `src/scene/levels/` |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`. This piece adds the check that holds the Rig's solids apart and its joints together, so that pieces 03, 04, 05a and 05b each prove their fixes by declarations in their own folder.

## Definition of Done

- A level can declare, in its own folder, each kind of case `docs/technical-designs/the-scene.yml` describes after piece 01: two bodies that must not touch, two that must meet, a named piece of one body against another piece of the same body, and a space that nothing may enter. Separation and contact are held to the tolerances that document gives.
- The inventory of cases in that document is committed as a list of its own, apart from the declarations. Every case on it that the document marks as checked has a declaration, and the check fails when a case, or the piece or space it names, is missing. Shown by removing one of each.
- The check runs under `pnpm test:scene` on the assembled scene, at every pose that document names: the assembled Rig at rest, and each of the cabin's five steps. It fails when a named pose is skipped. Shown.
- A failure names the case, the pose and a point where the rule is broken.
- Fixtures show each kind of case failing and passing, and one fixture clashes only at an opened step of the cabin and is caught there.
- Every checked case on the inventory fails on the geometry this piece starts from, and its witness is recorded. Each is then listed as waiting, so the epic branch passes.
- A case listed as waiting that now passes fails the check, so the waiting list cannot go stale.
- The reply lists the cases the document marks as judged by eye, with the piece that owns each. The check does not cover them and says so in its output.
- The time the check adds to `pnpm test:scene` is reported.
- `src/scene/README.md` says how a level declares a case.

## Constraints

- The poses the document names, and no others. No sweep along a motion, and no new proof of an interval. The existing sweep of cables and spans is not extended and not changed.
- Declared cases only. The check does not search the scene for every pair of bodies that touch: a part stands on its carrier by design.
- The inventory is the document's. A case is added to it or taken off it by a change to the document, not by this piece.
- No new dependency.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`tests/scene/README.md` gains one new section on this check; its other sections belong to pieces 06 and 07. `src/scene/contracts.ts` gains the declaration's type.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, the section piece 01 adds: the kinds of case, the tolerances, the poses and the inventory.
- `tests/scene/README.md`, "Cable and span clearance": what the existing check covers, its independent inventory of spans, and its list of waiting pairs. This check follows both patterns.
- `src/scene/README.md`: how a level's installers are found, which is how its declarations should be found.

Background:

- `src/scene/levels/rigging/mast.scene.js` and `src/scene/levels/legs-and-keel/hull.scene.js`: a landing's floor and posts are pieces of one body, and so are the vault's ring and its four supports. A case has to be able to name a piece of a body.
- `src/scene/motion-paths.js`: every one of the ten stops draws the same assembled geometry, so the stops are one pose and the cabin's steps are five more.
- `tests/scene/clearance.js`: the existing narrow test of a line against a body's triangles, which may serve here.

## Coordination

Beside pieces 06 and 08. Pieces 03, 04, 05a and 05b start when this has merged, and each empties its own part of the waiting list.

## Review

GPT-6.2 Sol at `xhigh`: the contract four pieces build on. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A case on the inventory cannot be expressed in any of the kinds the document gives | That case, named, with what kind it would need. It goes back to the design lead as a change to the document | Every other case |
| A checked case does not fail on the starting geometry | That case, with what was measured. Either the case or the critique is not what the document says | Every other case |

Come back before finishing only if a level cannot declare a case at all.
