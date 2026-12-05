# Epic: the scene from the parts list

This is the plan for the first milestone of the build of rig.wyrd.team, written from the epic and task templates. Nothing in it is on a board, raised as an issue or dispatched: the operator approves it first. On approval the issue in `issue.md` is raised, a board is created for the epic, and each file under `tasks/` becomes a task on it, unchanged.

## Goal

`issue.md`, to be raised as an issue on `wyrd-company/rig.wyrd.team` on approval. In one line: the Rig's 3D scene is made from the parts list, and both sets of frames are rendered from it, so that every address of the site has a picture with its thing marked in it.

## Bar

`docs/technical-designs/the-scene.yml`, `the-first-milestone`: seven conditions, each a check that passes or a committed list. The milestone finishes no part, so the finish bar the operator set (Signal Moth) is held one way only here: nothing the proof already brought to that bar gets worse. The opened cabin's five steps and Xolotl are compared with their accepted pictures.

## Pattern

**Project**, with one fan-out. The way is known, since three spikes and three independent reviews settled the design, and the pieces have dependencies that can be named now, which is what a project needs. It is not a map-reduce in the planning sense, because the pieces are not uniform: a contract, four levels, the wires, the cameras, the renderer and the site's side each need different knowledge. The four levels are the one place where uniform, independent chunks exist, and they run side by side.

The operator's way of working holds throughout: specialists do the pieces, the design lead reviews each against the design and combines them.

Two checkpoints, where branches come together:

- `10-the-scene-assembled`: the contract, four levels, the wires, the cameras, the renderer and the site's side, running end to end.
- `13-the-milestone-checked`: the seven conditions, read independently.

At most five children at once: the four levels and the wires, or the wires, the cameras, the renderer and the site's side. The limit is the design lead's attention at review, not the files, which do not overlap.

The graph, bottom up:

```text
01 the scene's contract, proven on one slice
├── 02 legs, keel and horizon ─┐
├── 03 cabins ─────────────────┤
├── 04 workbench ──────────────┤
├── 05 rigging ────────────────┤
├── 06 wires as cables ────────┼── 10 the scene assembled ── 11 every destination resolves ── 13 the milestone checked
├── 07 views and cameras ──────┤                                   │
├── 08 the renderer and records┤                                   └── 12 callout changes in the copy (only if 11 asks)
└── 09 marks by step, in the site ┘
```

## Target branch

`epic/scene-from-the-parts-list`, cut from `docs/stack-foundation`. Each child integrates into it by pull request. The design branch is not yet pushed; see "Before work starts".

## Authority

To be delegated by the operator at approval. The plan assumes: the orchestrator may merge a reviewed child into the epic branch. It assumes nothing about merging the epic into the default branch, or publishing, which this milestone does not include.

## Acceptance

Three readings of the combined result, in `13-the-milestone-checked`:

1. The seven conditions, each by its check, on the merged epic branch.
2. An independent review by GPT-6.2 Sol of the result against `the-first-milestone`.
3. The design lead looks at all 70 pictures, and the operator at the site from frames on a stable address, at desk and phone size. His is the acceptance that closes the milestone.

## The pieces

