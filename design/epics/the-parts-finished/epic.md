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
| Workbench | 7,856 | 78,000 | 70,144 |
| Rigging | 10,684 | 42,000 | 31,316 |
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

Only 37 of the 177 parts are ever drawn at 480 pixels or more, which is what a tenth of the frame comes to. The check against large bare faces can fail on those alone. Eleven of the 37 are lines, rings or already finished, which leaves 26 to work on. For the other 140 the check says nothing, so piece 01a says in words what finished means for a part that is always small.

These sizes are of held views at rest, from the first copy of each part. They are for planning; piece 02's table replaces them.

## Pattern

**Project**, with one thing added: **a sample of each level before the rest of it.** The way is known, since the container and Xolotl were finished by the same method. What is not known is whether the operator likes how it looks on a tree, a crane, a figure or a rack of tools. So each level finishes one representative part first, the operator sees all five samples in one sitting, and only then is the rest built. A wrong direction costs five parts and not a hundred and seventy.

Three things are shaped by what the last epic taught:

- **The design comes first, as its own piece.** Pieces 01a to 01e say what each part's body is before anyone models it.
- **A shared check is its own piece.** Piece 02 makes "nearest view" and "a tenth of the frame" things a script prints, so reviewers do not argue about them.
- **The pictures are locked at the checkpoints only.** `frames.lock.json` holds a hash of every file of the scene, so five levels built side by side would each make the others' lock stale on every merge. The rule is under "Files more than one piece writes".

Three checkpoints, where branches come together: `08-the-samples-together`, `13-the-finished-rig-assembled` and `14-the-finish-checked`.

The graph:

```text
01a rules, and legs ──────── 03 legs: a sample ──────┐
 ├─ 01b workbench ────────── 04 workbench: a sample ─┤
 ├─ 01c rigging ──────────── 05 rigging: a sample ───┼─ 08 the samples ── the operator's
 ├─ 01d cabins ───────────── 06 cabins: a sample ────┤    together         first sitting
 └─ 01e horizon ──────────── 07 horizon and plain ───┤                          │
02 the finish table ─────────────────────────────────┘                          │
                                                                                │
   ┌────────────────────────────────────────────────────────────────────────────┘
   ├─ 08a the cap, chosen (only if asked)─┐
   ├─ 07a horizon, again (only if asked) ─┐
   ├─ 09 the rest of the legs ────────────┤
   ├─ 10a racks, tools and hoists ────────┤
   ├─ 10b the deck and its landmarks ─────┼─ 13 the finished ── 13a inside ──── 14 the finish ── the operator's ── 15 what they send
   ├─ 11 the rest of the rigging ─────────┤    Rig assembled     the limits       checked          second sitting     back (only if any)
   └─ 12 the rest of the cabins ──────────┘                      (only if over)
```

The order of work:

1. Pieces 01a and 02 together. Then 01b to 01e, side by side or in turn, each once 01a's rules are written.
2. Pieces 03 to 07 side by side, each once its own level's brief has merged. Each is reviewed with piece 02's table, so none is accepted before 02 has merged.
3. Piece 08, once all five have merged. It ends with the page for the operator's first sitting.
4. Pieces 07a, 09, 10a, 10b, 11 and 12 side by side. A level starts when the operator has answered for that level; it does not wait for the other answers.
5. Piece 13 alone, then 13a if a figure is over its limit, then 14 alone, then the second sitting. The sitting is the epic's own acceptance and no piece's: 14 closes on its checks. Piece 15 runs only if the operator sends something back.

How many at once: up to five. They share one queue for builds, renders and browsers, so if a piece waits longer in that queue than it works, run fewer.

## Beside stage 4

This epic and `design/epics/the-live-rig-in-the-pages/` can run at the same time. This one writes the bodies, under `src/scene/levels/`, and the plain. That one writes the site's side, `src/rig/`, and takes the live behaviour out of the inspection page. Neither writes the other's files, with the exceptions listed in "Files more than one piece writes". That epic adds no camera, so no part's nearest view changes under this one.

