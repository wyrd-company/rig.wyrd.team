# Epic: the parts finished

This is the plan for stage 3 of rig.wyrd.team, after the Rig holds together. It is written as the two epics before it were. Nothing here is on a board or dispatched: the orchestrator builds the board from this plan.

## Goal

`issue.md`, to be raised as an issue on `wyrd-company/rig.wyrd.team`. In one line: every part of the Rig is finished to the bar the workspace container and Xolotl already meet, judged from the nearest view the site gives of it.

## Bar

Four things, each a check or a judgement that is named:

1. **Every part meets the six checks** of `DESIGN.md`, "A part is finished when", at its nearest view in each frame set. Piece 02's table measures what can be measured, and the design lead scores the rest, part by part.
2. **The operator accepts each level's look**, in the second of two sittings.
3. **The finished scene holds the frame-time limits** on the Radeon 610M: 20 ms mean and 33.4 ms at the 95th percentile, in every phase, with the buffer at its cap. This is the second reading `docs/technical-designs/the-scene.yml` says is owed.
4. **Nothing accepted gets worse**: the container and Xolotl beside their accepted pictures, and every check of the last two epics.

## How much there is to do

Measured on the assembled scene at `b23a6c6`, the head this plan was written from. It decides the size of each piece, so that effort goes where a visitor can see it.

| Level | Triangles today | Its share | Left to spend |
|---|---|---|---|
| Legs and keel | 55,192 | 90,000 | 34,808 |
| Cabins | 84,997 | 120,000 | 35,003 |
| Workbench | 7,856 | 80,000 | 72,144 |
| Rigging | 10,684 | 40,000 | 29,316 |
| Horizon and plain | 1,120 | 20,000 | 18,880 |
| **The Rig** | **159,849** | **350,000** | **190,151** |

How large a part is ever drawn, in the held views of the desk's pictures, which are 1920 by 1200. The figure is the side of a square of the same area as the box around the part, in pixels:

| Parts | Largest size in any view | What it means |
|---|---|---|
| The crane, Wyrwood, the Beholder, the Seek light, the Boat, the Deck horn, the five legs, the five racks, the bench deck, the cabin rack, the overlay deck, the hull, the ring pipe, the mast | 820 to 1,470 | Large enough to be the whole picture. Most of the work is here |
| The landings, a cabin on the rack | 400 to 750 | Large. The work is in what stands on them |
| Pods, the vault, the hoists, the pennants, the locker, the tools | 85 to 410 | Read by outline and by two or three details each |
| Figures, lanterns, the feet, owner marks | 24 to 195 | Read by outline alone |
| The `gh` extensions, the horizon lights | 14 to 65 | A shape and a colour. Detail here cannot be seen |

Only 37 of the 177 parts are ever drawn at 480 pixels or more, which is what a tenth of the frame comes to. The check against large bare faces can fail on those alone. Eleven of the 37 are lines, rings or already finished, which leaves 26 to work on. For the other 140 the check says nothing, so piece 01 says in words what finished means for a part that is always small.

These sizes are of held views at rest, from the first copy of each part. They are for planning; piece 02's table replaces them.

## Pattern

**Project**, with one thing added: **a sample of each level before the rest of it.** The way is known, since the container and Xolotl were finished by the same method. What is not known is whether the operator likes how it looks on a tree, a crane, a figure or a rack of tools. So each level finishes one representative part first, the operator sees all five samples in one sitting, and only then is the rest built. A wrong direction costs five parts and not a hundred and seventy.

Three things are shaped by what the last epic taught:

- **The design comes first, as its own piece.** Piece 01 says what each part's body is before anyone models it.
- **A shared check is its own piece.** Piece 02 makes "nearest view" and "a tenth of the frame" things a script prints, so reviewers do not argue about them.
- **The pictures are locked at the checkpoints only.** `frames.lock.json` holds a hash of every file of the scene, so five levels built side by side would each make the others' lock stale on every merge. The rule is under "Files more than one piece writes".

Three checkpoints, where branches come together: `08-the-samples-together`, `13-the-finished-rig-assembled` and `14-the-finish-checked`.

The graph:

```text
01 the finish briefs ─┬─ 03 legs: a sample ─────┐                      ┌─ 09 the rest of the legs ────┐
                      ├─ 04 workbench: a sample ┤                      ├─ 10 the rest of the bench ───┤
                      ├─ 05 rigging: a sample ──┼─ 08 the samples ─────┼─ 11 the rest of the rigging ─┼─ 13 the finished ── 14 the finish ── the operator's
                      ├─ 06 cabins: a sample ───┤    together          ├─ 12 the rest of the cabins ──┤    Rig assembled     checked          second sitting
                      └─ 07 horizon and plain ──┘    │                 │                              │                                        │
02 the finish table ─────────────────────────────────┘                 │                              │                      15 what the operator
                                                     the operator's ───┘                                                        sends back (only if any)
                                                     first sitting
```

