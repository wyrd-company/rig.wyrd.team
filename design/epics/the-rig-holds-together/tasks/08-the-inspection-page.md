# 08 · The inspection page: its build, every view, and the pace

| | |
|---|---|
| Executor | GPT-6.2 Astra, `medium` |
| Complexity | normal |
| Risk | low |
| Depends on | 01 |
| May write | `src/scene/checkpoint.js`, `src/scene/camera.js`, `src/pages/proof/assembled/index.astro`, `tests/scene/checkpoint.test.mjs`, one new file under `src/scene/` that holds the pace's values and nothing else, `scripts/build.mjs`, and a test of the inspection build under `tests/` |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "Motion", and its acceptance. The inspection page is where the operator walks the live scene. Today it reaches the ten stops, Xolotl, the Events wire, the opened cabin and the manifest, and every move takes the same time. A build that carries it cannot be made by a command that succeeds: `node scripts/build.mjs --with proof` writes the pages and then fails, because the check of the built site rejects the proof's routes by design. This piece gives the inspection page a build of its own, makes the page reach every view, makes a flight's time follow its distance, and gives the operator controls to set the pace.

## Definition of Done

- One command makes two builds from the checkout and its installed frames, into two directories, and exits zero only when both of these hold. First, the strict build, exactly as `node scripts/build.mjs` makes and checks it today, passes every one of its checks, `check-dist` among them. Second, the inspection build, the site with the proof's routes, is written by the same Astro build that `--with proof` runs.
- The inspection build's output is not given to `check-dist`, in whole or in part: not its pages under `/proof/`, and not its copies of the site's own pages. What is held of it is three things, each by a test: it carries the same commit as the strict build made beside it; `/proof/assembled/` loads in it and lists its views; and `/proof/assembled/?bench=1` completes in it.
- A broken link in one of the site's own pages makes the command fail, through the strict build. Shown by a test that breaks one.
- An inspection build cannot be taken for a site to ship: `check-dist` run on its output still exits non-zero, with or without `--deploy`. `scripts/check-dist.mjs` is not changed by this piece, and neither is what `node scripts/build.mjs` with no `--with` does. Shown by a test.
- The first milestone's seventh condition can be read from an inspection build, since the benchmark completes in one.
- The inspection page offers every view the frame set for its size has: at the desk's size the 40 desk views, with all six wires, the cabin's five steps, the five legs' and the five racks' close views and each landmark's. The list is read from the scene's own views and not typed. Shown by a test that fails when a view is added to the scene and not offered.
- On the page a flight between two places behaves as `docs/features/moving-between-places.yml` says after piece 01: its time follows its distance between the two limits, with the easing `DESIGN.md` names.
- A move that is interrupted, and a move that is retraced, behave as that document says. Shown by a test for each.
- The page has controls for the shortest time, the longest time and the easing. A change takes effect on the next move.
- The page shows the chosen values as one line that can be copied, and opens with the same values when that line is given back in its address.
- The pace's values are in one file that holds nothing else, and the page's own values are read from it. Changing them needs no other change. Shown by a test. As this piece leaves it, the file holds the document's starting values.
- The page shows the commit it was built from.
- Under `prefers-reduced-motion: reduce` the camera still cuts between places.
- The benchmark at `?bench=1` and `?bench=matrix` moves at the pace it had, so its readings stay comparable with those recorded. Shown by a test.
- Judged by the design lead on a served inspection build of this piece's own branch: workbench to rigging and legs to cabins are easy to follow, a short move does not drag, and every view on the list opens.

## Constraints

- The inspection page and its build only. The site's pages still ship their frames, and the strict build's checks are not loosened.
- No mode of `check-dist` that validates part of an inspection build. The proof's pages already carry what that check rejects, by design and beyond the route rule: links among the proof's own pages, a link from a tool's plate to a source `src/content/rig/links.yml` does not mark public, and the whole frames directory, whose index files are not on the table of what a build may hold. Telling the proof's files from the site's among the hashed scripts and frames would take a second validator. The site's own pages are judged where they ship from, in the strict build.
- The climb in the site has no duration of its own: it follows the scroll. This piece is about flights between places a visitor chooses.
- The serialized motion of the Rig's own parts keeps its three conditions from the first epic: a response starts at once, only the latest destination is pursued, and a retrace is quicker than the motion.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.

## Artifact Impact

The new values file, and how an inspection build is made, said at the head of `scripts/build.mjs` where the strict build is described.

## Context

Read first:

- `docs/features/moving-between-places.yml`: a flight's time, its starting limits, interruption and retracing.
- `DESIGN.md`, "Motion & Micro-interaction": the `flight` entry and what a flight is.
- `src/scene/checkpoint.js` and `src/pages/proof/assembled/index.astro`: the page's moves, which all take the same time, and its list of views.
- `scripts/build.mjs` and `scripts/check-dist.mjs`: the build's steps, and each thing the check of the built site rejects. With `--with proof` the build copies the whole frames directory and the proof's pages into its output and then runs `check-dist`, which fails on them. The second is read here and not written.
- `docs/technical-designs/content-and-pages.yml`, `build-and-deploy`: what a strict build is and what it may contain.

Background:

- `src/scene/motion-paths.js`: the paths the Rig's own parts move along, which this piece does not change.
- `src/scene/views/close-views.ts`: the table of close views in each set.

## Coordination

Beside pieces 02 and 06. Pieces 09 and 11 follow it in `src/scene/checkpoint.js` and its test, one at a time.

## Prerequisites

- An address to serve an inspection build from, which the orchestrator provides. Before this piece is accepted, the build served is of this piece's own branch, rebased onto the epic head, for the design lead's look. After it merges, the build served is of the merged epic head, for the operator's.

## Review

GPT-6.2 Sol at `high`. The design lead on the served page. Merged into the epic branch on acceptance, with the starting values.

After it merges, the operator is given the served page and asked for the line of values that feels right. The design lead owns what follows from the answer, whenever it arrives: one pull request that changes the values file, `DESIGN.md` and the feature document together, reviewed by GPT-6.2 Sol at `high`. The cutoff is the start of piece 14, when the epic head that checkpoint reads is fixed. An answer before then goes into the epic branch, merged before piece 14 starts, and piece 14 checks the page against it. An answer after then, whether piece 14 is under way, waiting on the operator or done, does not go into the epic branch: it goes to the default branch as a pull request of its own once the epic has merged, so the evidence of piece 14 always matches the head it was made from. Until then the starting values stand, nothing waits, and the operator can still try any pace on the served page, which opens with the values given in its address.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A flight's distance cannot be told for a pair of places | Those pairs at the longest time, named | Every other pair |
| A view of the frame set cannot be drawn live | That view, named on the page as not available, with why | Every other view |
| The two builds cannot be made by one command without changing `check-dist` | The two builds as two commands, the strict one unchanged, with what stood in the way | Everything else; the checkpoint pieces then run both |

Come back before finishing only if the benchmark's pace cannot be kept apart from the page's.
