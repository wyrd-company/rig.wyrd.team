# Epic: the live Rig in the site's pages

This is the plan for stage 4 of rig.wyrd.team. It is written as the epics before it were. Nothing here is on a board or dispatched: the orchestrator builds the board from this plan.

## Goal

`issue.md`, to be raised as an issue on `wyrd-company/rig.wyrd.team`. In one line: a visitor on a desktop opens any address of the site and meets the live Rig, which they climb by scrolling, turn by dragging and open by choosing, while every address stays a page that reads without it.

## Bar

Four things, each a check or a judgement that is named:

1. **Every scenario of the feature documents passes** on the strict build, over the live stage and, where the scenario is about both, over the frames stage.
2. **The operator accepts how it moves**, by hand, on a trackpad and with a wheel.
3. **The budgets hold** on the production build: 150 kB before the picture paints; 1 MB before the Rig can be used, of which 450 kB is script; 20 ms mean and 33.4 ms at the 95th percentile on the Radeon 610M.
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

**Project**, with the riskiest thing early. Two things could undo this stage. One is technical: the live behaviour sits in the inspection page's script and has to move behind the interface without changing what the operator accepted. That is piece 02, first. The other is the feel of climbing by scroll, which nobody has judged by hand. That is asked before any of it is built, on the proof, and again as soon as the site can do it.

Three things are shaped by the epics before it:

- **The design comes first, as its own piece.** Piece 01 writes one feature document for each view that has none.
- **The contract is its own piece.** Piece 02 ends when the inspection page itself runs on the new live stage. Then there is one copy of the behaviour, and the operator's accepted motion can be compared before and after.
- **One file, one writer.** `src/rig/tour.ts` holds everything over the picture. Piece 03 splits it by view before anyone adds to it.

Two checkpoints: `10-the-site-assembled` and `11-the-site-checked`.

The graph:

```text
01 the feature documents ─────┬──────────────────────────┐
02 the live stage ──┬─────────┼─ 04 loading, and what    │
                    │         │   happens without it ────┼───────────────┐
03 the tour split,  ├─ 05 the climb by scroll ───────────┼─ 08 arrival ──┤
   and the furniture│         │   │                      │   and night    │
                    │         │   └ the operator's       │   walk         ├─ 10 the site ── 11 the site ── the operator's
                    │         │     first climb          │               │     assembled     checked       acceptance
                    ├─ 06 parts, legs and racks ─────────┼─ 09 the ───────┤
                    └─ 07 wires and the workspace ───────┘   manifest     │
                                                                          ┘
```

The order of work:

1. Pieces 01, 02 and 03 together. Piece 02 needs no feature document that is not already written: it moves behaviour that exists. Piece 03 needs piece 01's `the-climb` before its furniture, and not before its split.
2. Pieces 04, 05, 06 and 07 side by side, once 02 and 03 have merged and each one's document has. They write different files.
3. Piece 08 after 04 and 05, since arrival is what loading hands over to and the walk stops when the climb starts. Piece 09 after 06, since choosing a row flies to a part.
4. Piece 10 alone, then 11 alone, then the operator's acceptance.

How many at once: up to four here. With the parts being finished at the same time, seven across the two epics is the most the design lead can review well, and all of them share one queue for builds and browsers.

## Beside stage 3

This epic and `design/epics/the-parts-finished/` can run at the same time. The roadmap says finishing a level does not touch how the scene is mounted, and that holds for the files, with these points to watch:

- **The lock on the pictures.** `frames.lock.json` covers `src/scene/stage.js`, `camera.js`, `motion-paths.js`, and `routes.ts`, `shots.ts` and `frame-fit.ts` in `src/rig/`. `checkpoint.js` and its helpers, and the rest of `src/rig/`, are not in it. So a piece here that keeps to new files and `src/rig/` leaves the pictures as they are. One that has to change a locked file renders both sets, shows that no picture changed, and commits the lock.
- **No camera is added or moved here**, so what counts as a part's nearest view stays as stage 3 is judging it. If the live window shows a part nearer than any still does, the design lead is told, and stage 3's table takes the view in.
- **The weight of the script.** Finished bodies are code. The 450 kB is shared by both epics: piece 04 reports what is left, and piece 11 measures it again with stage 3's bodies if they have merged.
- **Whichever epic closes second** merges the default branch into itself and renders both sets before its last checkpoint.

## What the operator decided

