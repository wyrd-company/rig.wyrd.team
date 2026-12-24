# Epic: the Rig holds together

This is the plan for the polish that follows the first milestone of rig.wyrd.team, written from the epic and task templates. The operator accepted the first milestone and approved a new epic for its follow-ups. Nothing here is on a board or dispatched: the orchestrator builds the board from this plan, and each file under `tasks/` becomes a task on it, unchanged.

## Goal

`issue.md`, to be raised as an issue on `wyrd-company/rig.wyrd.team`. In one line: the assembled Rig reads as a machine someone could have built, and the camera moves round it at a pace a visitor can follow.

The operator's own words for where it stands: "I think overall it works, it just needs polish." Every point of that critique is listed in `issue.md` and has a piece here.

## Bar

Four things, each a check or a judgement that is named:

1. **Each point of the operator's critique is closed.** The list is in `issue.md`. The operator sees each one closed on a live build, at the last checkpoint, in a view the inspection page reaches.
2. **The Rig's solids are held apart, and its joints together, by a check.** Piece 01 writes the inventory of cases, piece 02 adds the check, each level's piece closes its own cases, and at the last checkpoint none is waiting.
3. **The first milestone still holds.** The seven conditions of `docs/technical-designs/the-scene.yml`, `the-first-milestone`, pass on the merged branch.
4. **Nothing accepted gets worse.** Xolotl is compared with its accepted pictures. The workspace container replaces the opened cabin, so its twelve steps are compared with their approved drawings and not with the cabin's five.

This epic finishes no part. A part with its kind's default body keeps it. The finish of the parts, to the bar in `DESIGN.md`, is the milestone after this one.

## Pattern

**Project.** The way is known: the operator said what is wrong, the design lead triaged each point against the code, and the pieces touch different folders with dependencies that can be named now.

Two things are shaped by what the first epic taught:

- **The design comes first, as its own piece.** Piece 01 writes or revises the document each later piece is judged against. No task below carries design. In the first epic, a rule written in a hurry was built as written and cost three fix rounds.
- **A shared check is its own piece.** Four pieces each have to prove that solids no longer pass through each other. Piece 02 defines how that is declared and checked, so the four add declarations in their own folders and do not write the same file.

Two checkpoints, where branches come together:

- `12-the-rig-assembled-again`: every level, the wires and the look, running end to end, with both frame sets rendered again.
- `14-the-polish-checked`: the bar, read independently, and the operator's acceptance.

At most three children at once. The limit is cost and the design lead's attention at review, at the operator's instruction to pace this work.

The graph, bottom up:

```text
01 the briefs
├── 02 solids that stay apart ──┬── 03 landings ── 03a landing tags on a phone ─┐
│                               ├── 05a keel joints ───────────────────────────┤
│                               └── 05b the crane's feet ──────────────────────┤
├── 05c the container's briefs ── 05d the container's build ── 06's cabin ends ┤
├── 05e the rack clears the crane (after 03, 05b, 05d, 06) ── 04 bench layout ─┤
├── 06 wires as cables, but for the cabin's ends ──────────────────────────────┤
├── 07 what carries the subject ──┬────────────────────────────────────────────┼── 12 the Rig assembled again ── 14 the polish checked
├── 08 the inspection page ───────┴── 09 drag to turn ── 11 first appearance ──┤         │
└── 10 markers and the reading page ───────────────────────────────────────────┘         └── 13 tag names in the copy (only if 12 asks)
```

Pieces 07, 08, 09 and 11 are a chain where they write the same files, one at a time. Piece 12 waits for every piece before it, because it may repair any of their files and runs alone.

The order of work:

1. Piece 01, alone.
2. Pieces 02, 06 and 08. Piece 06 starts early because it carries the most judgement: the wires took six review rounds in the first epic.
3. Pieces 03, 05a and 05b once 02 has merged, with 03a after 03. Piece 04 waits for 05e, and for a choice of the operator's. Piece 05c, the workspace container's briefs, comes before 05b, and 05d builds the container from them. Piece 05d defines the connection strip's sockets as the cabin's ends in `cabinPorts`. Piece 06 then reroutes the cabin's cables to them, so it is not finished before 05d has merged. Piece 05e comes after both, and after 03 and 05b, since it moves a post that holds one of those cables. Piece 04 comes after 05e, which cuts the corner of the deck the bench is laid out on. Pieces 07 and 10 take places as they come free, then 09 after 07 and 08, and 11 after 09.
4. Piece 12, once every piece before it has merged and none is open. Then 13 if 12 asks for it, then 14.