| # | Piece | Who | Depends on | Done when |
|---|---|---|---|---|
| 01 | The scene's contract, proven on one slice | GPT-6.2 Astra, xhigh | none | One leg with its pods, one wire and one view are drawn from the parts list in the proof's look; a new pod in a fixture list appears with no other change; the registry check reports every level |
| 02 | Legs, keel and horizon | GPT-6.2 Astra, high | 01 | All 34 parts of level 01 and the horizon are registered and placed; Xolotl and leg 02 are not worse than accepted |
| 03 | Cabins | GPT-6.2 Astra, xhigh | 01 | All 49 parts of level 02 are registered; the opened cabin's five steps are not worse than accepted; its six wire fittings exist |
| 04 | Workbench | GPT-6.2 Astra, high | 01 | All 59 parts of level 03 are registered, each tool on its rack by rule |
| 05 | Rigging | GPT-6.2 Astra, high | 01 | All 31 parts of level 04 are registered, landings up the mast, lanterns on their lines |
| 06 | Wires as cables and steps | GPT-6.2 Astra, high | 01 | Six routes as unjoined cables with every step at a fitting; telemetry's loose end is loose; the content check binds routes to the words |
| 07 | Views and cameras | GPT-6.2 Astra, high | 01 | 40 desk and 30 phone views exist, with the table of close views exported |
| 08 | The renderer and its records | GPT-6.2 Astra, high | 01 | Both sets render from the new scene with the pinned tools, twice the same; a wire's shot records its fittings by step |
| 09 | Marks by step, in the site | Opus 5.5, high | none | `shotFor` marks a wire by step and reads close views from the scene; pages, stage and suite follow, proven on a fixture record |
| 10 | Checkpoint: the scene assembled | GPT-6.2 Astra, xhigh | 02 to 09 | The registry and the parts list are the same; both sets render; the benchmark runs on the new scene and reports what it submits |
| 11 | Every destination resolves | GPT-6.2 Astra, xhigh | 10 | The strict build passes: 218 of 218 in each set, every callout seen, every stand-in on its list; the draft build and its list are gone |
| 12 | Callout changes in the copy | Gemini 4 Neon, medium | 11, only if it asks | Each place whose callout was changed has its new callout's words, from the notes |
| 13 | Checkpoint: the milestone checked | Opus 5.5, high; review by GPT-6.2 Sol, xhigh | 11, 12 | The seven conditions each pass their check on the merged branch; the suites pass in three browsers; nothing accepted got worse |

Why each executor:

- **GPT-6.2 Astra** built the proof, its look, its renderer and its benchmark, and every 3D piece here carries that work into a new shape. `xhigh` where a piece sets the contract others build on, carries a part already at the finish bar, or decides cameras; `high` where it registers parts by rule.
- **Opus 5.5** built the navigator, `shotFor` and the site's suite. Piece 09 continues that code. It also runs the last checkpoint, which is suites, a sandbox and a search of the built site, not 3D.
- **Gemini 4 Neon** wrote the copy and its voice. Piece 12 is a handful of callouts at most.
- **GPT-6.2 Sol** has reviewed the design three times and is the independent reader of each child and of the milestone.
- **Fable 5.2**, the design lead, executes nothing. It reviews every piece against the design, and judges the pictures.

## Review

Every child is reviewed before it merges into the epic branch: by GPT-6.2 Sol, at `xhigh` for pieces 01, 03, 10 and 11 and `high` for the rest, and by the design lead for the claims only judgement settles, which each task names. Piece 01 is reviewed and merged before any other piece starts, because eight pieces build on it.

## What is left out, and where it goes

| Left out | Goes to |
|---|---|
| One feature document for each view | The design lead, after piece 10's checkpoint and what the operator says there of the layout, the views and the climb. No piece of this milestone waits on them |
| The phone's scroll-driven climb, fetching ahead by scroll, the design's fonts, and the three things the visit measurement owes | The next milestone, "the phone's climb" |
| The finished look of the pages, to `DESIGN.md` | A milestone of its own, with the phone's tag placement from the feature documents |
| The finish of any part beyond what the proof has | Part by part, against the shares of 350,000 source triangles, which are working limits: the Radeon 610M's readings gave no reason to cut them, and the finished scene verifies them. As each level is finished the operator is asked to critique its look, and the Radeon 610M is read again |
| The live scene mounted in the site's pages, and the proof retired | A milestone after the exception for the Rig's element is decided |
| Accepted frames, their lock and store, and a deployment | The publication milestone, after the host and the store are decided |
| The older ink line, the proof's `ink=original` | Nowhere. The scene draws the contour line only; the switch stays in the proof, unchecked, until the proof is retired |
| What each of 155 parts speaks to | With the pages' look, where the links onward are shown |

## Where the operator's open items change the plan

None of them changes this milestone's pieces. Each changes something after it, and the milestone is shaped so that neither answer needs a piece redone.