- **The Rig's element is a plain custom element**, not a framework component. Decided 2026-12-24. `the-scene.yml`, `the-element-and-the-stack`, already describes it and gives the reason; piece 01 records the decision there.
- **The pace of a flight, the 40 degree arc of a drag, and the container's twelve steps** were accepted on the inspection page. They move into the site unchanged.
- **Three modes, in the words of the design**: Climb, Wires and Manifest.

## Target branch

`epic/the-live-rig-in-the-pages`, cut from the default branch once the Rig holds together has merged there. Each child integrates into it by pull request. Pieces 01 and 02 may start from the head of `epic/the-rig-holds-together` before that merge. If the last checkpoint sends back a fix to the inspection page, piece 02 merges it in.

## Authority

As in the epics before it, unless the operator says otherwise: the orchestrator may merge a reviewed child into the epic branch. Merging the epic into the default branch is the operator's. This epic publishes nothing: it is seen on a served build.

## Acceptance

1. The bar's four items, each by its check, on the merged epic branch, in piece 11.
2. An independent reading of the result against `issue.md`, by a reviewer that built none of it, who uses the site with a keyboard only and with a screen reader's view of the page.
3. The operator uses the site as a visitor would, by the scenario in `issue.md`, on their own laptop. It closes the epic.

One earlier point where the operator can accept part of the work: **the first climb**, after piece 05.

## The pieces

| # | Piece | Executor | Reviewer | Depends on | Done when |
|---|---|---|---|---|---|
| 01 | The feature documents, one per view | The design lead, Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | none | The nine documents listed below are written, each with scenarios a test can run and the callouts, controls and states of its view. The six that exist say what changes when the site, and not the inspection page, is where they are seen |
| 02 | The live stage | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | none | A live stage meets the `Stage` interface. The behaviour in `checkpoint.js` has moved into it, and the inspection page runs on it with every one of its tests passing. The host gives it to a desk window with WebGL 2, and frames to the rest. The operator's accepted motion is unchanged, shown by the same script run before and after |
| 03 | The tour split, and the furniture | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01's `the-climb`, for the furniture | First, as a change of its own that alters nothing seen: `tour.ts` is one module per view. Then the Rig fills the window, with the wordmark, the three modes, the altimeter, the level's names and the wire legend placed as `DESIGN.md`, Layout, says, each a real link or button. It works over frames, so it does not wait for 02 |
| 04 | Loading, and what happens without it | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01, 02 | The picture and words paint first; the script comes when the browser is idle; the live Rig fades in over the picture with no jump; the status line says so. WebGL refused, the context lost, a window resized across a threshold and reduced data each end where `the-host` says, at the same place. A check on the strict build holds the three weights |
| 05 | The climb by scroll | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `high` | 01, 02, 03 | On the desk the page scrolls natively and the camera follows it through the ten stops, pausing at each. The altimeter, the address and the callouts keep up. Back returns to the height it left. With reduced motion the stops change without flight |
| 06 | Parts, legs and racks | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01, 02, 03 | A part is chosen in the picture, by its callout or by keyboard; the camera flies there; its plate opens clear of it; closing returns. A drag turns the view with the callouts following. A leg's pods and a rack's tools are named. Every part of the parts list can be reached this way |
| 07 | Wires and the workspace | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 01, 02, 03 | A wire chosen from the legend is traced in the live Rig with its steps beside it. The container opens, plays, pauses and takes any step, from its panel in the page. Both do what they do on the inspection page, at the site's own addresses |
| 08 | The arrival and the night walk | Claude Opus 5.6, `high` | Claude Opus 5.6, `high` | 04, 05 | The Rig walks its last steps in and plants its feet. Left alone at the ground, night falls and it sets off; anything the visitor does brings it back; one control stands it still, and says so. With reduced motion there is no walk |
| 09 | The manifest | Claude Opus 5.6, `medium` | Claude Opus 5.6, `high` | 06 | Opening it lifts the four levels apart with their wires attached. Every part is listed and can be filtered. Choosing one puts the Rig together and flies to it |
| 10 | Checkpoint: the site assembled | Claude Opus 5.6, `xhigh` | Claude Opus 5.6, `xhigh` | 04 to 09 | One strict build does all of it. The suites run over both stages in Chromium, and the site's suite in Firefox and WebKit. The scenario in `issue.md` is recorded end to end. The design lead has used it, live, from the ground to the masthead |
| 11 | Checkpoint: the site checked | Claude Opus 5.6, `high` | Claude Opus 5.6, `xhigh` | 10 | The bar's four items each pass, the second by the operator's hand |