## What the operator decided

On 2026-12-15 the operator chose that every piece runs: the three the first draft of this plan called optional (07, 10 and 11), and drag to turn (09). Fifteen pieces are therefore core. Piece 13 alone is conditional: it runs only if a tag's name has to change.

## Target branch

`epic/the-rig-holds-together`, cut from the default branch, which now holds the first epic. Each child integrates into it by pull request.

## Authority

As in the first epic, unless the operator says otherwise: the orchestrator may merge a reviewed child into the epic branch. Merging the epic into the default branch is the operator's. This epic publishes nothing.

## Acceptance

Three readings of the combined result, in `14-the-polish-checked`:

1. The bar's four items, each by its check, on the merged epic branch.
2. An independent review by GPT-6.2 Sol of the result against `issue.md`.
3. The design lead looks at every picture that changed, beside its picture from the first milestone. The operator walks the live scene with the critique list in hand, and looks at the stills at phone size. The operator's is the acceptance that closes the epic.

The live scene is not in the site's pages: they ship frames. Every look at motion, at a turn or at the live Rig is on the inspection page, in an inspection build: the site with the proof's routes. Today no command makes one and succeeds, since the check of the built site rejects those routes by design. Piece 08 provides one command that makes the strict build and the inspection build side by side. The strict build is judged by the unchanged check; the inspection build is not given to that check at all, and is held to carrying the same commit and to its inspection page and benchmark working. Piece 08 also makes the page reach every view, so that each point of the critique has a view to be seen in.

The orchestrator serves an inspection build at each look. Before a piece is accepted, the build is of that piece's own branch, rebased onto the epic head: the epic head does not hold the piece's work until it merges. After it merges, the build is of the merged epic head. Piece 12 is a piece like any other in this: what the design lead judges before it merges, its builds and its gallery, is made from its own branch with its repairs in it. Piece 14 changes nothing, so its builds are of the epic head it fixes when it starts.

Two earlier points where the operator can accept part of the work:

- **After piece 01:** the choices in the briefs, listed under "When the operator is asked".
- **After piece 08:** the pace of the camera, set by the operator with the controls that piece adds.

## The pieces

| # | Piece | Who | Depends on | Done when |
|---|---|---|---|---|
| 01 | The briefs | Fable 5.2, the design lead | none | Each later piece has a document that says what must be true and what happens where it cannot be; the inventory of cases the check must hold is written |
| 02 | Solids that stay apart | GPT-6.2 Astra, `high` | 01 | A level can declare each kind of case; every checked case on the inventory fails on today's geometry and is listed as waiting; a missing case or pose fails |
| 03 | Landings | GPT-6.2 Astra, `xhigh` | 01, 02 | All five landings are places a person could stand; the six stops that show them are set. Where a phone's tags stand is not held here |
| 03a | Landing tags on a phone | GPT-6.2 Astra, `medium` | 01, 03 | On a phone no tag at a landing covers the part it names. This is where the feature document's tag scenarios are held |
| 04 | Bench layout | GPT-6.2 Astra, `high` | 01, 02, 05e, the operator's choice of how the racks face | The racks stand clear of the trunk and face as chosen; the Beholder has its own platform; the bench stop and its close views are set |
| 05a | Keel joints | GPT-6.2 Astra, `high` | 01, 02 | The vault's supports and the pipe meet what they hold |
| 05b | The crane's feet | GPT-6.2 Astra, `high` | 01, 02, 05c | Each of the crane's four feet stands on the deck or on its plinth |
| 05c | The workspace container: briefs | The design lead | 01 | The approved container is in the design, so that it can be built from the documents alone |
| 05d | The workspace container: build | As the board says | 05c | The container is built to `design/briefs/cabin.md` and replaces the cabin: its twelve steps, its words and its solid cases, and the strip's sockets as the cabin's ends in `cabinPorts` |
| 05e | The cabin rack clears the crane | As the board says | 03, 05b, 05d, 06 | The rack, two of its cabins, the bench deck's corner and a lantern line stand clear of the crane's tower, as `design/briefs/rack-clears-crane.md` works it out |
| 06 | Wires as cables | GPT-6.2 Astra, `xhigh` | 01, and 05c and 05d for the cabin's ends | A traced wire hangs, ends in a fitting and passes behind what stands in front of it, in all six wires' views |
| 07 | What carries the subject | GPT-6.2 Astra, `high` | 01 | What holds a focused thing up reads as a body; an unfocused body casts an unfocused shadow |
| 08 | The inspection page: its build, every view, and the pace | GPT-6.2 Astra, `medium` | 01 | One command makes the strict build and the inspection build, and succeeds; the page reaches every view; a flight's time follows its distance; controls set the pace and give the chosen values as one line |
| 09 | Drag to turn | GPT-6.2 Astra, `medium` | 01, 07, 08, the operator's choice of the arc | On the desk a drag turns the view round its subject within a set arc |
| 10 | Markers and the reading page | GPT-6.2 Astra, `medium` | 01 | A part's edge marker shows on any ground; the desk's script-off page is checked |
| 11 | First appearance and hitches | GPT-6.2 Astra, `high` | 07, 08, 09 | The Rig does not pause as it first appears, on this machine's renderer and on the Radeon 610M; the benchmark says what each long frame was and how much room a frame has |
| 12 | Checkpoint: the Rig assembled again | GPT-6.2 Astra, `xhigh` | 03, 03a, 04, 05a, 05b, 05c, 05d, 05e, 06, 07, 08, 09, 10, 11 | Both sets render from the merged scene; the strict build passes; the inspection build is served; no case is waiting; every view is shown beside its first-milestone picture |
| 13 | Tag names in the copy | Gemini 4 Neon, `medium` | 12, only if it asks | Each tag whose name had to change has its words, from the notes |
| 14 | Checkpoint: the polish checked | Opus 5.5, `high`; review by GPT-6.2 Sol, `xhigh` | 12, and 13 where it ran | The bar's four items each pass on the merged branch; every critique point has a view the operator can reach; the operator accepts |

