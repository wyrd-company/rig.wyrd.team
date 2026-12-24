# 12 · Checkpoint: the Rig assembled again

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | 03, 03a, 04, 05a, 05b, 06, 07, 08, 09, 10, 11, the workspace container |
| May write | `src/scene/**`, `src/rig/**`, `tests/**`, `scripts/**`, the committed lists the strict build reads |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Done when". This piece is the first checkpoint: the levels, the wires and the look, changed side by side, running end to end on the epic branch.

## Definition of Done

- Everything below is shown on this piece's own branch, at the commit put up for review: cut from the epic head with every piece before it merged, and carrying this piece's repairs. From a clean checkout of that commit, `node scripts/check-rig.mjs --strict` finds the registry and the parts list the same.
- Both frame sets are rendered cold, twice, and are the same both times. The render is staged and installed as `docs/technical-designs/frames.yml`, `installing-a-staged-render`, describes, and the catalog it installs is the one every check below reads.
- **The two builds** are made by the one command piece 08 provides, from that commit and that catalog, and it exits zero. The strict site build resolves every destination in each set, with every callout seen and every stand-in on its list, and `check-frames` and `check-dist` pass on it. The inspection build carries the proof's routes and is not given to `check-dist`. Its inspection page shows the commit, and the reply gives that commit beside the strict build's.
- `/proof/assembled/?bench=1` completes on the inspection build, with and without the part index, and reports what it submits. This is where the first milestone's seventh condition is read: the strict build holds no proof route to run it on.
- The check from piece 02 passes with no case waiting in any level and the inventory as piece 01's document has it. `pnpm test:scene:clearance` passes.
- The site suite passes in Chromium here.
- What the pieces broke between them is put right here, each fix named with the two pieces it lay between.
- A gallery, on the public assets address, of every one of the 84 views as rendered at that same commit, repairs included, beside its picture from the first milestone, marking which changed. The 24 views of the workspace container's steps stand beside its approved drawings instead, which `design/briefs/cabin.md` links, or alone where a phone's step was not drawn. The first milestone's pictures are those rendered at the accepted commit `3b452c5`, rendered again from it if they are not to hand and checked against the hashes its evidence recorded.
- The inspection build of that commit is served for the design lead's look before this piece is accepted. After it merges, the inspection build of the merged epic head is served for the operator, and the reply gives each address to the orchestrator. If a repair is made after the gallery or the builds, they are made again from the new commit.
- Judged by the design lead, from the gallery: each changed view is better or no worse; the faint band on the phone's bench and the step 5 leader on the credentials wire, both left for this checkpoint, are named as gone or as still there.

## Constraints

- This piece repairs. A fix that is more than a repair between two pieces goes back to the piece it belongs to, with what was found.
- No part is finished beyond what it has.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- The repository is public: the gallery and the pull request carry no internal address. The served build's address goes to the orchestrator and not into the pull request.
- A local development server may be running. Do not restart it.
- A render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

The committed lists the strict build reads, where a view's change moves a part on or off one.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `the-first-milestone`: the seven conditions, which still have to hold.
- `docs/technical-designs/frames.yml`, `installing-a-staged-render`, and where it says what the checks read.
- `docs/technical-designs/content-and-pages.yml`, `build-and-deploy`, and the head of `scripts/build.mjs`: what a strict build is, and how an inspection build is made after piece 08.
- The pull requests of pieces 03 to 11: what each changed and what each left.

Background:

- The first epic's two assembly pieces and their pull requests: how the scene was first brought together and every destination resolved.
- The first milestone's check and its results: the accepted commit, and the hashes of its 70 pictures.
- The `public-assets` skill: where a gallery goes.

## Coordination

After every other piece but 13 and 14: the level pieces, the wires, and pieces 07 to 11. Alone: no other piece is open while this one runs, since it may repair any of their files.

## Prerequisites

- A stable address to serve the inspection build from, which the orchestrator provides.

## Review

GPT-6.2 Sol at `xhigh`. The design lead on the gallery. Merged into the epic branch on acceptance. If the design lead's read finds a tag whose name has to change, piece 13 runs.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A destination does not resolve after two pieces' changes | It, named, with the two pieces and the view | Every other destination |
| A case is still waiting | It, named, with the piece that owns it | Everything else; the checkpoint is not passed until it is closed |

Come back before finishing only if the scene cannot be assembled at all.