The order of work:

1. Pieces 01 and 02 together. Neither waits for the other. Piece 01 is five briefs, one per level, and each is delivered when it is ready.
2. Pieces 03, 04, 05, 06 and 07 side by side, each once its own level's brief has merged. They write different folders. Each is reviewed with piece 02's table, so none is accepted before 02 has merged.
3. Piece 08, once all five have merged. It ends in the operator's first sitting.
4. Pieces 09, 10, 11 and 12 side by side. A level starts when the operator has answered for that level; it does not wait for the other answers.
5. Piece 13 alone, then 14 alone, then the second sitting. Piece 15 only if the operator sends something back.

How many at once: up to five. They share one queue for builds, renders and browsers, so if a piece waits longer in that queue than it works, run fewer.

## Beside stage 4

This epic and `design/epics/the-live-rig-in-the-pages/` can run at the same time. This one writes the bodies, under `src/scene/levels/`, and the plain. That one writes the site's side, `src/rig/`, and takes the live behaviour out of the inspection page. Neither writes the other's files, with the three exceptions listed in "Files more than one piece writes". That epic adds no camera, so no part's nearest view changes under this one. Whichever epic closes second merges the default branch into itself and renders both frame sets again before its last checkpoint.

## Target branch

`epic/the-parts-finished`, cut from the default branch once the Rig holds together has merged there. Each child integrates into it by pull request. Pieces 01 and 02 may start from the head of `epic/the-rig-holds-together` before that merge, since neither changes a body.

## Authority

As in the epics before it, unless the operator says otherwise: the orchestrator may merge a reviewed child into the epic branch. Merging the epic into the default branch is the operator's. This epic publishes nothing.

## Acceptance

1. The bar's four items, each by its check, on the merged epic branch, in piece 14.
2. An independent reading of the result against `issue.md`, by a reviewer that built none of it.
3. The operator's second sitting, level by level. It closes the epic. A level the operator does not accept does not hold back their answer on the others.

## The pieces

| # | Piece | Executor | Reviewer | Depends on | Done when |
|---|---|---|---|---|---|
| 01 | The finish briefs, one per level | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | none | `design/briefs/finish-legs-and-keel.md`, `finish-cabins.md`, `finish-workbench.md`, `finish-rigging.md` and `finish-horizon.md` name every part of the level: its nearest view in each set, what is bare on it today, the body it gets, and its allowance of triangles. The locker, the board at Own, the chart table and each kind of figure are drawn. What finished means for a part that is always small is written |
| 02 | The finish table | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | none | One command prints, for every part and each set: its nearest view, its size there, its largest unbroken flat face as a share of the frame, the largest step of a curve's outline in pixels, and its triangles against its allowance. It is right on the container and Xolotl, which pass, and on the crane, which does not |
| 03 | Legs and keel: a sample | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01's brief, 02 for review | Leg 03 with its tank and its foot is finished |
| 04 | Workbench: a sample | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01's brief, 02 for review | The workspace commands' rack with its tools, and the vendor script's hoist, are finished |
| 05 | Rigging: a sample | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01's brief, 02 for review | The landing at Own with its board and its lanterns is finished, and every kind of figure, wherever it stands |
| 06 | Cabins: a sample | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01's brief, 02 for review | Wyrwood, from its roots to its crown, and one cabin on the rack are finished |
| 07 | The horizon, the plain and the night | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01's brief, 02 for review | The whole level is finished, since it is small: the lights, the ground and what stands far off on it, the sky, and the unfocused wash by day and at night |
| 08 | Checkpoint: the samples together | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 02 to 07 | Both frame sets are rendered and locked; both builds are made; the gallery of the first sitting is up; the Radeon 610M has read the scene, the container's step 11 first |
| 09 | The rest of the legs and keel | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the operator's answer for this level | Every part of the level passes the table and the design lead's score |
| 10 | The rest of the workbench | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the operator's answer for this level | As 09. No tool stands over its own painted name |
| 11 | The rest of the rigging | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the operator's answer for this level | As 09. The locker, the chart table and the masthead light have bodies of their own |
| 12 | The rest of the cabins | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 08, the operator's answer for this level | As 09. The container's twelve steps are no worse than their accepted pictures with the finished crane, rack and deck behind them |
| 13 | Checkpoint: the finished Rig assembled | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 09 to 12 | Both sets render from the merged scene; the strict build passes; every view is shown beside its picture from the last epic; the finish table has no part short |
| 14 | Checkpoint: the finish checked | Claude Opus 5.6, `high` | Claude Opus 5.6, `xhigh` | 13 | The bar's four items each pass, the second by the operator's sitting |
| 15 | What the operator sends back | As the level's piece | As the level's piece | 14, only if anything is | Each point is closed in the level it belongs to, both sets are rendered again, and the checks of 14 it touches are run again |