Why each executor:

- **GPT-6.2 Astra** built every body, cable, camera and check these pieces change, and the phone tags and markers in the site. `xhigh` where the piece rests on judgement of pictures across many views (the landings, the wires) or brings branches together; `high` for a level's geometry; `medium` for a small, fully specified change.
- **Fable 5.2**, the design lead, writes piece 01 and the change that records the operator's pace, and executes nothing else. It reviews each piece's pictures against piece 01's documents.
- **Opus 5.5** ran the first milestone's check, which is suites, a sandbox and a served build, not 3D. If the roster no longer has it, GPT-6.2 Astra runs piece 14 and Sol's review stays independent.
- **Gemini 4 Neon** wrote the copy and its voice.
- **GPT-6.2 Sol** is the independent reader of each child and of the epic.

## Files more than one piece writes

A file is written by one piece at a time. Where two pieces need the same file, either they are in sequence or each owns a named part of it. Each task repeats its own line of this table.

| File | Pieces | Rule |
|---|---|---|
| `src/scene/levels/workbench/deck.scene.js`, `src/scene/levels/rigging/lanterns.scene.js`, `src/scene/wires/credentials.scene.js` | 05e, beside each folder's own piece | 05e writes the bench deck's plates and rail, the lantern lines' lanes and the clamp on the moved post, and nothing else in them. Piece 04 starts once 05e has merged, and lays the bench out on the plate and rail it leaves |
| `src/scene/views/cameras.scene.js` | 03, 04, 05a, 05b, 06 | Each writes only its own stops' entries, named in its task, and rebases onto the epic head before review |
| `src/scene/checkpoint.js`, `tests/scene/checkpoint.test.mjs` | 08, 09, 11 | In sequence: 08, then 09, then 11 |
| `src/scene/camera.js` | 08, 09 | In sequence: 08, then 09. Piece 11 does not write it |
| `src/scene/stage.js` | 07, 09, 11 | In sequence: 07, then 09, then 11 |
| `scripts/build.mjs` | 08 | 08 alone, until piece 12 |
| `tests/scene/README.md` | 02, 06, 07 | By section, and each task's write scope names its section: 02 adds one new section; 06 writes "Cable and span clearance" only; 07 writes "Rendered hairlines" only |
| `src/rig/phone-tag-layout.ts`, `tests/site/script-off.spec.ts` | 03a | 03a alone. Piece 10 writes neither, and adds its desk check as a spec of its own |
| Each level's folder under `src/scene/levels/` | 02, then that level's piece | 02 adds one declarations file to each folder and merges before the level's piece starts |
| Anything | 12 | Alone, after every piece but 13 and 14 has merged. Its dependencies name them all |