**Whichever epic closes second** checks the two together, since the other is closed by then. Before its last checkpoint it merges the default branch into itself, renders both frame sets again, runs the script weight check on the strict build, and has the site's front page climbed on the Radeon 610M. If this epic is the second, that is piece 13's. The front page is climbed by the script that epic's piece 05 leaves, `tests/site/climb-reading.mjs`. If the script's weight or the frame time is over, that is piece 13a's.

## Target branch

`epic/the-parts-finished`, cut from the default branch once the Rig holds together has merged there. Each child integrates into it by pull request. The briefs and piece 02 may start from the head of `epic/the-rig-holds-together` before that merge, since neither changes a body.

## Authority

As in the epics before it, unless the operator says otherwise: the orchestrator may merge a reviewed child into the epic branch. Merging the epic into the default branch is the operator's. This epic publishes nothing.

## Acceptance

1. The bar's first, third and fourth items, each by its check, on the merged epic branch, in piece 14.
2. An independent reading of the result against `issue.md`, by a reviewer that built none of it.
3. The operator's second sitting, level by level. It is the bar's second item, it follows piece 14, and it closes the epic. A level the operator does not accept does not hold back their answer on the others, and goes to piece 15.

## The pieces

| # | Piece | Executor | Reviewer | Depends on | May write | Done when |
|---|---|---|---|---|---|---|
| 01a | The rules, and the brief for legs and keel | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | none | `design/briefs/finish-*.md` | `finish-rules.md` says what finished means for a part that is always small, which shapes two levels share and which piece builds each. `finish-legs-and-keel.md` names every part of its level: its nearest view in each set, what is bare on it, the body it gets, and its allowance of triangles |
| 01b | The brief for the workbench | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | `finish-workbench.md`, to the same contents |
| 01c | The brief for the rigging | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | `finish-rigging.md`, to the same contents, with drawings of the locker, the board, the chart table and each kind of figure |
| 01d | The brief for the cabins | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | `finish-cabins.md`, to the same contents, with drawings of Wyrwood and the crane |
| 01e | The brief for the horizon and the plain | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same; `DESIGN.md` and its copy in `src/proof/tokens.js`, for the colours of the night and the wash only | `finish-horizon.md`, to the same contents, with the night and the wash on unfocused parts |
| 02 | The finish table | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | none | New files under `scripts/` and `tests/scene/` | One command prints, for every part and each set: its nearest view, its size there, its largest unbroken flat face as a share of the frame, the largest step of a curve's outline in pixels, and its triangles against its allowance. It passes the container and Xolotl and fails the crane |
| 03 | Legs and keel: a sample | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01a; 02 before its review | `src/scene/levels/legs-and-keel/` | Leg 03, its tank, its other pods and its foot pass the table and the design lead's score |
| 04 | Workbench: a sample | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01b; 02 before its review | `src/scene/levels/workbench/` | The workspace commands' rack, its tools and the vendor script's hoist pass the table and the design lead's score. The folder is split so that 10a and 10b share no file: the racks' and hoists' bodies and layout leave `deck.scene.js` for `racks.scene.js`, `deck.scene.js` goes on exporting `racks` from there because the cameras' file imports it from the deck, and `bench.solids.js` becomes `racks.solids.js` and `landmarks.solids.js`, with every case kept |
| 05 | Rigging: a sample | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01c; 02 before its review | `src/scene/levels/rigging/`, new `src/scene/figures.js` | The landing at Own, its board and its lanterns pass the table and the design lead's score, and so does each kind of figure where it stands on the landings. A person who has not seen the brief can say which figure is the operator, an agent and the reviewer |
| 06 | Cabins: a sample | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01d; 02 before its review | `src/scene/levels/cabins/`, but not the container's files | Wyrwood, from its roots to its crown, and one cabin on the rack pass the table and the design lead's score. The two figures on the rack stay as they are |
| 07 | The horizon, the plain and the night | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01e; 02 before its review | `src/scene/levels/horizon/`, `src/scene/scenery.js`, `src/proof/render.js`, `tests/scene/render.mjs` | The whole level, since it is small: the lights, the ground and what stands far off, and the sky pass the table and the design lead's score. The scene's picture script draws the ground stop at night in both sets, and those pictures are shown before and after. The wash on an unfocused part reads the same against sky and sand. The proof page's interaction suite and its fixed run pass, since it shares the renderer |
| 08 | Checkpoint: the samples together | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 03 to 07 | `frames.lock.json`, `design/proof/benchmark/`, `src/scene/buffer-cap.js`, `docs/technical-designs/the-scene.yml` | Both sets are rendered and locked and the strict build passes; the page for the first sitting is up, with the night pictures; the Radeon 610M has read the scene at 6, 5, 4 and 3 megapixels; the cap is set by the table in "Triangles and frame time", which has a value for every outcome, so this piece closes without the operator; the "Drawing buffer" row of the budgets in `the-scene.yml` says the new figure; the page shows the container at the old cap and the new |
| 08a | The cap, as the operator chose it | Claude Opus 5.6, `medium` | Claude Opus 5.6, `high` | The first sitting, only if they choose another size than 08 set | `src/scene/buffer-cap.js`, `docs/technical-designs/the-scene.yml` | The one number and its row in the budgets are the operator's choice. No reading is needed, since they choose only among sizes that held at 08 |
| 07a | The horizon and plain, again | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | The first sitting, only if it asks for a change | As 07 | Each point of the operator's answer is closed, and 07's checks pass again |
| 09 | The rest of the legs and keel | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the answer for this level | `src/scene/levels/legs-and-keel/`, `frames.standins.json` | Every part of the level passes piece 02's table and the design lead's score of the six checks; the solids, joints and callouts checks pass on the assembled scene; the level is inside its share of triangles. The two stand-ins, both on leg 05, are gone from the list, or it says why not |
| 10a | Racks, tools, hoists and extensions | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the answer for this level | In `src/scene/levels/workbench/`: `tools.scene.js`, `tool-plates.js`, `racks.scene.js`, `racks.solids.js`, `pegs.js` and the level's tests | As 09, for these parts. No tool stands over its own painted name |
| 10b | The deck and its landmarks | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the answer for this level | In `src/scene/levels/workbench/`: `deck.scene.js`, `landmarks.scene.js`, `landmarks.solids.js`, and new test files | As 09, for the deck, the Beholder, the Boat, the Deck horn and the Seek light. The horn's bell is not blank in Own's phone picture |
| 11 | The rest of the rigging | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 08, the answer for this level | `src/scene/levels/rigging/` | As 09. The locker, the chart table and the masthead light have bodies of their own |
| 12 | The rest of the cabins | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 08, the answer for this level | `src/scene/levels/cabins/`, but not the container's files | As 09. The two figures on the rack are the finished ones from 05. The container's twelve steps are no worse than their accepted pictures, with the finished crane, rack and deck behind them |
| 13 | Checkpoint: the finished Rig assembled | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 07a and 08a if they ran, 09, 10a, 10b, 11, 12 | Anything a repair needs, `frames.lock.json`, `design/proof/benchmark/` | Both sets render from the merged scene; the strict build passes; every view is shown beside its picture from the last epic; the finish table has no part short. The Radeon 610M has read this head at the cap that ships, and the reading is recorded, inside the limits or over. If this epic closes second, the checks under "Beside stage 4" are run |
| 13a | Inside the limits | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 13, only if a figure it recorded is over, or stage 4's 10a has handed one over | `src/scene/buffer-cap.js`, `docs/technical-designs/the-scene.yml`, the parts it takes detail from, how the scene's files are fetched, how a frame's draws are submitted if it is the climb that is over, `frames.lock.json`, `design/proof/benchmark/` | For frame time: the cap is lowered to the next size, but not below 3 megapixels; past that, detail comes off the parts that are always small. If the climb is over, what takes its submission time is found and brought down first, as "Triangles and frame time" says. If the cap goes below 4, the page for the second sitting shows the container at both sizes, and the operator may send it back. If stage 4 hands its figure over after 14 has run, 13a runs then, and the checks of 14 it touches are run again. For the script's weight: the bodies are split by level, so that the level a page opens on is fetched first. What was over is read again and is inside |
| 14 | Checkpoint: the finish checked | Claude Opus 5.6, `high` | Claude Opus 5.6, `xhigh` | 13, and 13a if it ran | `tests/results/` | The bar's first, third and fourth items pass at one named commit, and the page for the second sitting is up. For the third, the last reading was made at that commit, or nothing a frame draws has changed since. It does not wait for the sitting |
| 15 | What the operator sends back | As the level's piece | As the level's piece | 14 and the second sitting, only if anything is sent back | As the level's piece, and `frames.lock.json`; for the cap, `src/scene/buffer-cap.js`, `docs/technical-designs/the-scene.yml` and `design/proof/benchmark/` | Each point is closed in the level it belongs to, both sets are rendered again, the checks of 14 it touches pass again, and the operator has seen it. If they send back the cap, the larger size was over the limit, so detail comes off the parts that are always small and the scene is read again at that size. If it is still over, the smaller size stands and the operator is told why |