The order inside piece 12: the crane, then the rack and the deck, then the other cabins. The crane matters most, and the cabins are the first to lose detail if frame time runs short.

Why these executors and reviewers:

- **Claude Opus 5.6 throughout**, at the operator's word. `xhigh` where the piece rests on judgement of pictures or brings branches together: figures and a tree are the hardest things here to make well from code, and piece 12 surrounds the one thing that has no frame time to spare. `high` for the rest.
- **A reviewer is always a fresh thread that built none of it.** Its brief gives the issue, the level's brief, the table and the pull request, and not the executor's opinion of the result.
- **The design lead reviews every picture** against piece 01's briefs, as before, and is not the reviewer in the table.
- **What is lost** is a reader from another provider: one model reviewing its own kind can share its blind spots. The table answers part of that, since it measures. When another provider's allowance returns, piece 14's reviewer is the first place to use it, then piece 13's. Neither waits for it.

## Where the operator looks

Two sittings, each one page and one served build. The gallery shows each picture before and after, in the order of the climb, with the question under it. The inspection build is there to turn a thing round. Each level's answer stands by itself.

**The first sitting, after piece 08: the direction.** Five samples, one question each, with what the design lead recommends. The question under all five is the same: does this belong beside the container?

| Level | Look at | The question | Recommended |
|---|---|---|---|
| Legs and keel | Leg 03's own view, beside leg 02's | Is this the amount of machine you want on a leg, or should it be plainer so that the pods stand out? | As built: fixings and seams on the leg, the detail on the pods |
| Cabins | Wyrwood's own view, and the cabins stop | Is it a tree that carries secrets, or does it look like plumbing? | A real tree, bark and all, with fittings only where a root enters something |
| Workbench | The workspace commands' rack | Is each tool different enough, given that its name does the naming? | Different outlines and two or three details each; no scale model of each program |
| Rigging | Own, and each kind of figure | Can you tell who each figure is? Is the board the right kind of board? | A coat, a visor, and a reviewer marked apart; a board with cards and no readable text |
| Horizon and plain | The ground stop by day and at night | Is the plain as empty as you want it? | Quiet: it is there to set off the Rig |

**The second sitting, after piece 14's checks: acceptance.** Level by level, in the order of the climb: each level's stop, then its close views, with the finish table's line for each part beside them. For each level the operator says accepted, or what is still wrong. The same sitting holds a look at the stills at phone size.

What waits for the operator and what does not: after the first sitting's page is sent, piece 13's and 14's scripts can be prepared, and a level that has its answer starts. If no answer has come for a level, its parts that do not depend on the question go on: the hull and feet, the deck, the crane and the ladder.

## Files more than one piece writes

| File | Pieces | Rule |
|---|---|---|
| `src/scene/levels/<level>/` | That level's pieces only | One level, one writer at a time |
| `src/proof/primitives.js`, `src/proof/finish.js`, `src/proof/engraving.js`, `src/scene/batches.js`, `src/scene/defaults.js` | None by default | A shape a level needs goes in that level's folder. A shape two levels need is named in 01's briefs and added by the first of the two to start, as a new file of its own |
| `src/scene/scenery.js`, and the look's shaders | 07 | 07 alone, until 13 |
| `src/scene/views/cameras.scene.js` | None | Cameras stay as they were accepted. A part that cannot be finished for its camera goes back to the design lead |
| `frames.lock.json` | 08, 13, 15 | A level's piece renders both sets on its own branch, with the epic head merged in, and proves the strict build and the callouts from them. It does not commit the lock. Between checkpoints the epic branch's lock is stale, and its strict build is expected to say so |
| `tests/scene/solid-inventory.js` | 03 to 07, 09 to 12 | Each level writes its own rows. A new body that comes near another gets a case |
| `src/scene/stage.js`, `src/scene/camera.js`, `src/scene/motion-paths.js` | None here | They are stage 4's while it runs. If piece 07 needs a change to `stage.js` for the night, the two orchestrators agree who makes it, once |
| Anything | 13, 15 | Alone, after everything before it has merged |

## Triangles and frame time