Why these executors and reviewers:

- **Claude Opus 5.6 throughout**, at the operator's word. `xhigh` for the live stage, which everything stands on, for the climb, where the feel is decided, and for the checkpoint where the branches meet. `medium` for the manifest, whose lifting apart is built and whose list is specified.
- **A reviewer is always a fresh thread that built none of it.** Its brief gives the issue, the feature document and the pull request, and not the executor's opinion of the result.
- **The design lead judges what is seen and felt**: every piece with something on screen is used by them, live, before it merges.
- **What is lost** is a reader from another provider. The scenarios are tests, which helps. When another provider's allowance returns, piece 11's reviewer is the first place to use it, then piece 02's result, which can be read after it has merged.

## The feature documents piece 01 writes

Each is delivered when it is ready, in this order, so that the first pieces are not held up.

| Document | View | Read by |
|---|---|---|
| `the-climb.yml` | The ten stops as one scroll: where it pauses, the altimeter, the modes, the level's names, what a wheel, a trackpad, a key and a link each do | 03, 05 |
| `while-the-rig-loads.yml` | The picture first, the live Rig's arrival over it, and each way it can fail | 04 |
| `a-part-up-close.yml` | Choosing a part, its view, its plate, the turn, and the way back | 06 |
| `a-leg-or-a-rack.yml` | A leg from the side with its pods named; a rack with its tools tagged | 06 |
| `the-legs-stop.yml`, `the-cabins-stop.yml`, `the-mast-stop.yml` | What each of these stops shows and names. As short as `the-bench-stop.yml` | 05, 06 |
| `the-ground-and-the-night.yml` | The arrival, night falling, the walk, and standing it still | 08 |
| `the-manifest.yml` | The Rig lifted apart, the list and its filter | 09 |

The six that exist are revised only where they name the inspection page: `a-traced-wire`, `joints-and-fittings`, `moving-between-places`, `the-bench-stop`, `the-landing-stops` and `the-workspace-opens`.

One question they must settle: a flight takes its time from the distance it covers, and a scroll takes its pace from the visitor's hand. `the-climb` says where one gives way to the other, as when a visitor clicks the altimeter and then scrolls.

## Files more than one piece writes

| File | Pieces | Rule |
|---|---|---|
| `src/scene/checkpoint.js`, `checkpoint-steps.js`, `picture-fade.js`, `pace.js` | 02 | 02 alone. After it, the inspection page only holds its list of views, its pace controls and the benchmark |
| The live stage's own files | 02, then by view | 02 leaves one module each for flights, the turn, the container and the pulse. 05 writes the first, 06 the second, 07 the last two |
| `src/rig/tour.ts` | 03 | 03 splits it, then each later piece writes its own view's module |
| `src/rig/host.ts` | 02, 04 | In sequence |
| `src/rig/the-rig.ts` | 02, 04, 05, 08 | 02 first, then 04 and 05, then 08. Of 04 and 05, the second to be ready merges the first in |
| `src/rig/navigator.ts` | 05 | 05 alone |
| `src/rig/Page.astro`, `src/rig/rig.css` | 03 | 03 alone. A later piece adds its view's styles in a file of its own |
| `src/scene/stage.js`, `camera.js`, `motion-paths.js` | 02, 08 | Only if they must. Each is in the lock on the pictures, as "Beside stage 3" says. Stage 3's horizon piece may also need `stage.js` for the night: the orchestrator of whichever comes second is told |
| `src/scene/levels/`, `src/scene/views/cameras.scene.js` | None | Stage 3's |
| Anything | 10 | Alone, after everything before it has merged |

## Review

- **A piece is reviewed on the strict build**, with the epic head merged in, and not on the development server alone.
- **Two fix rounds on one rule, then the rule goes back to the design lead.**
- **Motion is judged live, on the page's own clock.** A stepped clock or a set of stills may find a fault. It is never what says a move is right.
- **The scripted check for motion** that the design lead has used by hand, which steps through a flight and measures it, is committed in piece 02 beside the scene's tests, since every piece after it needs one.

## What this needs from the last checkpoint

Pieces 01 and 02 can start without it. Asked of checkpoint 14 of the Rig holds together:

| Needed | For | If it differs from what is expected |
|---|---|---|
| The suites' results on the inspection page at the fixed head | Piece 02, whose proof is that the same tests pass before and after | A test that fails there is fixed in the old epic, and not carried into the move |
| The Radeon 610M's reading | The room left for the page's own work over the scene | If the container's step 11 is over, the buffer's cap is lowered first, and the live stage takes the lower cap |
| What the operator says of the motion at acceptance | Pieces 02 and 05 | A changed pace is one line of values, and is taken in whenever it comes |

It does not need the phone check, which gates stage 5.

## Where each follow-up goes

| Follow-up | Goes to |
|---|---|
| The live scene mounted in the site's pages | This epic |
| The Radeon's pause as the Rig first appears, now in a page that is also loading | 04, measured on the production build |
| "Walk on", the label that starts the agents again at the container's step 11, reads oddly | 07 |
| At 1,024 pixels wide the long label of the agent tools' rack covers the Beholder's platform | 06 |
| Numbered marks for a place's callouts on the reading page's still | Not here: the look of the pages, stage 6 |

## What is left out, and where it goes

| Left out | Goes to | Why |
|---|---|---|
| The phone's climb by scroll | Stage 5 | It is made from frames, and waits on the phone check. Piece 05's split of scroll from camera is written so that stage 5 can put a cross-fade where the desk has a flight |
| The look of the reading page, the notes and a part's page | Stage 6, which can start once piece 03 has merged | This epic places what stands over the Rig, in the look `DESIGN.md` already sets, and leaves the written page as it is |
| New words | Nowhere | The copy has them. A control that needs a word it does not have is reported to the design lead |
| Sound, and a story told across the whole Rig | Nowhere | `docs/concepts/the-rig.yml`, `exclusions` |

## Risks to the plan

| Risk | What is done about it |
|---|---|
| Climbing by scroll fights the hand | The operator tries the proof's climb before piece 05 starts, and the site's own as soon as 05 has merged. If it fails, the altimeter and the keys still climb by flight, and the scroll is redesigned without holding up 06 or 07 |
| The move of the live behaviour changes what was accepted | The inspection page runs on the moved code, and one script measures the same flights, turn, sequence and pulse on both sides |
| The first paint waits for the Rig | The script is a separate chunk, asked for when idle. The check on the strict build fails if the page's own weight passes 150 kB |
| The script passes 450 kB as the parts are finished | 04 reports the figure and what is left. If it is passed, bodies are split by level and the level the page opened on comes first, which `loading` already describes |
| The page and the scene together cost more than the scene alone | 10 reads the site's own page on the Radeon 610M, and not only the inspection page. Blurs and large see-through panels over the canvas are not used |
| Two ways to be at a place, by scroll and by address, disagree | One function changes the state, `reduce`. The navigation suite runs over the live stage, with Back, Forward, reload and choices made faster than pages arrive |
| Stage 3 changes the pictures under a test | A test here names parts and places, and compares no picture |

## When the operator is asked

| When | Piece | Asked for | What it gates |
|---|---|---|---|
| As soon as they have five minutes; it can be with the last epic's acceptance | Before 05 | Scroll the proof's climb, at `/proof/` on the inspection build, from the ground to the masthead and back, on their own trackpad. Where does it fight you? Judge the feel, and not the look, which is older than the Rig is now. The design lead expects the pauses at the stops to be the question | Nothing is stopped. The answer goes into `the-climb` if it comes before 05 starts, and into the next look if not |
| The climb is in the site | 05 | The first climb: the same, on the real pages | The tuning of the pauses, before 10 |
| The site is checked | 11 | Acceptance: the scenario in `issue.md` on their own laptop, by trackpad and by wheel, and a phone to see that it is as it was | The epic's close |

The last two can share a sitting with stage 3's if the two epics are at the same point: the first climb beside the first sitting on the samples, and this acceptance beside that one.

## What the orchestrator runs

The benchmark on the Radeon 610M, through an agent on that machine, by the steps in the last epic's piece 14. Once at 10, on two pages of the same commit: the inspection page's benchmark, and the site's front page climbed from the ground to the masthead by a script. The design lead records both in `docs/spikes/frame-time-on-the-laptop.yml`. It is run again at 11 only if something has changed that it would show.

## Before work starts

Nothing for pieces 01, 02 and 03's split. The rest starts when the Rig holds together is accepted and on the default branch.