"The container's files" are `container.scene.js` and the files only it uses: `container.js`, `cast.js`, `racks.js`, `units.js`, `strip.js`, `roots.js`, `sequence.js`, `player.js`. Every level's piece may also write its own rows of `tests/scene/solid-inventory.js`. No piece writes a camera or a wire, and in the proof's folder only `render.js` is written, by 07, and the colours in `tokens.js`, by 01e.

The order inside piece 12: the crane, then the rack and the deck, then the other cabins. The crane matters most, and the cabins are the first to lose detail if frame time runs short.

Why these executors and reviewers:

- **Claude Opus 5.6 throughout**, at the operator's word. `xhigh` where the piece rests on judgement of pictures or brings branches together: figures and a tree are the hardest things here to make well from code, and piece 12 surrounds the one thing that has no frame time to spare. `high` for the rest.
- **A reviewer is always a fresh thread that built none of it.** Its brief gives the issue, the level's brief, the table and the pull request, and not the executor's opinion of the result.
- **The design lead reviews every picture** against the briefs, as before, and is not the reviewer in the table.
- **What is lost** is a reader from another provider: one model reviewing its own kind can share its blind spots. The table answers part of that, since it measures. When another provider's allowance returns, piece 14's reviewer is the first place to use it, then piece 13's. Neither waits for it.