| Open item | If it comes back one way | If the other | What this milestone does so that either is cheap |
|---|---|---|---|
| The reading on the weaker machine | The readings on the benchmark's copies are in and give no reason to cut 350,000 source triangles; the shares by level stand as working limits. The assembled scene, read at piece 10, holds too | The assembled or the finished scene does not hold, since it fills more of the frame than the copies did: the buffer's cap is lowered first, then the shares | Piece 10 reports what the registry submits and runs the benchmark on the new scene; the operator then runs one matrix with the index on the Radeon 610M. That reading is a baseline, on default bodies. The look is verified as levels are finished |
| His critique of the layout, the views and the climb, asked at piece 10 | The cameras stand | Cameras move, or a place names different parts | Cameras live in one module (07), and piece 11 is a loop that can be run again: move a view, render, check. A later change is another turn of that loop |
| The exception for the Rig's element | Yes: the next milestone mounts the live stage in the existing element | No: a React island mounts the same stage | Piece 01 forbids the scene from importing the element, the tour or the navigator, and a check holds it to that. Only the mounting piece differs |
| The phone check | 780-pixel pictures are sharp enough | A larger rendition is needed | A picture's width is already part of its name; a second rendition is a renderer setting |
| Host, frame store, which repositories may be linked | No effect on this milestone, which publishes nothing | | |

## Risks to the plan

| Risk | What is done about it |
|---|---|
| The contract in piece 01 is wrong, and eight pieces are built on it | Piece 01 proves the contract on a slice that goes all the way through, a leg, its pods, a wire and a view, and is reviewed and merged before anything else starts |
| Pieces that run side by side change the same files | Each level, the wires and the views own a folder. The registry finds them without a shared index. Only pieces 10 and 11 write the committed lists |
| Carrying the look into a new shape changes pictures already accepted | Pieces 02 and 03 compare Xolotl, leg 02 and the cabin's five steps with their accepted pictures, and the design lead judges any difference |
| Piece 11 does not converge: some parts are never seen in a phone's picture | The design allows a stand-in that is listed. The design lead judges whether each one left is a small part a visitor would accept on its carrier |
| Astra and Sol are different models from one provider | The operator's roster names Sol as the independent reviewer. The workspace's dispatch rule prefers another provider for review. Opus 5.5 can review pieces 01, 10 and 11 in addition; it is the operator's choice |
| The design lead's review is a queue: thirteen pieces, limited weekly use | Its review is of pictures and lists, not code; Sol reads the code. Piece 01 and the two checkpoints get the full read |
| Every render takes minutes on a software renderer, and piece 11 iterates | Expected. A render time is a number to report and never a reason to stop |
| The design branch is local and unpushed, so nothing can be reviewed as a pull request | Settled before work starts, below |

## When the operator is asked

Nothing but the approval in the last section is asked of him now. He asked to be told when to critique the model, the proof being a test rig; until then the accepted frames of the cabin and Xolotl in `design/proof/accepted/` are the working standard, and the design lead judges against them.

| When | Piece or stage | He is asked for | What he is given | What it gates |
|---|---|---|---|---|
| The scene is first assembled | 10 | What he makes of the layout, the views and how the climb moves; and one run of `?bench=matrix&index=1` on the Radeon 610M | An address serving a production build of the assembled scene, and the 70 pictures | Nothing in this milestone; see below |
| The milestone is checked | 13 | His acceptance of the milestone, which is his approval of its pull request; and the phone check | The site from frames on a stable address, at desk and phone size | The milestone's close; the phone check gates the plan for the phone's climb |
| Each level is finished | The finishing milestone, after this one | The look of that level against the bar | That level's views, beside the accepted frames | That level's acceptance |
| Before the live scene is mounted in the site's pages | The milestone after the exception is decided | Whether the Rig's element may be a plain custom element | The recommendation in the design map | That milestone's first piece |
| Before publication | The publication milestone | The host, where accepted frames are kept, and which source repositories may be linked | The recommendations in the design map | A deployment |

Piece 11 does not wait for what he says at piece 10. If it arrives while 11 runs, 11 takes it; if after, moving a view is another turn of the same loop.

## Before work starts

One thing waits: the operator's approval of this plan. The work is paused there. With it he answers three questions:

1. **May `docs/stack-foundation` be pushed and its pull request opened,** or is the epic branch cut from it as it stands? Nothing has been pushed, at his instruction, and children cannot be reviewed as pull requests until it is.
2. **What may the orchestrator merge?**
3. **Is Opus 5.5 a second reader on pieces 01, 10 and 11,** beside Sol? Recommendation: yes, on those three, which carry the most risk.