## Where each follow-up goes

Every item on the first epic's follow-up list has a piece or a reason it has none.

| Follow-up | Goes to |
|---|---|
| The operator's critique of the landings, the workbench, the legs and keel, the cabins, the wires and the motion | 03, 04, 05a, 05d, 06, 08 and 09, point by point in `issue.md` |
| The mast stop's camera ends too close | 03, which sets the mast stop |
| Own's phone tags cover the figure and the rail | 03a, in the core |
| Leaders cross the field of racks | 04 |
| The legs stop shows the Rig small | 05a |
| The Toha template's lettering is soft | 05d, which takes the board off the crane and paints the words on its own back wall |
| The Credentials wire's end on the desk is behind a leg | 06 |
| A lantern stands in front of the rail at Prove | 03 |
| Merge's pennants are cut on a phone | 03, by the feature document's scenario for Merge |
| The ladder's lines cross Own's landing | 03 |
| A landing hangs in the air on sand | 07 |
| The registry's line takes the cabin's paint, so the opened cabin reads as hanging from it | 07, which names it in its checks |
| Xolotl's neck ends in a cut face | 07 |
| The unfocused Rig's shadow is at full strength | 07 |
| A part's edge arrowhead takes the dot's paint, and the bump at its tip | 10 |
| A check at the desk's size that the words list every callout with script off | 10 adds it as a spec of its own; 14 holds the fifth condition by it |
| The 6px arrowhead in a step's edge marker, on a physical phone | 14, at the operator's acceptance |
| Whether 780-pixel pictures are sharp enough on an iPhone and an Android phone | 14, asked with the operator's acceptance if not yet made; the answer is the input to the phone's climb |
| The Radeon 610M's start-up and single long frames | 11 |
| Room in a frame at 992 draw calls | 11 measures it; merging draw calls is left out below |
| The pale boom on the phone's bench | Closed in the first epic. The faint band left behind is judged again at 12 |
| The rest | "What is left out, and where it goes", below |

## Review

Every child is reviewed before it merges into the epic branch: by GPT-6.2 Sol, at `xhigh` for pieces 01, 02, 06, 12 and 14 and `high` for the rest, and by the design lead for the claims only judgement settles, which each task names.

Three rules from the first epic:

- **A level's piece is reviewed on the assembled scene.** Its checks run with every level installed, on a branch rebased onto the epic head. In the first epic, levels reviewed one at a time collided when assembled.
- **Two fix rounds on one rule, then the rule goes back to the design lead.** A third round on the same rule means the rule is wrong or incomplete, and the orchestrator returns it to piece 01's document instead of to the executor.
- **A rule is checked against what is built before it merges.** The design lead reads each sentence of a brief that describes the normal case beside the build, so a brief forbids what it means to and changes nothing else.

## What is left out, and where it goes

| Left out | Goes to | Why |
|---|---|---|
| A body for the Kaizen locker at Frame, and for the issue, task and pull request board at Own | The finishing milestone | Both are their kind's default box. Giving a part its own body is finishing. The board is moved clear of the ladders here, in piece 03 |
| The stand-ins a phone's picture uses for three small parts | The finishing milestone | They are on the committed list and the operator did not raise them |
| The live scene mounted in the site's pages | Its own milestone, after the exception for the Rig's element is decided | The operator expected to find it on the milestone's site. Until it is mounted, motion and drag to turn are seen on the inspection page only |
| Numbered marks for a place's callouts on the desk's reading still | The pages' look milestone | It is a question about the reading layout, which that milestone sets |
| Merging draw calls | Nowhere, unless piece 11's reading shows a frame is short of room | The built scene holds the screen's 60 Hz on the Radeon 610M at 992 draw calls. The 250 figure was a planning figure and piece 01 replaces it with the reading |
| The stall every thirty seconds on the Radeon 610M | Nowhere | It is the machine's, as the first readings showed |
| The unfocused wash being stronger on sky than on sand, and how it reads at night | The finishing milestone | Piece 07 fixes the case that mattered, a landing with nothing under it. The frame sets hold no night picture to judge |
| The vault's edge marker at the credentials wire's first step, while the vault is in plain sight below it | Nowhere | It follows the rule that a thing outside the clear area is off. Changing that rule would reopen the marker layout for one picture |
| The step 5 leader that runs against step 3's disc on the credentials wire | Judged again at piece 12 | Piece 06 moves that route, so the markers move with it |
| The two mast tags that stand over the stays on a phone | Nowhere | Accepted: that frame has no open ground at its foot. Piece 03a's rule is that a tag does not cover the part it names, which these two do not, so the two do not conflict |
| A rule that every phone tag at every stop stands clear of its part | Nowhere for now | Only the landings break it today. Piece 03a holds the six stops piece 03 sets; the legs, the cabins and the bench were judged at the first milestone and stand |
| The faint band where the bench's boom was, on a phone | Judged again at piece 12 | Piece 07 changes how unfocused faces are drawn; it gets no work of its own |