## Where the operator looks

Two sittings, each one page and one served build. The page shows each picture before and after, in the order of the climb, with the question under it and what the design lead recommends. The inspection build is there to turn a thing round. Each level's answer stands by itself.

**The first sitting, after piece 08: the direction.** Five samples. The question under all five is the same: does this belong beside the container? Under that, for each level:

| Level | Look at | The question | Recommended |
|---|---|---|---|
| Legs and keel | Leg 03's own view, beside leg 02's | Is this the amount of machine you want on a leg, or should it be plainer so that the pods stand out? | As built: fixings and seams on the leg, the detail on the pods |
| Cabins | Wyrwood's own view, and the cabins stop | Is it a tree that carries secrets, or does it look like plumbing? | A real tree, bark and all, with fittings only where a root enters something |
| Workbench | The workspace commands' rack | Is each tool different enough, given that its name does the naming? | Different outlines and two or three details each; no scale model of each program |
| Rigging | Own, and each kind of figure | Can you tell who each figure is? | A coat, a visor, and a reviewer marked apart |
| Horizon and plain | The ground stop by day, and its night picture | Is the plain as empty as you want it? Does the night look like the same place? | Quiet by day, to set off the Rig. At night the Rig's windows and wires carry the picture and the plain falls back |

The design lead settles two things and does not ask: what the board at Own looks like, a board with cards and no readable text, and the wash on unfocused parts. The operator sees both and can overrule them.

