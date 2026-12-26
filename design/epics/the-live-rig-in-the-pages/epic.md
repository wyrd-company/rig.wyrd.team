# Epic: the live Rig in the site's pages

This is the plan for stage 4 of rig.wyrd.team. It is written as the epics before it were. Nothing here is on a board or dispatched: the orchestrator builds the board from this plan.

## Goal

`issue.md`, to be raised as an issue on `wyrd-company/rig.wyrd.team`. In one line: a visitor on a desktop opens any address of the site and meets the live Rig, which they climb by scrolling, turn by dragging and open by choosing, while every address stays a page that reads without it.

## Bar

Four things, each a check or a judgement that is named:

1. **Every scenario of the feature documents passes** on the strict build, over the live stage and, where the scenario is about both, over the frames stage.
2. **The operator accepts how it moves**, by hand, on a trackpad and with a wheel.
3. **The budgets hold** on the production build: 150 kB for the page, its style and its picture, which is what has to come before the picture paints; 55 kB for the fonts, which do not delay it; 1 MB before the Rig can be used, of which 450 kB is script; 20 ms mean and 33.4 ms at the 95th percentile on the Radeon 610M.
4. **Nobody is worse off**: script off, WebGL refused, the context lost, reduced motion, a phone, and a phone on its side each do what the site does for them today, or what `docs/technical-designs/the-scene.yml`, `the-host`, says.

## What is already there

Most of the design exists, and the riskiest parts were proven as spikes. What is left is to bring them together in the site.

| Piece of the whole | Where it stands |
|---|---|
| The live scene and its drawing code | Built: `src/scene/stage.js` draws any pose and says where each part is |
| Flights, drag to turn, the container's twelve steps, the pulse, the picture fade | Built and accepted, in `src/scene/checkpoint.js` and its helpers, which only the inspection page uses |
| One interface over live and frames | Written in `the-scene.yml`, `the-stage`. `src/rig/frames-stage.ts` meets it. The live side is a stand-in that paints a flat colour |
| Which stage runs where | Written in `the-host`. `src/rig/host.ts` runs frames at every width of the site |
| Addresses, history, focus, a fetch that fails | Built in `src/rig/navigator.ts`, proven by the navigation spike |
| Callouts, plates, the route panel, the step player | Built in `src/rig/tour.ts` and `step-player.ts`, over frames |
| Scroll climb, altimeter, modes, legend, night walk, stand still | Built in the proof only, `src/proof/tour.js`. Not in the site |
| Loading behind the picture | Written in `loading`; proven in the first spike with four parts finished |

## Pattern

**Project**, with the riskiest thing early. Two things could undo this stage. One is technical: the live behaviour sits in the inspection page's script and has to move behind the interface without changing what the operator accepted. That is piece 02a, first. The other is the feel of climbing by scroll, which nobody has judged by hand. That is asked before any of it is built, on the proof, and again as soon as the site can do it.

Three things are shaped by the epics before it:

- **The design comes first**, in pieces 01a to 01g: one feature document for each view that has none, each group a piece of its own, so that nothing waits for a document it does not read.
- **The contract is its own piece, in two steps.** Piece 02a ends when the inspection page itself runs on the new live stage. Then there is one copy of the behaviour, and the operator's accepted motion can be compared before and after. Piece 02b gives the live stage to the site's desk, and settles once how a view adds its events and its controls.
- **One file, one writer.** `src/rig/tour.ts` holds everything over the picture, and `src/rig/the-rig.ts` everything that changes the state. Pieces 03a and 02b open both up before any view is built, so the views do not meet in them.

Two checkpoints: `10-the-site-assembled` and `11-the-site-checked`.

The graph. Each view's piece also waits for its own feature document, which the table names:

```text
02a the live stage ─┬─ 02b live in the site, ─┬─ 03b the furniture ── 05 the climb ─┬─ 05a its tuning ──┐
03a the tour split ─┘   and how a view joins  │                          by scroll  │  (only if asked)  │
                                              │                                     └─ 08 arrival and ──┤
                                              ├─ 04 loading, and what happens without it ──┘ night walk │
                                              ├─ 06 parts, legs and racks ── 09 the manifest ───────────┤
                                              └─ 07 wires and the workspace ────────────────────────────┤
                                                                                                        │
   ┌────────────────────────────────────────────────────────────────────────────────────────────────────┘
   └─ 10 the site ── 10a inside the ── 11 the site ── the operator's ── 12 what they send
         assembled     limits            checked        acceptance        back (only if any)
                       (only if over)
```