## Risks to the plan

| Risk | What is done about it |
|---|---|
| A brief says more than it means, and the build follows it | Piece 01 states for each rule what it guarantees and what happens where it cannot be met, and the design lead reads each normal-case sentence beside the build before it merges |
| The check passes because a case was never declared | The inventory is the document's, committed apart from the declarations. Every checked case must fail on today's geometry before it is listed as waiting, and a missing case, piece, space or pose fails the check |
| Piece 02's check grows into a second proof system | Its task holds it to the named poses, declared cases only, and a time to report. The existing cable sweep is not extended |
| The wires take as many rounds as before | Piece 06 starts early, has a brief with pictures of what is wanted and not wanted, and is held to the two-round rule |
| Two pieces write one file | "Files more than one piece writes", above, and the same line in each task |
| A level's piece changes a picture another piece is being judged on | Each piece is judged on its own claims, on the epic head it was rebased onto. Piece 12 shows every view beside its first-milestone picture |
| The operator is asked to judge something no served page shows | Piece 08 provides the inspection build, beside the strict build and outside its check, and makes its page reach every view. The orchestrator serves one at pieces 08, 09, 12 and 14: of the piece's own branch before it is accepted, of the merged epic head after. Piece 14 fails if a critique point has no view on that page |
| The operator's pace arrives while the last checkpoint is running, and its evidence no longer matches the head | The cutoff is the start of piece 14. An answer before it goes into the epic branch; an answer after it goes to the default branch once the epic has merged |
| A piece starts on a recommendation the operator then overrules | Pieces 04 and 09 each name the operator's recorded choice as a prerequisite, and the workspace container was drawn and approved before it was written down |
| The operator's reference photographs cannot be committed | Piece 01 describes in words what each shows. The photographs stay with the operator |
| Cost | Three children at once at most, and piece 13 runs only if asked for |

## When the operator is asked

| When | Piece | Asked for | What it gates |
|---|---|---|---|
| Piece 01 is written | 01 | Three choices, each with the design lead's recommendation: the bench's racks all facing one side; the cabin's open wall kept, with its clipping fixed; and the arc a drag may turn through | Piece 04 waits for the first and 09 for the third. The second no longer gates anything, since the container has no open wall. Each answer is recorded in its feature document before that piece starts |
| Piece 08 has merged | 08 | The pace of the camera, set with the inspection page's controls on a build the orchestrator serves, and the one line of values it gives | The values the design lead then writes into the values file, `DESIGN.md` and the feature document in one change. Nothing waits on it: the starting values of 0.9 s and 1.8 s stand until the operator's arrive. An answer after piece 14 has started goes to the default branch once the epic has merged |
| The polish is checked | 14 | Acceptance: a walk of the live scene on the inspection page with the critique list, including a drag to turn; the stills at phone size; a look on a physical phone at the small arrowhead in a step's edge marker; and, if not yet made, whether the pictures are sharp enough on an iPhone and an Android phone | The epic's close. The sharpness answer gates the plan for the phone's climb, not this epic |

## What the orchestrator runs

The benchmark on the Radeon 610M is not asked of the operator. The orchestrator runs it through an agent on that machine, in the machine's own Chrome, and the design lead records the reading. It runs twice in this epic, and each task states the whole procedure so it can be handed over as it stands:

| When | Piece | On what | For what |
|---|---|---|---|
| Piece 11 is ready for review | 11 | Two commits of the piece's branch: the one that adds the benchmark's new reporting, and the head | Whether the pause as the Rig first appears is gone, what each long frame was, and how much room a frame has, each figure reported by both builds |
| The polish is checked | 14 | The epic head that checkpoint fixes | The record of the polished scene. A recording step: the checkpoint and the acceptance do not wait for it |

## Before work starts

Nothing. The operator's answers on which pieces run are recorded above, and piece 01 can start.