**The second sitting, after piece 14: acceptance.** One page, five parts, one for each level. Each part holds the level's stop, the two or three views that changed most, and any part the design lead has a doubt about, with the doubt said. The rest is one link away and is not asked about. At the end are six stills at phone size.

| Level | The question | Recommended |
|---|---|---|
| Legs and keel | Do the five legs read as five different hosts, and is any of them still a sketch? | Accept, unless a leg looks like another one repainted |
| Cabins | Does the container still lead, now that what is round it is finished? | Accept. If the crane competes with it, the crane loses detail and not the container |
| Workbench | Do the four landmark tools reward their own views? | Accept, or name the one that does not |
| Rigging | Would you want to climb it? | Accept, unless a landing looks bare beside Own |
| Horizon and plain | Is anything out there that should not be? | Accept |

For each the operator says accepted, or what is still wrong. The live Rig's acceptance, in the other plan, is a sitting of its own: it is about how the thing moves, and this one is about how it looks.

While a level waits for its answer after the first sitting, its parts that do not depend on the question go on: the hull and feet, the deck, the crane and the ladder.

## Files more than one piece writes

| File | Pieces | Rule |
|---|---|---|
| `src/scene/levels/<level>/` | That level's pieces only | One writer at a time, but for 10a and 10b, which each own named files. `pegs.js`, and `plateBody` in `tools.scene.js`, serve both: 10a owns them, and 10b asks for what it needs |
| `src/scene/figures.js` | 05 | 05 makes it, for every kind of figure. 12 uses it for the two on the cabin rack, whose code is in the cabins' folder |
| `src/proof/`, but for `render.js`: `leg.js`, `finish.js`, `catalog.js`, `tools.js`, `scenery.js`, `primitives.js`, `engraving.js`, `fittings.js`, `edges.js`, `tokens.js` | None, but for the colours in `tokens.js`, which 01e copies from `DESIGN.md` | Several bodies are still built by these files, and the proof page uses them too. So a level that finishes such a body builds it in its own folder and stops calling the proof's version. The small helpers in `primitives.js` may be used as they are |
| A shape two levels need | The piece `finish-rules.md` names | A new file under `src/scene/`, written by that piece alone |
| `src/scene/scenery.js` | 07, 07a | Alone, until 13 |
| `src/proof/render.js` | 07, 07a | The one exception in the proof's folder. The scene and the proof page draw with the same renderer, and the night and the wash are in it. 07 may change those two and nothing else, so the proof page's night and wash may change with them. Its suite, its fixed run and its painted parts by day stay as they are. A colour is changed in `DESIGN.md` first, by the design lead, in 01e |
| `src/scene/batches.js`, `src/scene/defaults.js` | None | A change they need is reported to the design lead |
| `src/scene/wires/` | None | A cable's end stays where it is. A finished body is made to meet it, as `docs/features/joints-and-fittings.yml` says |
| `src/scene/views/` | None | Cameras stay as they were accepted, and so does the line that imports `racks` from `deck.scene.js`. A part that cannot be finished for its camera goes back to the design lead |
| `frames.standins.json` | 09 | Both stand-ins are on leg 05 |
| `frames.lock.json` | 08, 13, 13a, 15 | A level's piece renders both sets on its own branch, with the epic head merged in, and proves the strict build and the callouts from them. It does not commit the lock. Between checkpoints the epic branch's lock is stale, and its strict build is expected to say so |
| `tests/scene/solid-inventory.js` | Every level's piece | Each writes its own rows. A new body that comes near another gets a case |
| `src/scene/stage.js`, `src/scene/camera.js`, `src/scene/motion-paths.js` | None here | Stage 4's while it runs. If piece 07 needs a change to `stage.js` for the night, the two orchestrators agree who makes it, once |
| `src/scene/buffer-cap.js` | 08, 08a, 13a, 15, and stage 4's 10a and 12 | One number, and nothing else. It is made before either epic starts, as "Before work starts" says. The inspection page and the live stage both read it, so no piece here writes a file of stage 4's. One piece writes it at a time, and the orchestrators carry each new value to the other epic's branch |
| Anything | 13, 13a, 15 | Alone, after everything before it has merged |