The order of work:

1. Pieces 01a, 02a and 03a together. None waits for another: 02a moves behaviour that exists, and 03a changes nothing seen. The other documents follow 01a, in the order of their letters.
2. Piece 02b, alone in `src/rig/` once 02a and 03a have merged.
3. Pieces 03b, 04, 06 and 07 side by side, then 05 after 03b.
4. The operator's first climb, once 05 has merged. Piece 05a only if they ask for a change.
5. Piece 08 after 04 and 05, since arrival is what loading hands over to and the walk stops when the climb starts. Piece 09 after 06, since choosing a row flies to a part.
6. Piece 10 alone, once stage 3's piece 08 has set the buffer's cap and the operator has answered on it where they are asked (its 08a), then 10a if a figure is over its limit, then 11 alone, then the operator's acceptance. The acceptance is the epic's own and no piece's: 11 closes on its checks. Piece 12 runs only if something is sent back.

How many at once: up to four here. With the parts being finished at the same time, seven across the two epics is the most the design lead can review well, and all of them share one queue for builds and browsers.

## Beside stage 3

This epic and `design/epics/the-parts-finished/` can run at the same time. The roadmap says finishing a level does not touch how the scene is mounted, and that holds for the files, with these points to watch:

- **The lock on the pictures.** The list under `sources` in `frames.lock.json` says which files a picture depends on. Of the files this epic is near, it holds `src/scene/stage.js`, `camera.js` and `motion-paths.js`; `routes.ts`, `shots.ts`, `frame-fit.ts`, `close-views.ts` and `kinds.ts` in `src/rig/`; what a picture uses in `src/scene/views/` and `src/scene/wires/`; the parts list; and the colours in `DESIGN.md`. It does not hold `checkpoint.js` and its helpers, or the host, the tour, the navigator and the element. A piece here that has to change a locked file renders both sets, shows that no picture changed, and commits the lock.
- **No camera is added or moved here**, so what counts as a part's nearest view stays as stage 3 is judging it. If the live window shows a part nearer than any still does, the design lead is told, and stage 3's table takes the view in.
- **The weight of the script.** Finished bodies are code. The 450 kB is shared by both epics. Piece 04 reports what is left.
- **Whichever epic closes second** checks the two together, since the other is closed by then. Before its last checkpoint it merges the default branch into itself, renders both sets, runs piece 04's weight check, and has the site's front page climbed on the Radeon 610M. If this epic is the second, that is piece 10's, and what is over is piece 10a's.

## What the operator decided

- **The Rig's element is a plain custom element**, not a framework component. Decided 2026-12-24. `the-scene.yml`, `the-element-and-the-stack`, describes it, gives the reason and records the decision.
- **The pace of a flight, the 40 degree arc of a drag, and the container's twelve steps** were accepted on the inspection page. They move into the site unchanged.
- **Three modes, in the words of the design**: Climb, Wires and Manifest.

## Target branch

`epic/the-live-rig-in-the-pages`, cut from the default branch once the Rig holds together has merged there. Each child integrates into it by pull request. The feature documents, 02a and 03a may start from the head of `epic/the-rig-holds-together` before that merge. If the last checkpoint sends back a fix to the inspection page, piece 02a merges it in.

## Authority

As in the epics before it, unless the operator says otherwise: the orchestrator may merge a reviewed child into the epic branch. Merging the epic into the default branch is the operator's. This epic publishes nothing: it is seen on a served build.

## Acceptance

1. The bar's first, third and fourth items, each by its check, on the merged epic branch, in piece 11.
2. An independent reading of the result against `issue.md`, by a reviewer that built none of it, who uses the site with a keyboard only and with a screen reader's view of the page.
3. The operator uses the site as a visitor would, by the scenario in `issue.md`, on their own laptop. It is the bar's second item, it follows piece 11, and it closes the epic. What they send back goes to piece 12.

One earlier point where the operator can accept part of the work: **the first climb**, after piece 05. What it asks for goes to piece 05a.

## The pieces