- **A level's share is its limit.** A level that needs more asks the design lead, who may move allowance from another level. The total does not move. The workbench is the likely giver and the cabins the likely taker: a tree, a crane, a rack and its cabins have 35,000 between them.
- **The container at step 11 has no frame time to spare.** The last epic's final reading, at `b23a6c6` with the buffer at its cap of 6 megapixels and the part index drawn, is 20.0 ms mean and 33.4 ms at the 95th percentile over all frames, against limits of 20 and 33.4. Read apart, the frames that do not draw the index are at 20.3 ms, over the mean by 0.3. Every phase at 4 megapixels holds 16.7 ms. So this epic plans on a lower cap, and does not hope to avoid one: piece 08 reads the samples at 6, 5 and 4 megapixels, step 11 first, and the cap becomes the largest of the three that holds with room for what piece 12 will add. The change of cap is made in piece 08, and the design lead judges its sharpness on a large window. No level's detail is cut to keep 6.
- **If a reading is over**, the order is fixed by `docs/technical-designs/the-scene.yml`: the drawing buffer's cap is lowered first, and 4 megapixels held in the last reading. Then detail comes off the parts that are always small. No rule of the look is changed.

## Review

- **A level's piece is reviewed on the assembled scene**, with the epic head merged in.
- **Two fix rounds on one rule, then the rule goes back to the design lead.** A third round means the brief is wrong.
- **What the reviewer checks:** the table for every part the piece names, the solids and joints, the callouts seen, the triangles, and the code. **What the design lead checks:** the pictures, at full size, beside the accepted container.
- **A finished part is not reopened by a later piece** unless a check fails on it or the operator sends it back.

## What this needs from the last checkpoint

Neither stops the plan or pieces 01 and 02. Both are asked of checkpoint 14 of the Rig holds together:

| Needed | For | If it differs from what is expected |
|---|---|---|
| The Radeon 610M's reading of the merged scene, the container's step 11 above all | The room the cabins have, in pieces 06 and 12 | It came on 2026-12-24: step 11 is at its limits over all frames, and 0.3 ms over the mean for frames that do not draw the index. The cap is lowered in piece 08, as "Triangles and frame time" says |
| Its table of the critique, and anything the operator says at acceptance | Piece 01, which should not finish a part whose place or shape is about to change | A point about a part's look joins that level's brief. A point about a place, a joint or a camera is closed in the old epic first |

## Where each follow-up goes

| Follow-up | Goes to |
|---|---|
| Bodies for the Kaizen locker and the board at Own | 05 for the board, 11 for the locker |
| The two stand-ins a phone's picture still uses for small parts | 09 to 12, by the level the part is on. The list is empty at 13, or says why not |
| The unfocused wash on sky and on sand, and at night | 07 |
| Tools that stand over their painted names | 10 |
| The Deck horn's blank bell in Own's phone picture | 10 |
| Two small stray marks the canopy leaves on the phone's Workbench picture | Judged again at 13. They may stay |

## What is left out, and where it goes

| Left out | Goes to | Why |
|---|---|---|
| The live scene in the site's pages | `design/epics/the-live-rig-in-the-pages/` | Finishing a part does not touch how the scene is mounted |
| How night falls, and the walk | The same | This epic makes the night look right. That one makes it happen |
| New views, or a camera moved for a finished part | Nowhere | The accepted views decide what finished means. Moving them would move the bar |
| Readable names on small parts | Nowhere | `DESIGN.md`: lettering is readable or absent, and names are the callouts' job |
| A model of what each of the forty tools does | Nowhere | `docs/risks/tools-do-not-read-as-parts.yml` settled it: the name identifies a tool, and its outline makes it countable |

## Risks to the plan

| Risk | What is done about it |
|---|---|
| The operator does not like the direction | The first sitting comes after five samples, before the rest |
| The tree and the figures cannot be made well in code | They are samples, at `xhigh`, so it is known early. Two rounds, then the design lead redraws the brief toward a plainer shape. Model files are not the way out |
| Five hands give five styles | One set of briefs by one hand, the container as the standard in every review, and piece 08 puts all five side by side |
| Detail is spent where nobody sees it | The table prints each part's largest size, and the briefs set allowances from it |
| The finished scene does not hold frame time | Read at 08 and again at 14, with the fallback above. Step 11 is read first |
| A finished body collides, or hides a callout | The solids check and the callout check run in each piece on the assembled scene |
| Reviewer and executor share a blind spot | The table measures, the design lead looks at pictures, and another provider reads piece 14 when it can |

## When the operator is asked

| When | Piece | Asked for | What it gates |
|---|---|---|---|
| The samples are together | 08 | The first sitting: five looks, five answers | Each level's remaining parts, level by level |
| The finish is checked | 14 | The second sitting: acceptance of each level, and the stills at phone size | The epic's close |

## What the orchestrator runs

The benchmark on the Radeon 610M, through an agent on that machine, by the steps written in the last epic's piece 14. Twice: at 08, on the samples, and at 14, on the finished scene. The design lead records both in `docs/spikes/frame-time-on-the-laptop.yml`. Unlike the last epic's, the reading at 14 is part of the bar.

## Before work starts

Nothing for pieces 01 and 02. The rest starts when the Rig holds together is accepted and on the default branch.