## Triangles and frame time

- **Where an allowance is written.** Each level's brief opens with it, as YAML front matter, and piece 02's table reads it from there. A part's figure is every triangle in its body, shown at rest or not, with all its copies counted together: the way the table under "How much there is to do" was counted. A part with no figure yet is printed as having none, and is not failed for it.

  ```yaml
  ---
  level: legs-and-keel # or cabins, workbench, rigging, horizon
  allowances:
    leg-03-postgres: 6000 # a slug in parts.yml, and its triangles
  ---
  ```

- **A level's share is its limit.** A level that needs more asks the design lead, who may move allowance from another level. The total does not move. The workbench is the likely giver and the cabins the likely taker: a tree, a crane, a rack and its cabins have 35,000 between them.
- **The container at step 11 has no frame time to spare.** The last epic's final reading, at `b23a6c6` with the buffer at its cap of 6 megapixels and the part index drawn, is 20.0 ms mean and 33.4 ms at the 95th percentile over all frames, against limits of 20 and 33.4. Read apart, the frames that do not draw the index are at 20.3 ms, so 6 megapixels does not hold. Every phase at 4 megapixels reads 16.7 ms. So this epic plans on a lower cap, and no level's detail is cut to keep 6.
- **The rule for the new cap, written before the reading.** Each size is read twice, with the index drawn and without. A size *holds* only if both runs are inside 20 and 33.4 ms in every phase, and in the run with the index the frames that draw it and the frames that do not are each inside, read apart. By that rule 6 megapixels does not hold: its frames without the index are at 20.3 ms in one run and 19.7 in the other. A phase at 16.7 ms does not say how much room it has, since the display's interval hides it. So a size *has room* only if the next larger size read also holds.
- **What piece 08 sets, for every outcome.** It reads 6, 5, 4 and 3 megapixels, has 2 from the matrix, and looks at the container's step 11 first when the reports come back.

| What the reading says | 08 sets | What follows |
|---|---|---|
| 4 megapixels or more has room | The largest size that has it | Nothing more |
| 4 holds and 5 does not, so only 3 has room | 4 | The first sitting shows the container at 4 and at 3, with the design lead's recommendation. Below 4 the softness is a matter of the look, so the operator chooses. If they choose 3, piece 08a writes it. Until they answer, 4 stands |
| 4 does not hold, so no size of 3 or more has room | The largest that holds | The operator is told at the first sitting. Piece 12 adds no triangles to what is in view at step 11: what the crane, the rack and the deck gain there comes off the parts that are always small |
| Nothing holds, 2 megapixels included | 2 | 08 closes with that recorded, and the epic stops there for a new plan: 07a and 09 to 12 are not started, and the design lead brings the operator what to do about frame time. It is not expected, since every phase reads 16.7 ms at 4 megapixels today |

- **What the reading said, on 2026-12-25:** 6 does not hold, 5 holds, and so do 4, 3 and 2. That is the table's first row. The cap is 4 megapixels, it is not a question at the first sitting, and 08a does not run unless the operator finds 4 too soft.
- **The operator is told.** The first sitting is the first time they see the new cap on a large window. Its page opens with the container at the old cap and at the new, and says that the softness is the cap's and not the parts'.
- **If the finished scene is over**, piece 13 records it and piece 13a brings it inside, in the order `docs/technical-designs/the-scene.yml` fixes: the cap first, then detail off the parts that are always small. No rule of the look is changed. The climb is the exception to that order. Its time goes on submitting the frame, 13.1 to 14.1 ms of 16.7 on average at piece 08's reading, and that does not fall with the cap. If the climb is what is over, 13a leaves the cap alone, finds what takes the time, and brings that down. It is not known yet: it rose by about 2 ms while the draw calls only went from 1,756 to 1,771.