| # | Piece | Executor | Reviewer | Depends on | May write | Done when |
|---|---|---|---|---|---|---|
| 01a | The climb: `the-climb.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | none | `docs/features/` | The ten stops as one scroll: where it pauses, the altimeter, the modes, the level's names, and what a wheel, a trackpad, a key and a link each do. Every rule has a scenario a test can run. `moving-between-places` says what changes when it is seen in the site |
| 01b | Loading: `while-the-rig-loads.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | The picture first, the live Rig's arrival over it, and each way it can fail, with scenarios as in 01a |
| 01c | The stops: `the-legs-stop.yml`, `the-cabins-stop.yml`, `the-mast-stop.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | What each shows and names, as short as `the-bench-stop.yml`. That document and `the-landing-stops` say what changes in the site |
| 01d | Up close: `a-part-up-close.yml`, `a-leg-or-a-rack.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | Choosing a part, its view, its plate, the turn and the way back; a leg from the side with its pods named; a rack with its tools tagged |
| 01e | The wires and the workspace in the site | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | `a-traced-wire` and `the-workspace-opens` say where their controls stand in the page and what the address does. No rule the operator accepted changes |
| 01f | The ground: `the-ground-and-the-night.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | The arrival, night falling, the walk, and standing it still |
| 01g | The manifest: `the-manifest.yml` | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a | The same | The Rig lifted apart, the list and its filter |
| 02a | The live stage, under the inspection page | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | none | New files `src/scene/live/`; `src/scene/checkpoint.js`, `checkpoint-steps.js`, `picture-fade.js`, `pace.js`; under `tests/scene/`, new files only: `live-motion.mjs`, the motion check, and `live-stage.test.mjs`; `src/scene/stage.js` and `frames.lock.json` only as the table below says | A live stage meets the `Stage` interface of `the-scene.yml`. The behaviour in `checkpoint.js` has moved into it, one module each for flights, the turn, the container and the pulse. The inspection page runs on it with every one of its tests passing unchanged. A test shows that the live stage draws at the cap in `src/scene/buffer-cap.js`, and fails if none is passed. A committed script measures the same flights, turn, container sequence and pulse before and after, and they agree |
| 02b | Live in the site, and how a view joins | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 02a, 03a | `src/rig/the-rig.ts`, `host.ts`, `stage.ts`, `Page.astro`; new `src/rig/load.ts`, `src/rig/state.ts` | The host gives the live stage to a desk window with WebGL 2 and frames to the rest, and the site's suites pass over both. `reduce` handles every event the design names: go, turn, walk, stand still and filter, each with a test. A view adds its controls from its own module, and the container's player no longer asks which stage it is on. The idle script's loading is in `load.ts`. After this piece no view needs to write `the-rig.ts` or `Page.astro` |
| 03a | The tour split | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | none | `src/rig/tour.ts`, new `src/rig/views/` | `tour.ts` is one module for each view: callouts, a part's plate, wires, the workspace, the manifest, the climb and the ground. Nothing seen changes: the site's suites pass with no test edited, and the built pages are the same but for the script |
| 03b | The furniture | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01a, 02b | `src/rig/Page.astro`, `src/rig/rig.css`, `src/rig/views/climb` | On the desk the Rig fills the window. The wordmark, the three modes, the altimeter, the level's names and the wire legend stand where `DESIGN.md`, Layout, says, each a real link or button, over both stages. At 1,024 pixels wide nothing covers anything else |
| 04 | Loading, and what happens without it | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01b, 02b | `src/rig/load.ts`, `src/rig/host.ts`, `src/rig/frames-stage.ts`; `tests/site/container-steps.spec.ts` and new specs; the weight check under `scripts/` | The picture and words paint first; the live Rig fades in over the picture with no jump; the status line says so. WebGL refused, the context lost, a window resized across a threshold and reduced data each end where `the-host` says, at the same place. A check on the strict build holds the three weights. Issue 68 is closed by its own two conditions: the fetch test counts requests at the server and passes in all three engines, and in WebKit each picture is fetched once |
| 05 | The climb by scroll | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01a, 01c, 03b | `src/rig/views/climb`, `src/rig/navigator.ts`, the live stage's flights, new `tests/site/climb-reading.mjs` | On the desk the page scrolls natively and the camera follows it through the ten stops, pausing at each. The altimeter, the address and the callouts keep up. Back returns to the height it left. With reduced motion the stops change without flight. Every scenario of `the-climb` passes. `climb-reading.mjs` climbs the front page of a strict build in the machine's own Chrome, from the ground to the masthead, and prints the mean and the 95th percentile of the frame time between each two stops, with the build, the renderer and the buffer's size |
| 05a | The climb, tuned | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 05 and the first climb, only if a change is asked for | As 05; `docs/features/the-climb.yml`, by the design lead | Each thing the operator said is answered in `the-climb` by the design lead and built. They have tried it again, or said they need not |
| 06 | Parts, legs and racks | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01c, 01d, 02b | `src/rig/views/` for callouts and plates, the live stage's turn | A part is chosen in the picture, by its callout or by keyboard; the camera flies there; its plate opens clear of it; closing returns. A drag turns the view with the callouts following. A leg's pods and a rack's tools are named. Every part of the parts list can be reached this way, shown by a test over the whole list |
| 07 | Wires and the workspace | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01e, 02b | `src/rig/views/` for wires and the workspace, `src/rig/step-player.ts`, the live stage's container and pulse | A wire is traced in the live Rig with its steps beside it. The container opens, plays, pauses and takes any step, from its panel in the page. 02a's script gives the same figures at the site's addresses as on the inspection page. The label that starts the agents again at step 11 says what it does |
| 08 | The arrival and the night walk | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01f, 04, 05 | `src/rig/views/ground`, a new module of the live stage; `src/scene/stage.js` and `frames.lock.json` only as the table below says | The Rig walks its last steps in and plants its feet. Left alone at the ground, night falls and it sets off; anything the visitor does brings it back; one control stands it still, and says so. With reduced motion there is no walk. Every scenario of `the-ground-and-the-night` passes |
| 09 | The manifest | Claude Opus 5.6, `medium` | Claude Opus 5.6, `high` | 01g, 06 | `src/rig/views/manifest` | Opening it lifts the four levels apart with their wires attached. Every part is listed and can be filtered. Choosing one puts the Rig together and flies to it. Every scenario of `the-manifest` passes |
| 10 | Checkpoint: the site assembled | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 04, 05, 05a if it ran, 06 to 09; stage 3's 08, and its 08a if it runs, for the cap that ships | Anything a repair needs, `design/proof/benchmark/` | One strict build does all of it. The site's suite passes over both stages in Chromium, and in Firefox and WebKit. The scenario in `issue.md` is recorded end to end. The design lead has used it, live, from the ground to the masthead. The Radeon 610M has read this head at the cap that ships, by the inspection page's benchmark and by the climb of the front page, and both are recorded, inside 20 and 33.4 ms or over. The three weights are recorded the same way. If this epic closes second, the checks under "Beside stage 3" are run |
| 10a | Inside the limits | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 10, only if a figure it recorded is over | What costs the time in `src/rig/`; `src/scene/buffer-cap.js` and its row in `docs/technical-designs/the-scene.yml`; how the scene's files are fetched; `design/proof/benchmark/`; the bodies in `src/scene/levels/` and `frames.lock.json`, only once stage 3 has closed | If the page's own work is what is over, that is brought down first. If the scene is, the cap is lowered to the next size, but not below 3 megapixels; past that, detail comes off the parts that are always small. While stage 3 is open that is its 13a's work: 10a hands it the figure, waits for that epic to close, merges it in and reads again. Once stage 3 has closed, 10a does it. If the cap goes below 4, the operator is shown both sizes at the acceptance and may send it back. For the script's weight, the bodies are split by level, so that the level a page opens on is fetched first. What was over is read again and is inside |
| 11 | Checkpoint: the site checked | Claude Opus 5.6, `high` | Claude Opus 5.6, `xhigh` | 10, and 10a if it ran | `tests/results/` | The bar's first, third and fourth items pass at one named commit, and the build for the operator is served. For the third, the last reading was made at that commit, or nothing a frame draws has changed since. It does not wait for their acceptance |
| 12 | What the operator sends back | As the view's piece | As the view's piece | 11 and the acceptance, only if anything is sent back | As the view's piece; for the cap, as 10a | Each point is closed in the view it belongs to, the checks of 11 it touches pass again, and the operator has seen it. If they send back the cap, it goes as in stage 3's piece 15: detail comes off by 10a's rule, the scene is read again at the larger size, and the smaller one stands if that is still over |

Every piece from 03b on also writes the specs for its own view under `tests/site/`. No piece writes a camera or a wire, and only 10a and 12 may write a body, once stage 3 has closed.

Why these executors and reviewers:

- **Claude Opus 5.6 throughout**, at the operator's word. `xhigh` for the live stage and its place in the site, which everything stands on, for the climb, where the feel is decided, and for the checkpoint where the branches meet. `medium` for the manifest, whose lifting apart is built and whose list is specified.
- **A reviewer is always a fresh thread that built none of it.** Its brief gives the issue, the feature document and the pull request, and not the executor's opinion of the result.
- **The design lead judges what is seen and felt**: every piece with something on screen is used by them, live, before it merges.
- **What is lost** is a reader from another provider. The scenarios are tests, which helps. When another provider's allowance returns, piece 11's reviewer is the first place to use it, then piece 02a's result, which can be read after it has merged.

## The feature documents

Nine are written and five are revised, in pieces 01a to 01g. The order is the order in which they are read, so the first builders are not held up. `joints-and-fittings` needs no change.

One question `the-climb` must settle: a flight takes its time from the distance it covers, and a scroll takes its pace from the visitor's hand. It says where one gives way to the other, as when a visitor clicks the altimeter and then scrolls.

## Files more than one piece writes

| File | Pieces | Rule |
|---|---|---|
| `src/scene/checkpoint.js`, `checkpoint-steps.js`, `picture-fade.js`, `pace.js` | 02a | 02a alone. After it, the inspection page holds only its list of views, its pace controls and the benchmark. The buffer's cap is not among these: it has a file of its own, `src/scene/buffer-cap.js`, which is made before either epic starts. The live stage reads it, and stage 3 writes it. Pieces 10a and 12 here are the exceptions |
| The live stage's modules, `src/scene/live/` | 02a, then one each | 05 writes flights, 06 the turn, 07 the container and the pulse, 08 a new one for the walk |
| `src/rig/tour.ts` and `src/rig/views/` | 03a, then one view each | As the "May write" column says |
| `src/rig/the-rig.ts`, `state.ts`, `stage.ts` | 02b | 02b alone. A view that finds it needs an event or a hook that is not there reports it, and the orchestrator has 02b's executor add it as a change of its own |
| `src/rig/Page.astro` | 02b, then 03b | In sequence |
| `src/rig/rig.css` | 03b | 03b alone. A later piece adds its view's styles in a file of its own |
| `src/rig/host.ts` | 02b, then 04 | In sequence |
| `src/rig/frames-stage.ts`, `tests/site/container-steps.spec.ts` | 04 | 04 alone, for issue 68. 07 adds the live container's scenarios as a spec of its own |
| `src/rig/navigator.ts` | 05 | 05 alone |
| `src/scene/stage.js`, `camera.js`, `motion-paths.js` | 02a, then 08 | Only if they must. Each is in the lock on the pictures, as "Beside stage 3" says. Stage 3's horizon piece may also need `stage.js` for the night: the orchestrator of whichever comes second is told |
| `frames.lock.json` | 02a, 08, 10, 10a, 12 | 02a and 08 only if they had to change a file the lock covers, as "Beside stage 3" says, and never both at once. 10 for a repair, or when this epic closes second. 10a and 12 only where they take detail off a body |
| `src/scene/levels/` | 10a, 12 | Stage 3's while it is open. After it has closed, 10a and 12 may take detail off the parts that are always small, and nothing else |
| `src/scene/views/`, `src/scene/wires/` | None | Nobody's |
| Anything else | 10 | Alone, after everything before it has merged |

## Review

- **A piece is reviewed on the strict build**, with the epic head merged in, and not on the development server alone.
- **Two fix rounds on one rule, then the rule goes back to the design lead.**
- **Motion is judged live, on the page's own clock.** A stepped clock or a set of stills may find a fault. It is never what says a move is right.
- **The scripted check for motion** that the design lead has used by hand, which steps through a flight and measures it, is committed in piece 02a beside the scene's tests, since every piece after it needs one.

## What this needs from the last checkpoint

The feature documents, 02a and 03a can start without it. Asked of checkpoint 14 of the Rig holds together:

| Needed | For | If it differs from what is expected |
|---|---|---|
| The suites' results on the inspection page at the fixed head | Piece 02a, whose proof is that the same tests pass before and after | A test that fails there is fixed in the old epic, and not carried into the move |
| The Radeon 610M's reading | The cap the live stage draws at | It came on 2026-12-24. The container's step 11 is over the mean by 0.3 ms at 6 megapixels, on frames that do not draw the index. Stage 3's piece 08 read it again on 2026-12-25 and set the cap at 4, and that file, `src/scene/buffer-cap.js`, is on this epic's branch. The reading at piece 10 is made at the cap that ships. That reading found two things a smaller cap does not help, and piece 10 looks at both: submitting a frame on the climb takes 13.1 to 14.1 ms on average of the 16.7 there are, and the first picture after a cold start came at 1.45 seconds, where it had been 0.62 |
| What the operator says of the motion at acceptance | Pieces 02a and 05 | A changed pace is one line of values, and is taken in whenever it comes |

It does not need the phone check, which gates stage 5.

## Where each follow-up goes

| Follow-up | Goes to |
|---|---|
| The live scene mounted in the site's pages | This epic |
| The Radeon's pause as the Rig first appears, now in a page that is also loading | 04, measured on the production build |
| "Walk on", the label that starts the agents again at the container's step 11, reads oddly | 07 |
| At 1,024 pixels wide the long label of the agent tools' rack covers the Beholder's platform | 03b for what stands round the view, 06 for the callout |
| Pictures fetched twice in WebKit, and a fetch test that misreads Firefox's cache: [issue 68](https://github.com/wyrd-company/rig.wyrd.team/issues/68) | 04 |
| Numbered marks for a place's callouts on the reading page's still | Not here: the look of the pages, stage 6 |

## What is left out, and where it goes

| Left out | Goes to | Why |
|---|---|---|
| The phone's climb by scroll | Stage 5 | It is made from frames, and waits on the phone check. Piece 05's split of scroll from camera is written so that stage 5 can put a cross-fade where the desk has a flight |
| The look of the reading page, the notes and a part's page | Stage 6, which can start once piece 03b has merged | This epic places what stands over the Rig, in the look `DESIGN.md` already sets, and leaves the written page as it is |
| New words | Nowhere | The copy has them. A control that needs a word it does not have is reported to the design lead |
| Sound, and a story told across the whole Rig | Nowhere | `docs/concepts/the-rig.yml`, `exclusions` |

## Risks to the plan

| Risk | What is done about it |
|---|---|
| Climbing by scroll fights the hand | The operator tries the proof's climb before piece 05 starts, and the site's own as soon as 05 has merged. If it fails, the altimeter and the keys still climb by flight, and the scroll is redesigned without holding up 06 or 07 |
| The move of the live behaviour changes what was accepted | The inspection page runs on the moved code, and one script measures the same flights, turn, sequence and pulse on both sides |
| The first paint waits for the Rig | The script is a separate chunk, asked for when idle. The check on the strict build fails if the page, its style and its picture pass 150 kB together, or the fonts 55 kB |
| The script passes 450 kB as the parts are finished | 04 reports the figure and what is left. Whichever epic closes second measures it with both in, and its piece 10a, or stage 3's 13a, splits the bodies by level if it is over |
| The page and the scene together cost more than the scene alone | 10 reads the site's own page on the Radeon 610M, and not only the inspection page. Blurs and large see-through panels over the canvas are not used |
| Two ways to be at a place, by scroll and by address, disagree | One function changes the state, `reduce`. The navigation suite runs over the live stage, with Back, Forward, reload and choices made faster than pages arrive |
| Stage 3 changes the pictures under a test | A test here names parts and places, and compares no picture |

## When the operator is asked

| When | Piece | Asked for | What it gates |
|---|---|---|---|
| As soon as they have five minutes; it can be with the last epic's acceptance | Before 05 | Scroll the proof's climb, at `/proof/` on the inspection build, from the ground to the masthead and back, on their own trackpad. Where does it fight you? Judge the feel, and not the look, which is older than the Rig is now. The design lead expects the pauses at the stops to be the question | Nothing is stopped. The answer goes into `the-climb` if it comes before 05 starts, and into the next look if not |
| The climb is in the site | After 05 | The first climb: the same, on the real pages | Piece 05a, if they ask for a change. Nothing else waits |
| The site is checked | After 11 | Acceptance: the scenario in `issue.md` on their own laptop, by trackpad and by wheel, and a phone to see that it is as it was | The epic's close, and piece 12 if anything is sent back |

The first climb can share a sitting with stage 3's five samples, if the two epics are at the same point. The acceptance is a sitting of its own.

## What the orchestrator runs

The benchmark on the Radeon 610M, through an agent on that machine, by the steps in the last epic's piece 14. Once at 10, at the cap that ships, on two pages of the same commit: the inspection page's benchmark, and the site's front page climbed from the ground to the masthead by piece 05's `climb-reading.mjs`. Again after 10a if it ran. The design lead records both in `docs/spikes/frame-time-on-the-laptop.yml`. It is run again at 11 only if something has changed that it would show.

## Before work starts

One small change, on the default branch, before this epic's branch is cut: the buffer's cap gets a file of its own, as `design/epics/the-parts-finished/epic.md` says under the same heading. The feature documents, 02a and 03a do not wait for it: 02a merges it in. The rest starts when the Rig holds together is accepted and on the default branch.