## Review

- **A level's piece is reviewed on the assembled scene**, with the epic head merged in.
- **Two fix rounds on one rule, then the rule goes back to the design lead.** A third round means the brief is wrong.
- **What the reviewer checks:** the table for every part the piece names, the solids and joints, the callouts seen, the triangles, and the code. **What the design lead checks:** the pictures, at full size, beside the accepted container.
- **A finished part is not reopened by a later piece** unless a check fails on it or the operator sends it back.

## What this needs from the last checkpoint

Neither stops the plan, the briefs or piece 02. Both are asked of checkpoint 14 of the Rig holds together:

| Needed | For | If it differs from what is expected |
|---|---|---|
| The Radeon 610M's reading of the merged scene, the container's step 11 above all | The room the cabins have, in pieces 06 and 12 | It came on 2026-12-24: step 11 is at its limits over all frames, and 0.3 ms over the mean for frames that do not draw the index. The cap is lowered in piece 08, as "Triangles and frame time" says |
| Its table of the critique, and anything the operator says at acceptance | The briefs, which should not finish a part whose place or shape is about to change | A point about a part's look joins that level's brief. A point about a place, a joint or a camera is closed in the old epic first |

## Where each follow-up goes

| Follow-up | Goes to |
|---|---|
| Bodies for the Kaizen locker and the board at Own | 05 for the board, 11 for the locker |
| The two stand-ins a phone's picture still uses for small parts | 09, since both are on leg 05 |
| The unfocused wash on sky and on sand, and at night | 07 |
| Tools that stand over their painted names | 10a |
| The Deck horn's blank bell in Own's phone picture | 10b |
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
| The finished scene does not hold frame time | Read at 08 and again at 13. 08 has a value to set for every outcome, and 13a brings an over-limit scene inside before 14 starts |
| A finished body collides, or hides a callout | The solids check and the callout check run in each piece on the assembled scene |
| Reviewer and executor share a blind spot | The table measures, the design lead looks at pictures, and another provider reads piece 14 when it can |

## When the operator is asked

| When | Piece | Asked for | What it gates |
|---|---|---|---|
| The samples are together | After 08 | The first sitting: five looks, and an answer for each level. The cap's size too, if only 3 megapixels has room | Each level's remaining parts, level by level. Pieces 07a and 08a, if they ask for them |
| The finish is checked | After 14 | The second sitting: acceptance of each level, and six stills at phone size | The epic's close, and piece 15 if anything is sent back |

## What the orchestrator runs

The benchmark on the Radeon 610M, through an agent on that machine, by the steps written in the last epic's piece 14. Twice: at 08, on the samples, and at 13, on the finished scene, and again after 13a if it ran. The matrix reads 6 and 4 megapixels but not 5 or 3, so at 08 four single runs are added to those steps: `?bench=1&cap=5&index=1` and `?bench=1&cap=3&index=1`, and both again without `&index=1`. No file of the benchmark changes. The design lead records both in `docs/spikes/frame-time-on-the-laptop.yml`. Unlike the last epic's, the reading of the finished scene is part of the bar.

## Before work starts

One small change, on the default branch, once the Rig holds together has merged there and before either epic's branch is cut: the live page's cap on the drawing buffer, `cap = 6` in `src/scene/checkpoint.js`, moves to a file of its own, `src/scene/buffer-cap.js`. The value stays 6 and no picture changes. The default of 4 in `src/scene/stage.js` is another thing: it serves callers that name no cap, such as the frame renderer, whose pictures are smaller than it. It stays: `stage.js` is in the lock on the pictures, so changing it would make every one of them stale for no visible difference. The executor is Claude Opus 5.6, `medium`, and the reviewer Claude Opus 5.6, `high`.

The briefs and piece 02 do not wait for it. Every other piece does.
