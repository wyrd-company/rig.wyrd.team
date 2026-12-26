# The Rig: design map

This is the index of the design of rig.wyrd.team. It says what is settled and where each decision is written, what is not known yet and how each unknown gets settled, and what was ruled out. It points at the design documents and does not restate them.

## Where the design is going

The design is ready to plan a build from when these exist and have been reviewed:

- the concepts of the Rig, its levels and its wires (written: `docs/concepts/`);
- the visual language (written: `DESIGN.md`);
- the voice, and a plate for every part (written: `design/copy/`, 173 plates);
- the Rig drawn to its finish in a browser (written: `src/proof/`, with the opened cabin and Xolotl at their finish and the rest at sketch detail);
- the technical design (written: `docs/technical-designs/`, three documents; reviewed once, revised, and resting on three spikes);
- the phone's Rig built from frames (proven as a spike in `src/proof/`; four framings and the phone's tag layout are not at the finish);
- one feature document for each view, with the interaction as scenarios (waits on the scene assembled from the parts list, and on what the operator says of its layout, views and climb at that checkpoint).

The first milestone is done. Its plan is in `design/epics/scene-from-the-parts-list/`: the scene made from the parts list, with both frame sets rendered from it. The operator accepted it on 2026-12-15, after climbing the assembled Rig and reading it on the Radeon 610M, and said of it: "I think overall it works, it just needs polish."

What is waiting: the polish. Its plan is in `design/epics/the-rig-holds-together/`, in sixteen pieces with two checkpoints. It answers the operator's critique point by point, and finishes no part. Nothing in it is on a board or dispatched. On 2026-12-15 the operator chose that every piece runs, a bounded drag to turn on the desk among them; one piece stays conditional. The benchmark on the Radeon 610M is no longer asked of the operator: the orchestrator runs it through an agent on that machine.

After the polish, two stages are planned and neither has started: the finish of every part, in `design/epics/the-parts-finished/`, and the live scene in the site's own pages, in `design/epics/the-live-rig-in-the-pages/`. They can run side by side.

What the operator is asked for after that, each at the stage it gates:

| Asked for | When | What it gates |
|---|---|---|
| Three choices in the polish's briefs: the bench's racks facing one side, the cabin's open wall, and the arc a drag may turn through | Piece 01 of the polish | Its pieces 04, 05b and 09, none of which starts before its answer is recorded |
| The pace of the camera, set with controls on the inspection page | After piece 08 of the polish | The values written into `DESIGN.md`. Nothing waits on it |
| Acceptance of the polish: a walk of the live scene on the inspection page with the critique list, the stills at phone size, and one marker on a physical phone | Piece 14 of the polish | The polish's close |
| The phone check, on an iPhone and an Android phone | With the polish's acceptance at piece 14, if it has not been made | The plan for the phone's climb: whether 780-pixel pictures are sharp enough. It does not gate the polish |
| May the Rig's element be a plain custom element | Answered on 2026-12-24: yes | Nothing more |
| Their critique of each level's look against the bar | In two sittings of the finishing stage: five samples, then every level | Each level's remaining parts, then its acceptance. Until then the accepted container and Xolotl frames are the working standard |
| The host, and where accepted frames are kept | Answered on 2026-12-24: Cloudflare Pages, and the public assets bucket under `rig.wyrd.team/frames` | Nothing more |
| Which sources a public site may link to | Answered on 2026-12-24, in four parts under "What the site may link to" below | Nothing more from the operator. The publication milestone does the work: `src/content/rig/links.yml` still marks the seven cited repositories not public |

### What the site may link to

The operator's answer of 2026-12-24, in four parts. None of it is in `src/content/rig/links.yml` yet: the publication milestone puts it there, and until then a source shows as text.

- **The seven repositories the site already cites** may all be links: `devcontainers`, `skills`, `workflows`, `workspace-ansible`, `workspace-dotfiles`, `workspace-template` and `kiroshi`.
- **Thirteen more public repositories** may be links, each the source of a part the Rig already shows: `menagerie`, `xolotl`, `wyrwood`, `trowel`, `toha`, `deck`, `seek-cli`, `beholder`, `gitpr`, `intentional-cli`, `agent-svgtools`, `t3code-client` and `gh-vault-agent-app-token`. Each needs a citation as well as an entry in `links.yml`: a source row in the parts list, or a line in the foundation note its part comes from.
- **Third-party tools and services** link to their own website, or to their repository where they have no website. The Rig shows 73 such parts, and each has an official address that was checked on 2026-12-24. The list of them goes to the piece that does this work.
- **Homelab**, the repository of the infrastructure, is public and may be linked, but only where it is still the only source that says what the part is, once third-party parts link to their vendors. Of the 42 parts that cite it, 11 keep it: the five legs, the feet, the keel, the owner marks, the Docker agent project, the Actions runner and the overlay deck. The other 31 move to the vendor's site or to the product repository of our own that describes them. Where such a pod stands is still said by the leg that carries it.

The piece that does this work has two more things to do. It adds every new source to `src/content/rig/links.yml` with `public: true` and its `confirmed` entry, since the build links nothing else. And it corrects the comment in `tests/site/build-links-out.spec.ts` that says Homelab's repository is not public, with the line under it that leaves Homelab out of the check.

Carried into the build as named items, not as work now:

- **The benchmark's gaps.** Fixed and committed on the third version: an interval over 750 ms and over five times the recent pace is a gap, left out of the figures; after ten in a row the slower pace is taken as the pace and the run is flagged. The design lead replayed the Radeon's slow stretches through it and all were removed and flagged. The frozen copy has not been rebuilt with it; it is rebuilt before the run at piece 10. Not tested on a graphics card.
- **The benchmark's peaks by kind of frame, and a label on any added load.** Both are conditions of piece 10.
- **The Rig pauses as it first appears.** Seen on both machines. For piece 1's contract and the arrival's feature document.
- **A stall every thirty seconds and two stretches at one frame a second on the Radeon machine.** Not the scene's, and not explained. Not pursued.
- **One feature document for each view.** The design lead's, after piece 10. The first two are written, because the piece that sets cameras needed them: `docs/features/the-landing-stops.yml` for the five landings and `docs/features/the-bench-stop.yml` for the bench. They say what each stop must show. The operator's critique of the assembled climb has since revised both, and three more were written for the polish, which are not about one view: `docs/features/joints-and-fittings.yml` for the keel's joints and the closed cabin, `docs/features/a-traced-wire.yml` for what makes a wire read as a cable, and `docs/features/moving-between-places.yml` for a flight's time and the turn by dragging. Three choices in them were the operator's, made on 2026-12-16: the bench's racks all face the visitor, the cabin's end is to be closed, and a drag turns the view 40 degrees each way. The second of the three no longer applies: on 2026-12-23 the operator approved a shipping container in place of that cabin, whose side is one wall that closes. `docs/features/the-workspace-opens.yml` is its feature document and `design/briefs/cabin.md` its brief. It is not built. What that decision changed is under "The workspace container" below.
- **The plan for the rest of the build:** the finish of the parts, the phone's scroll-driven climb, the look of the pages, publication. After the first milestone.

## What is settled

| Decision | Where it is written |
|---|---|
| The site is one machine, the Rig, seen from outside in open country | `docs/concepts/the-rig.yml` |
| Four levels and the ground, and what each holds | `docs/concepts/the-rig.yml`, `levels`; one concept for each level |
| Level 01, the host roles: five legs, pods, keel, OpenBao vault, NATS trunk, Xolotl | `docs/concepts/legs-and-keel.yml` |
| Level 02, workspaces and Dev Containers: cabin rack, cabins, crane and its lifting bar, the workspace container that opens, its six racks and its connection strip, Wyrwood, the three identities | `docs/concepts/cabins.yml` |
| Level 03, tools: five tool racks, four hoists, forty-four tools and commands as tagged fittings, five `gh` extensions, four landmark tools | `docs/concepts/workbench.yml` |
| Level 04, technique: lanterns, lantern lines, plumb line, pennants, Kaizen, and the five landings | `docs/concepts/rigging.yml` |
| Six wires, and every step of all six routes, each step at a part with a plate | `docs/concepts/wires.yml` |
| Five horizon lights, and where each one's line ends | `docs/concepts/the-rig.yml`, `horizon-lights` |
| The six racks inside the workspace container, and their units | `docs/concepts/cabins.yml`, `racks`; as drawn, `design/briefs/cabin.md` |
| The twelve steps the container is put together in, what plays and pauses them, the agents' lights and the flash limit | `docs/features/the-workspace-opens.yml` |
| Which wires enter the container, and where the two that do not enter it end | `docs/features/a-traced-wire.yml` |
| The ink line: always on a silhouette, on a crease only when it is long enough in the view | `DESIGN.md`, Elevation & Depth |
| The parts list is `design/copy/copy.yml`, checked by `design/copy/check.mjs` | `docs/risks/the-site-drifts-from-the-stack.yml` |
| The address of every thing, the page at each, and how the Rig takes its words from the page | `docs/technical-designs/content-and-pages.yml` |
| The scene: one state, one stage interface with two implementations, parts placed from the list, focus for any part, the budgets | `docs/technical-designs/the-scene.yml` |
| Frames: every view rendered from the live scene with each part's position, for stills, phones and browsers without WebGL | `docs/technical-designs/frames.yml` |
| The views: arrive, climb, look round, focus a level, select a part, open a cabin, trace a wire, climb the mast, pull apart, walk on, read without the Rig | `docs/concepts/the-rig.yml`, `features` |
| Every level, landing, wire and part has an address whose page carries its words | `docs/concepts/the-rig.yml`, `addresses` |
| The site is public | `docs/concepts/the-rig.yml`, description |
| Reading without leaving the site: plate, page, published foundation notes; then wyrd.foo and the source | `docs/concepts/the-rig.yml`, `reading-layer` |
| A desktop is the primary viewport; a phone gets an abbreviated Rig from authored frames and every word in full | `docs/concepts/the-rig.yml`, `viewports` |
| The site states its survey date, and a refresh regenerates the parts list | `docs/concepts/the-rig.yml`, `truth-to-the-stack` |
| The look: flat colour, ink outline, dusk; the palette, type, components and motion | `DESIGN.md` |
| The wordmark is the word WYRD, and there is no other mark | `DESIGN.md`, Typography |
| How a part is named | `docs/concepts/the-rig.yml`, `naming` |
| What a plate holds | `docs/concepts/the-rig.yml`, `plate`; `DESIGN.md`, Components |
| The voice | `DESIGN.md`, Voice & Content Strategy; `design/copy/voice.md` |
| What a phone shows, its layout and its byte budget | `docs/concepts/the-rig.yml`, `viewports`; `DESIGN.md`, Layout; `design/phone/notes.md` |
| The finish: Signal Moth's, taken as finish and restraint, not as subject or palette, and stated as six checks | `DESIGN.md`, Overview, Shapes, Do's and Don'ts |

### Where each foundation note lives on the Rig

| Note | On the Rig |
|---|---|
| `README.md`, how the pieces fit | The order of the four levels |
| `README.md`, where to follow a change; source revisions | The source link and survey date on every plate |
| `homelab.md`, hosts and workloads | The five legs and their pods; the keel and its owner marks |
| `homelab.md`, how a browser reaches a workspace | The ingress wire |
| `homelab.md`, how a workspace gets credentials | The OpenBao vault, Wyrwood, the credentials wire |
| `homelab.md`, events and telemetry | The events, model exchanges and telemetry wires |
| `workspaces.md`, how a workspace starts | The twelve steps, told in the operator's order and not the start order |
| `workspaces.md`, where configuration belongs | The Setup rack's plate |
| `workspaces.md`, what persists | The Projects and Repos racks |
| `devcontainers.md`, base image and startup | The devcontainer frame |
| `devcontainers.md`, Features in the workspace template | The units in the racks, and the Features tray |
| `devcontainers.md`, tests and publication | The line from the registry light to the lifting bar |
| `tools.md`, how tools are installed | The four hoists |
| `tools.md`, the four catalog sections | Four tool racks |
| `tools.md`, GitHub CLI extensions; workspace commands | The attachments on `gh`; the fifth rack |
| `development.md`, worktrees and GitHub identity | The keypad's three identities |
| `development.md`, instructions, skills and records | The pennants; the lanterns; the board, the Memory unit and `ledger` |
| `development.md`, how a change moves from goal to merge | The five landings on the mast |
| `development.md`, how multi-task work is coordinated | The Own landing's board and the two epic lanterns |
| `development.md`, working with upstream projects | The upstream lantern and its line to the GitHub light |
| `development.md`, sharing evidence and reaching operators | The Prove landing; the Deck horn |
| `development.md`, updates from Git pushes | The events wire's panel |
| `skills.md`, where guidance belongs; how the handbook is maintained | The skills repository's plate at the masthead |
| `skills.md`, how skills reach agents | The lantern lines and the skills wire |
| `skills.md`, standards | The plumb line |

## Decisions made in this pass

Each is written into the document it shapes. The reason is given here once.

1. **The progression of work is five landings on the mast.** Frame, Own, Prove, Review and Merge are platforms on a ladder spiralling up the mast, the last stretch of the climb. It sits there because the mast is technique, which is where the foundation notes describe it; because climbing is already how the site is travelled, so a climb inside the climb needs no new idea; and because it gives level 04 a path to follow, where the storyboard's mast had only things to look at. It never leaves the mast: a route that carried one change through the legs, cabins and bench would make the rejected story the frame again.
2. **Review is the crow's nest, and the plumb line hangs from it.** The standards are what review holds work to, so the measure hangs from where the measuring is done. An operator stands at Frame, where the outcome is theirs to confirm. Merge belongs to whoever holds the stated authority, with an operator beside them when a change calls for acceptance.
3. **Six wires stay six.** Supply (images from the registry, tools from package lists) is drawn as fixed parts: the registry's line to the crane and the four hoists on the bench. A wire is a way running parts talk; supply happens at build.
4. **One body for each role.** Leg 01's role runs Xolotl, whose one body is the figurehead, with no second pod on the leg. Leg 04's role runs Menagerie, whose one body is the crane; the workstation's Menagerie is a pod. The body says which service a role runs. Where the body is mounted is a separate matter: the figurehead is on the hull at the prow and the crane's tower is on the overlay deck, and neither is on its leg. A service and its command-line client are two parts with two names: the Deck pod and the Deck horn.
5. **Every thing has an address, and the page there holds its words.** The readable site and the Rig are one set of pages. This settles the fallback, search, sharing a link to a part, and the screen-reader path with one mechanism.
6. **The number of legs is the number of hosts,** and repeating parts are placed by rule from one parts list, so the Rig changes when the stack does.
7. **Callouts are seven a view at most,** and type is no smaller than the interface standard's floor. Signal Moth uses three to five labels a view; the storyboard used up to eleven, some at 10 px.
8. **No sound.** The storyboard's notes suggested some; the standard counts unprompted audio as a cliché, and nothing on the Rig needs it.
9. **The harnesses are named,** each on its own plate: Codex, Claude Code, Antigravity and Pi. In the T3 Code rack they are shown by their marks alone, and Grok is left out, both by the operator on 2026-12-23. The storyboard left them out under its brief's rule on model names, which was a rule for that competition.
10. **The site's depth stops at the foundation notes.** The operator's answer on reading sets the principle; where "up to a point" falls is this: a plate, then the page at the thing's address, then the notes published as reading pages. Past that a plate links to wyrd.foo where a product has documentation there, and to the source. The notes are published as written, one page each, and not cut up across a hundred part pages, so a refreshed survey replaces them in one step.
11. **A phone abbreviates the machine and never the words.** The operator allows an abbreviated phone. The cut falls on views of the Rig; every address still reads in full on a phone, so nothing a visitor can learn on a desktop is out of reach there.
12. **Every wire can be traced from the workspace container,** and four of the six plug into it. A workspace is the one place all six concern. Its connection strip shows only what connects it to the outside, by the operator on 2026-12-23, so events and skills, which a workspace fetches for itself, light at the units inside that do the work.
13. **Cabins carry real names where the parts list has them** and are unmarked otherwise. Nothing depends on the names.

## The technical design

Three documents in `docs/technical-designs/`, revised after an independent review (see "The technical design, reviewed" below). The reasons for the choices that had an alternative are given here once.

1. **Every address is a real static page, and the Rig fetches the page to get its words.** The alternative was to ship all the words to the browser as data and render plates there. Fetching the page keeps one template for a plate and makes the readable site and the Rig the same files.
2. **One navigator owns the address bar.** Every control that goes somewhere is a real link, one object fetches the next page and writes history, and the browser's history is the only record of where the visitor came from. The alternative was Astro's client router with the scene kept across navigations, which would add a second owner of navigation.
3. **Every thing has exactly one address.** A landing is at `/landings/`, never also under `/parts/`, and a step of a wire or of the cabin's opening is a fragment of its thing's address, so it works with script off. That is 192 pages.
4. **The parts list becomes four Astro content collections that carry every field of the accepted copy,** and the collection schemas are its definition. The alternative was a separate JSON Schema beside the design documents, which would be a second copy of the shape.
5. **What carries a part and what it speaks to are data: `on` and `speaks_to`.** The parts list owns what exists and what carries what; the scene owns where a kind sits, what a part looks like and the path a cable takes. A check ties the two, and no program parses a sentence.
6. **One stage interface, two implementations, and one host that replaces a stage.** The live scene and the frames stage both show a state and say where a part is. The callouts, plates and history are written once, over the interface. The host swaps stages when WebGL is refused or lost, when the window crosses the phone's width and when a phone is turned.
7. **Where a part is has one definition, read from a part index.** Seen, covered or off means the same in the live scene and in a rendered picture. The index is a pass of its own over the same geometry, drawn only when something asks. A picture is never hit-tested: on a phone every selection is a named link.
8. **A pose is a plain value, and the live scene and the frame renderer draw through the same call.** The cabin at its third step can be drawn without playing its opening.
9. **One state value and one function that changes it.** The proof spreads the visitor's place over several variables that must agree.
10. **Focus is a small texture with one weight for each part,** in place of the proof's ten fixed groups. A part's view keeps the part and what stands on it in paint and nothing else.
11. **A part without a body of its own is drawn with its kind's default,** which already has the fittings its wires need. The Rig is whole and wired from the first commit and is finished part by part.
12. **A wire's route is defined in the scene through named fittings,** and the check fails when a wire's written steps do not follow it.
13. **Frames are rendered by the live scene's own code in a pinned headless browser,** and one function gives every address its frame in each set, checked at every build.
14. **Accepted frames are named by a committed lock file and kept in a store outside the repository.** A deployment never renders a frame; it ships the ones a person accepted. The alternative, a build cache, forgets, so it cannot be what a changed picture is compared with.
15. **A phone's climb cross-fades between stills 780 pixels wide.** A scrubbed clip replaces the cross-fade only if it is shown to work on physical phones. The phone's byte limits are set on a whole visit, and each file's limit follows.

    A horizon light has no picture of its own: it is shown from the fitting its line reaches, with a marker at the picture's edge.
16. **One command, `task build`, is the only way the site is built,** and it checks the content before the build and the links and budgets after.
17. **The Rig's element is a custom element with three.js and no component framework,** as an exception to the stack standard scoped to this one element. It owns a WebGL context and a frame loop for the life of the page, and its panels are the page's own HTML moved into place, not rendered a second time.
18. **Four budgets were candidates and are now working limits:** 350,000 source triangles, 20 ms a frame in each phase, and a drawing buffer of 6 megapixels, with 1,000,000 submitted without the part index and 1,450,000 with it as planning figures. The Radeon 610M's readings give no reason to cut them; a reading of the finished scene verifies them. **The buffer is 4 megapixels since 2026-12-25.** With the first bodies round the container finished, 6 was over the 20 ms by 0.2 ms with the container open, 5 was inside, and the rule written before the reading takes the largest size whose next size up is inside too. The other three stand.

What it rests on that is not yet known is the three spikes, and Cloudflare Pages as the host (`docs/assumptions/cloudflare-pages-hosts-the-site.yml`).

## The first round: results

Three pieces of work ran in parallel to the briefs in `design/briefs/`. The design lead reviewed each against its brief, `DESIGN.md` and the Signal Moth frames, by looking at the pictures and by driving the running proof in a browser.

### The Rig in a browser: accepted as a proof; its finish is not accepted

Built by GPT-6.2 Astra to `design/briefs/3d-proof.md`. Code in `src/proof/`, findings in `docs/spikes/rig-in-the-browser.yml`, evidence in `design/proof/`.

Accepted, with what was checked:

- **The look draws live.** The arrival, the four levels with their focus change, the blueprint wire view and the night walk match the storyboard's stills at the same framing (`design/proof/comparisons/desktop-ground-storyboard.webp`, `desktop-events-storyboard.webp`). The design lead loaded `/proof/` in a headless browser, scrolled the whole climb in twelve steps and saw every level and landing hold.
- **The interaction works.** Tab reaches every control in visual order with a visible focus ring. The events wire runs its pulse and lights its five steps. The manifest opens with its list. The design lead re-ran these; the proof's own script covers selection, Escape, Back and Forward and emulated touch.
- **A part's address works.** `/proof/parts/xolotl/` with script off returns the whole plate as text with a still. The design lead fetched it with script disabled and read it.
- **It is light.** The fixed run re-run by the design lead gave 77 ms a frame on a software renderer at 59 draw calls and 42,564 triangles: slow there, and a small load for a GPU. The page transfers about 310 kB with no model files.
- **The walk does not slide,** by the proof's measurement over 7,000 foot contacts.

Not accepted:

- **The opened cabin** (`design/proof/desktop/cabin.webp` beside `public/storyboards/j/workspace.webp`). Its modules are small boxes that differ in colour, with painted tags too small to read. Beside Signal Moth's three large, distinct pieces it is a blockout.
- **The ink line.** `src/proof/render.js:69` draws it one render-target pixel wide with no antialiasing, and `:165` caps the device pixel ratio at 1.5. A capture at a device pixel ratio of 2 shows stair-stepped edges, and painted silhouettes such as the vault carry no line. `DESIGN.md` sets 1.5 CSS pixels, antialiased.
- **Faceted curves,** on the vault and drums (`design/proof/desktop/legs.webp`).
- **Xolotl** is the nearest to the bar (`design/proof/comparisons/desktop-xolotl-signal-moth.webp`): the engraving and plating are right, the skull is still a few large facets.
- **Smaller findings:** callouts cover the altimeter (`leg02.webp`, `ground.webp`); the text halo shows as a dark fringe; the plain has no footprints; the tools' names exist only as paint.

The method is kept: geometry built in code with drawn engraving, no model files. The findings went into the second round's finish brief.

Not checked: any frame time on a GPU, the feel of the climb by hand, a production build by the design lead, and Safari and Firefox.

### The Rig on a phone: accepted

Made by Opus 5.5 to `design/briefs/phone-concept.md`. Notes and sources in `design/phone/`, storyboard at `public/storyboards/phone/`.

The design lead read all seventeen frames at 390 pixels wide. The layout is its own and not the desktop shrunk: a bottom dock, the altimeter as chips on the right edge, the level's names over the sky, plates as bottom sheets with the part still in view. Text and targets read and can be hit at real size. It keeps four levels, six wires and five landings, and cuts turning the view, the night walk and a framed view for parts that are not landmarks.

To change when it is built: the name tags on levels 02 and 03 cover a third of the machine and shrink to `label-name`; the altimeter chips stand over the crane at arrival and move down; and the frame set is held to the byte budget in `DESIGN.md`, which is under half the 15 MB the notes estimate, by keeping clips to the nine flights of the climb.

### The voice and the words: accepted

Written by Gemini 4 Neon to `design/briefs/copy.md`. In `design/copy/`.

A script confirmed every surface is inside its limit and that all 122 `source` references name a foundation note and a heading that exist. The design lead read about fifty entries against the notes: the five landings, every step of the six wires, and twelve plates. None says more than its source.

The notes found faults in the design, all now corrected: three things sharing the name Deck, two kinds of rack, the vault's two names, Trowel and Caddy each in two roles; two claims from the storyboard the notes contradict ("the container holds no token", "run for months"); a telemetry step the notes do not support; and actors at Review and Merge drawn more narrowly than the notes describe.

## The second round: results

Two pieces of work ran: the finish, to a brief that has since been replaced and is in the repository's history, and the plates, to `design/briefs/copy-plates.md`.

### The finish: the ink line is settled; nothing else was attempted, and the brief is why

By GPT-6.2 Astra. Code in `src/proof/`, evidence in `design/proof/round-2/`.

The maker built a second ink line, measured it, found it doubled the fixed run's frame time on the software renderer (108.9 to 220.9 ms), and stopped, as the brief told it to. It was right to stop. The brief was wrong to say so: its stop condition measured a software renderer, which predicts nothing about a graphics card, and it halted the cabin, Xolotl and seven smaller findings that do not depend on how the line is drawn. That was the design lead's error in writing the brief.

What was looked at:

- **The contour line is the right line.** `design/proof/round-2/comparisons/dpr-1/line-4x.webp` shows the vault and a leg at four times size under each line and in the storyboard: the original is stair-stepped and breaks, the contour is continuous and antialiased, and it matches the storyboard's. The design lead loaded the legs view and Xolotl under each line at a device pixel ratio of 2 and saw the same.
- **It draws too many creases.** In those captures every rib, window and letter on the cabin rack and the keel is outlined, and at arrival that clogs toward black. The storyboard's line dropped small creases. `DESIGN.md` now says which creases carry the line.
- **Its cost is small where it matters.** 100 draw calls and 111,716 triangles a frame, against 59 and 42,564. Dropping short creases removes most of the difference. No graphics card has run either.
- **Everything else stands as it was:** the cabin, the curves, Xolotl's crown and ears, the callout collisions, the halo, the plain, the tools' HTML names and the decided names. The maker's own table says so, and the captures agree.

The fallback named after the first round, giving the cabin and Xolotl to Signal Moth's maker, is not triggered: the cabin has not had its second attempt.

### A plate for every part: accepted

By Gemini 4 Neon. In `design/copy/`.

`design/copy/check.mjs`, written for this review and now in the repository, confirms 166 plates inside their limits and 419 source references that each name a note and a heading that exist. The design lead read one plate in five, thirty-three in all, against the notes: none says more than its source, and rows are left out where the notes are thin. The check reports three wire steps with no plate, which the answers below resolve.

Its notes again found the design claiming more than the foundation notes hold. Each is corrected in the concepts: the registry's line ended at the Menagerie crane; the optional toolchains were listed as if complete; leg 05's Wyrwood was called an agent; the figure at Review was still an agent; two skills had no place; and Cloudflare R2 had no light.

## The third round: results

### The opened cabin: accepted; it meets the bar under the contour line

By GPT-6.2 Astra to `design/briefs/cabin.md` as it then was. This is the cabin the workspace container replaces. Code in `src/proof/cabin.js`, evidence in `design/proof/cabin/`.

The maker scored itself six of six finish checks under the contour line. The design lead checked that score and agrees with it.

- **The six machines are six machines.** In `design/proof/cabin/contour/dpr-2/silhouettes.webp` each is named from its outline alone: the cabinet with its keys, the desk with its screen, the wheel with its dish, the two tanks, the engine with its flywheel, the bench with its hook.
- **It is finished at its nearest view.** The design lead loaded `/proof/?view=cabin&ink=contour` at a device pixel ratio of 2 and looked at the machines close: curves are round, large faces carry vents, seams and fixings, there is no painted type to squint at, and the line is continuous round every rim.
- **Beside Signal Moth** (`design/proof/cabin/contour/dpr-2/comparison.webp`) it holds its own in form, line and colour. It is a different idiom, flat and inked where the moth is soft and shaded, and it is drawn with the same care.
- **All six wires arrive,** each at its fitting in its own colour (`wire-ends.webp`): the lamp over the Caddy door, the two root sockets, the collar on the Trowel dish, the conduit from the desk, the cleat on the roof, the loose end.
- **It opens in start order** (`opening.webp`), though Define and Provision cannot be told apart.
- **Under the original line it fails,** as the maker says: the same capture is stair-stepped and loses the engine's and flywheel's inner edges. The finish depends on the contour line.

What falls short is the view, not the model: a leader crosses the cabinet, a leg of the Rig and its shadow lie behind the lower machines, and the loose end is a small hook that is easy to miss. Those three are in `design/briefs/proof-findings.md`.

The fallback, giving the cabin and Xolotl to Signal Moth's maker, is not triggered. The method, geometry built in code with drawn engraving, has now reached the bar once, at a cost of 60,552 triangles and 5,670 bytes of transferred script.

Not checked: any frame time on a GPU; the opening in motion; the line in motion beyond the maker's five-pose strip.

### The contour line's cost

At the cabin the contour line is five times slower than the original on the software renderer. The design lead read `src/proof/edges.js`: edges are found once when the scene is built, and each frame the GPU decides for each edge whether it is a silhouette or a crease and moves the rest off screen. The cost grows with the number of edges and falls on the vertex stage, which a software renderer pays for dearly and a graphics card does not. The method does not need a cheaper form. Dropping short creases, already asked for on the look's account, also removes edges. One caution is now in the brief: a crease's length is the whole fold's, or every round rim built from short segments would lose its line.

### The copy follow-ups: accepted

By Gemini 4 Neon to `design/briefs/copy-followups.md`. `design/copy/check.mjs` reports 173 plates, 447 source references and no errors. The design lead read all seven new plates, the three moved wire steps and the three lanterns against the notes.

Its two questions:

1. The model exchanges wire's first step says a harness's helper retrieves the Xolotl client key through the Vault socket, as the notes say. `docs/concepts/wires.yml` said "holds" and is corrected.
2. The link between `awscli` and the public-assets lantern is removed from both plates. The notes describe each and do not connect them.

Moving `sshd`'s source to the workspace template, and leaving out the source repository where the notes name none, are accepted.

## The fourth round: results

### The fourteen findings: accepted, with five small things to fix

By GPT-6.2 Astra to `design/briefs/proof-findings.md`. Evidence in `design/proof/findings/`.

The design lead loaded seven views of the live proof at a device pixel ratio of 2 and ran the fixed run under each ink line.

- **The line (findings 1 to 3): closed.** The contour line is the default. At arrival the cabin rack and the keel's lettering no longer clog, and the cabin's round rims keep their line. Cost at arrival falls from 355,338 to 242,546 triangles.
- **The Rig beyond the cabin (4 to 7): closed.** The OpenBao vault is round and carries its line. Xolotl has a domed crown and dished, stiffened ears, and stands at the cabin's standard. The plain has stones and footprints. Five lights each reach their fitting (`horizon-fittings.webp`).
- **The page furniture (8 to 11): closed as written, and two of the fixes need another look.** The altimeter is clear of the callouts and the caption, the halo is soft, and every name on screen is a plate's name. But in the legs view the callouts for legs 02 and 03 now stand on the wrong sides, so their leaders run the width of the frame across a leg in focus. And in the rack view seven leaders tangle across the tools to names that are already painted beneath them. The second is the design lead's fault: the concept asked for callouts where it should have asked for the tags themselves to be HTML. `DESIGN.md` and `docs/concepts/workbench.yml` now say so.
- **The cabin's view (12 to 14): closed.** The opened cabin stands against open ground. Define and Provision are told apart: the stencil arrives, then the key rises and the roots slide home (`startup.webp`). The loose end hangs below the door and ends in a bare plug.

The five small fixes are in `design/briefs/proof-small-fixes.md`. None changes a reading or blocks what follows.

**The five small fixes: accepted.** By GPT-6.2 Astra; evidence in `design/proof/small-fixes/`. The design lead loaded the legs, rack and cabin views live at a device pixel ratio of 2, read the meter in its three states under both ink lines, opened a tool's plate from its tag by keyboard, and ran the interaction suite under both lines, which passed.

- Legs 02 and 03 are named beside their own legs, with leaders 90 and 106 pixels long.
- The rack shows thirteen HTML tags under its tools, no leaders and no paging. Enter on a tag opens its plate; Escape returns focus to the tag.
- The meter says "Live, last 5 s" or "Fixed run, 30 s", names the ink line, shows seconds elapsed while a run is under way, and its heading reads "Measuring" until the run is done.
- "Legs and keel" stands over open ground.
- Docker's leader passes between the clockwork's base and the Local build hook and touches neither.

One thing seen and left for the feature documents: a plate opened from the rack covers the four tools on the rack's right. Not checked: a production build, Safari, Firefox.

**The benchmark switches: accepted.** By GPT-6.2 Astra to `design/briefs/proof-benchmark.md`; evidence in `design/proof/benchmark/`. The design lead read the code, ran `/proof/?bench=1` alone, with `load=2` and a cap, and with `load=3`, and compared their counts with the maker's ten-run table.

- `?cap=` shrinks the drawing buffer itself and reports the size it got. `?load=` draws further copies of the cabin's machines, Xolotl and a leg through the paint, shadow and ink passes.
- The fixed run is 42 seconds: the old thirty, whose headline is unchanged, then six on the cabin held fully open and six on the mast, each reported on its own.
- `?bench=matrix` runs five caps at loads 1 and 4 without reloading, shows which run of ten is under way, marks a run that was hidden or resized, and ends on one table that copies whole.

What the counts say about the budgets. The proof at arrival submits 334,266 triangles: paint 132,818, shadow the same, ink 58,292, wires 10,340. Ink is 0.44 of paint, not the 1.6 the technical design had taken from the cabin before the crease rule, and `the-scene.yml` is corrected. Each step of load adds about 146,000 triangles of paint:

| Load | Paint, which is source triangles in view | Submitted at arrival | Against the allowance of 350,000 source and 1,000,000 submitted |
|---:|---:|---:|---|
| 1 | 132,818 | 334,266 | The proof today |
| 2 | 278,686 | 677,872 | Under both |
| 3 | 424,554 | 1,021,352 | At the submitted limit; a fifth over the source limit |
| 4 | 570,422 | 1,364,772 | A third over the submitted limit; three fifths over the source limit |

So load 4 is not a stand-in for the finished Rig as budgeted: it is a ceiling above it, and load 3 is the stand-in. The matrix is still the right first reading. If load 4 holds, the budget holds with room and may be raised. If it does not, one more 42-second run at load 3 says whether the budget itself holds.

Two things to keep in mind when the table comes back. A display that refreshes sixty times a second cannot show a frame faster than 16.7 ms, so cells that hold will all read about that and say nothing of the room left. And the ten runs follow one another, heavy ones last, on a laptop that warms over seven minutes; a late run that looks odd is rerun alone before it is believed.

The copies stand smaller than the parts they copy, so they add triangles and ink but few pixels. That is the right test of geometry and a slight under-test of overdraw. Not checked: the matrix itself was not rerun by the design lead, who ran three single runs; a GPU.

Not checked: a production build of this commit, Safari, Firefox, and the whole climb edge by edge.

### The matrix on an Apple M3

The operator pasted the first of the seven runs, the matrix without the part index, from his laptop, an Apple M3. The documents had named the Radeon 610M below as his laptop, which was the design lead's mistake: the M3 is the laptop, and the Radeon is another machine of his. The M3 holds with room that this run cannot measure, so the weaker machine's reading is still the one that sets the four budgets, and they stay candidates until it is in.

| | Load 1 (about 335,000 triangles) | Load 4 (about 1,370,000) | Limit |
|---|---:|---:|---:|
| Mean, across phases | 16.7 ms, one phase 18.6 | 16.7 to 16.9 ms | 20 ms |
| 95th percentile, across phases | 16.8 to 17.6 ms | 16.7 to 18.6 ms | 33.4 ms |

All sixty phases held the display's sixty frames a second, at every cap, at a 4.4 megapixel window. The one mean of 18.6 ms is a single 583 ms pause as the first run started; a pause on arrival is worth a look when the scene is built. As the paragraph above warned, a table pinned at 16.7 ms says the machine holds and not how much room it has. The full report is in `design/proof/benchmark/apple-m3-matrix.txt` and the reading in `docs/spikes/frame-time-on-the-laptop.yml`, under `apple-m3`.

The second run, the matrix with the part index drawn, came back the same day from the same laptop:

| | Load 1 (about 468,000 triangles with the index) | Load 4 (about 1,940,000) | Limit |
|---|---:|---:|---:|
| A frame that draws the index: mean | 16.4 to 16.8 ms | 16.3 to 18.2 ms | |
| A frame that draws the index: 95th percentile | 16.7 to 17.7 ms | 16.7 to 17.6 ms | 33.4 ms |
| Other frames: mean | 16.6 to 16.7 ms | 16.7 to 17.0 ms | 20 ms |
| Other frames: 95th percentile | 16.7 to 17.7 ms | 17.0 to 17.7 ms | 33.4 ms |

So the M3 holds a frame with the index at nearly twice the triangle budget, and no further run on it is wanted. Three of the sixty phases are left out of the table because the page was not being drawn: a 3.5 second stop as the first run started, and one gap of over eighty seconds in each of two runs, as when a display sleeps or a window is covered. Two things come out of them:

- **The benchmark does not mark such a gap.** All ten runs say "disturbance: none", and the three phases print means of 30.9, 322.0 and 1,198.3 ms. A gap of more than a second should be marked and left out of the mean. It is carried as a fix to the proof's benchmark, for its maker, the next time the frozen copy is rebuilt. A first fix was reviewed on 2026-12-04 and returned with one finding. What it does for a real gap is right, and a run with no interval over a second reads exactly as before: the design lead replayed one made-up frame clock of 128 intervals through the frozen copy and the fixed code, at load 1 without the index, load 1 with it and load 4 with it, and every timing, count and headline matched. But it calls any interval over a second a gap, and a slow renderer's ordinary frame is over a second. On the software renderer, in the window the software matrix was read in, the fixed run at load 4 had not left its start-up after 180 seconds, where the frozen copy finishes it in 44 with a mean of 1,080 ms; at load 1 it dropped a 1,300 ms frame from the events phase. Agents read this benchmark on the software renderer, and the first milestone's last condition is that it runs on the new scene, so a gap has to be told from a slow frame by the pace of the frames around it and not by one second alone. The amended fix does that: a gap is over a second and over five times the median of the nine intervals before it, and after three gaps in a row the next interval sets a new pace. The slow run now finishes in 44 seconds with a mean near 1,100 ms and no gap, and the no-gap replay still matches in all three configurations. It was returned once more, on the Radeon's own disturbance. Replayed through it, a steady pace followed by six intervals of exactly 1,000 ms is not a gap at all, since 1,000 is not over 1,000: the cabin prints a mean of 209 ms beside "disturbance: none". With the intervals a little over a second, three are removed and the rest are kept as frames once the pace is relearned. A browser held to one frame a second draws at exactly the floor the rule chose, so the floor moves below it, to 750 ms; the history keeps only accepted intervals; the pace is relearned after ten gaps in a row, not three; and a run that relearns its pace says so.
- **The Rig pauses as it first appears.** The first phase of a load had the long frames in both matrices: 583 ms and 3,450 ms on a cold start, 50 to 100 ms at load 4. The scene should compile its programs and make its first index draw before the arrival moves. This goes to the scene's contract in the first milestone as a thing to report, and to the arrival's feature document.

The full report is in `design/proof/benchmark/apple-m3-matrix-index.txt` and the reading under `apple-m3-with-the-index` in the spike.

The operator also has a desktop with an Nvidia 4080, where one run of the matrix with the index would mark the top of the range.

### The matrix on the Radeon 610M

The first run of the sitting on the machine the limits are written against: the matrix without the part index, on the production build, in a window of 3756 by 1931 pixels, seven megapixels, on a display of sixty frames a second. On such a display a frame takes one interval, 16.7 ms, or two, 33.3 ms, so a mean says what share of frames took two: 20.0 ms is one frame in five.

| Buffer | Load 1, about 340,000 triangles | Load 4, about 1,390,000 |
|---|---|---|
| Full window, 7.25 MP | 16.7 to 16.8 ms; the climb 17.4 ms, one frame in twenty-two at two intervals | The climb and Xolotl 20.0 ms, one frame in five; the cabin 19.4 ms; events 18.2 ms; arrival and the mast 16.8 to 17.4 ms |
| 6 MP | 16.7 ms | The climb 18.3 ms and Xolotl 18.0 ms, one frame in ten to thirteen; the rest 16.9 to 17.3 ms |
| 4 MP | 16.7 ms | 16.7 to 16.9 ms |
| 2 MP | 16.7 ms (two cells lost, below) | 16.7 to 17.0 ms |

The means are given with one stall set aside, which the printed table includes. What the run says:

- **Without the index, the allowance holds on the weaker machine.** Four times the proof's triangles, a third over the 1,000,000 allowed, sits on the 20 ms line at seven megapixels, inside it at 6, and misses nothing at 4. So 1,000,000 is inside at every buffer, by interpolation; the load 3 run reads it directly.
- **The buffer matters here,** where it did not on the M3. A cap between 4 and 6 megapixels is what clears a load above the budget, which is where the 6 megapixel candidate sits.
- **The 95th percentile limit says little on this display.** It reads 16.8 ms until one frame in twenty takes two intervals and 33.4 ms from there to any share at all, so every cell passed it. The mean is what moved. When the sitting is in, the limit is to be restated as a share of frames over one display interval, or kept only for frames that draw the index, where two intervals is the allowance.
- **Something on that machine stalls drawing every thirty seconds.** One interval of 233 to 550 ms falls in fourteen of the sixty phases, and on the wall clock they land at 3, 33, 63 and so on to 393 seconds, one in every step and none elsewhere, at both loads, every buffer and every view. The page sets no timer and the M3 shows none, so it is the machine's or its browser's and not the scene's. What it is has not been found.
- **Two cells are not readings.** In run 5 the cabin and the mast drew one frame a second for about six seconds, as when drawing is held back from outside the page, and the run still says "disturbance: none".

Not settled by it: a frame that draws the part index, and load 3 itself. The next section answers the first and brackets the second. The reading is under `radeon-610m` in the spike and the report in `design/proof/benchmark/radeon-610m-matrix.txt`.

### The matrix with the index on the Radeon 610M, and the budgets settled

The second run on the weaker machine draws the part index ten times a second. Its first run of ten is not a reading: after 173 intervals the page was drawn once a second to the end of the run, again with "disturbance: none". The second run has the same load and buffer and is clean.

| Buffer | Load 1, about 471,000 triangles with the index | Load 4, about 1,960,000 |
|---|---|---|
| Full window, 7.25 MP | 16.7 to 16.9 ms; the climb 17.5 ms | The climb 20.1 ms, Xolotl 20.4 to 20.6 ms, the cabin 19.8 ms, events 18.4 to 19.0 ms; arrival and the mast 16.8 to 17.6 ms |
| 6 MP | 16.7 to 17.2 ms | The climb and Xolotl 18.3 ms; the rest 16.8 to 17.4 ms |
| 4 MP | 16.7 to 17.2 ms | 16.7 to 16.9 ms; arrival 17.5 ms |
| 2 MP | 16.7 ms | 16.7 to 16.9 ms |

- **The part index costs this machine almost nothing.** Beside the matrix without it, the same phases read 0.1 to 0.8 ms more, though one frame in six submits 570,000 triangles more. The frames that follow an index draw are no slower than the rest. The index is one flat pass with no multisampling; on a machine bound by the pixels it fills, that is cheap. The triangle arithmetic had expected the opposite.
- **The allowance of 350,000 source triangles stands.** The design's rule was that it stands if an index frame holds at the load that stands for the limit. It holds at a load a third heavier, 570,000 source triangles. The cut to 290,000 is not needed, and the index is not drawn from stand-ins.
- **The submitted limit is restated, and is a check, not what decides.** 1,000,000 without the index, 1,450,000 with it. On this machine the frame moved with the buffer and with the paint side's triangles; it did not move with what the index submits. A count of everything submitted treats those alike, so it stays as a number the build can check, and frame time decides.
- **The buffer's cap of 6 megapixels stands.** It takes the heaviest load from the 20 ms line to 16.8 to 18.3 ms.
- **The frame-time limits stand,** read as what they mean at sixty frames a second: a mean of 20 ms is one frame in five at two intervals, and a 95th percentile of 33.4 ms is fewer than one in twenty at three. An index frame needs no limit of its own.
- **The stall every thirty seconds is in this run too,** thirteen times, at the same rhythm.

The other five runs of the sitting had been taken on the same machine before this was written up, and they read the budget directly where the matrices bracket it. With any stall set aside:

| Run, at the full 7.25 MP unless said | Triangles a frame | Phase means |
|---|---:|---|
| Load 3, the load that stands for the limit | 1,041,000 | 16.8 to 19.0 ms |
| Load 3 with the index | 1,465,000 | 16.7 to 19.3 ms |
| Load 3 with the index, at 4 MP | 1,465,000 | 16.7 to 17.4 ms |
| Load 2 with the index | 969,000 | 16.9 to 18.3 ms |
| The proof under the older line | 276,000 | 16.7 to 16.9 ms |

So the budget itself, with the index, uncapped at seven megapixels, is inside the 20 ms mean in every phase. Of the older line's run the operator noted strange lines along surfaces as it animates. Asked whether he saw the same under the contour line, which is the Rig's, he said: "no, it is fine." The older line draws into a target with no multisampling and finds its edges afterwards from the picture, a pixel at a time; lines that crawl over a surface as the camera moves are what such a pass does where a surface is seen at a shallow angle, though that is a reading of the code and not something looked at. It had already failed the finish bar on the cabin, stair-stepped and missing inner edges, and on this machine it is no faster than the contour line. So it is retired: the scene made from the parts list draws the contour line only, the plan's pieces no longer hold the proof's suite to both lines, and the switch stays in the proof, unchecked, until the proof itself goes.

One more thing the sitting showed, for the run on the built scene. The operator saw more than one Xolotl head and asked whether there are meant to be. They are the benchmark's load: each step of it mounts a copy of the head, a leg section and a machine shelf, so that the extra triangles cost what finished parts cost. A copy of a part reads as a part. On the built scene the reading that matters is the scene at its own load, with nothing added; where a load above that is drawn, the page says on screen that the extra bodies are copies added for measurement and are not parts. That is written into piece 10.

What is still owed is the built scene. The benchmark's load is copies that stand smaller than the parts they copy, so it adds triangles and few pixels, and pixels are what this machine is short of. One run of the matrix with the index on the Radeon 610M, when the first milestone has assembled the scene, settles that before any part is finished to the edge of its share. No further run on the frozen copy is wanted.

The budgets in `docs/technical-designs/the-scene.yml` were revised to this and the spike given its conclusion. The independent reviewer then read the revision; what that changed is in the next section, and it includes the risk, which is not lowered.

### The budgets revision, read independently

GPT-6.2 Sol read the revision above, the budgets section alone, and found that it kept the right numbers and overstated what had passed. All six findings are accepted, and the bullets above are corrected by this table where they differ.

| | Finding | What changed |
|---|---|---|
| P1 | The rule for a frame that draws the index was not met, and the design should say it changed. The rule was two display intervals and no more. At the load standing for the limit the slowest such frame took 66.6 ms in three phases; at the load standing for the cut to 290,000 it took 66.6 and 133.3 ms, so the cut would not have met it either. The design lead had read the rule at the 95th percentile, which it did not say | The design now says the rule was not met and what replaces it: frames that draw the index are held to the same mean and percentile as the rest, read apart, and their slowest reported. "No slower than the rest" is withdrawn: on their means they are about as fast, and their slowest frames are slower |
| P1 | The load is extra geometry, and the risk is about the finished picture. The copies stand at 0.37, 0.55 and 0.72 of their size, so coverage, overlap, edge density and motion are unmeasured | The risk's likelihood goes back to 2. The limits are "working limits", not "settled". The run on the assembled scene is a baseline, on default bodies; the look is verified as the bodies and views that drive the cost are finished, which is also when the operator is asked to critique each level |
| P2 | Figures with a stall set aside are estimates, and the design did not say whether a limit applies to a phase or to the run | The spike labels them and says how they are made. The design now uses printed figures only, and the limits apply to each phase, as the benchmark prints it, with the buffer at its cap. On those terms: with the index, at four times the proof's triangles, 16.8 to 19.4 ms at 6 megapixels |
| P2 | The two submitted-triangle figures cannot both be checked in one run with the index, and the loads that stand for them sit just above them | They are planning figures, and the design says so. Piece 10 of the plan has the benchmark report the peak for frames that draw the index and for frames that do not, each on its own |
| P2 | The display's interval hides spare time; "20 ms is one frame in five" holds only where frames take one or two intervals; a 95th percentile of 33.4 ms sat over frames of 50 to 67 ms and half-second stalls; the M3's window was 4.4 megapixels, so its 6 and 8 megapixel rows were the same window | All four are now in the design's paragraph on how the limits are read, and the M3 is described as read at 4.4 megapixels and below |
| P3 | Four passages disagreed with the revision | Corrected: the part index's cost in the scene design, two evidence lines of the assumption, the risk's response, and the plan's two rows on the allowance |

What the operator needs from it: the numbers did not move. 350,000 source triangles, 20 ms a frame, a buffer of 6 megapixels. What moved is how much is claimed for them. They are what the build works to, and the risk that the finished look does not hold stays where it was until the scene itself is read on the Radeon 610M.

### First readings from real hardware

From a second machine of the operator's, an AMD Radeon 610M, a small integrated chip. Earlier versions of these documents called it his laptop; his laptop is the Apple M3 above, and which machine this one is has been asked. It was read in a window of 3756 by 1931 pixels at a device pixel ratio of 1, which is seven megapixels. Taken on the development address while the findings pass was saving files.

| Reading | Mean | 95th percentile | What it is |
|---|---:|---:|---|
| Original line, benchmark | 19.7 ms | 33.4 ms | The fixed run: 30.0 s, 1,523 intervals |
| Contour line, benchmark | 18.1 ms | 16.8 ms | A live five-second window: 277 intervals |
| Contour line, cabin view | 22.6 ms | 16.8 ms | A live five-second window: 297 intervals |

What they say:

- **Under the original line the mean is inside the limit on a small chip, and the slowest frames sit on it.** 19.7 ms is 51 frames a second, averaged over the whole run at seven megapixels, with the slowest twentieth of frames at half rate. It is a baseline, not evidence that the look holds: it is the older line, a quarter of a finished Rig's geometry, and no part index.
- **The two contour readings are not the fixed run.** 277 intervals at 18 ms is five seconds: the meter's live window, read before a fixed run finished or after the page reloaded. Their draw counts, 135 and 85, are those of a frame mid-climb and of the cabin, not of the fixed run's last frame. They cannot be set beside the original's 30 seconds.
- **What they do show is good.** Nineteen frames in twenty at 16.8 ms means the contour line was running at the display's rate; the higher means come from a few long stalls, which a development server reloading would cause.
- **The fixed run does not end early under the contour line.** The design lead ran it under both lines on the live address once the files were still: both completed, at 30.7 and 30.2 s, with no errors and no reload. What cut the operator's run short was the page, not the line. The meter does not say which of its two readings it is showing, which is the third of the small fixes.

Nothing is retired on these alone. The risk that the look does not hold in real time drops to unlikely, and the assumption of fifty frames a second stays until the fixed run is read under the contour line on the frozen production copy.

## The technical design, reviewed

By GPT-6.2 Sol, an independent reviewer, reading the first version of the three documents. The verdict was to request changes before a build is planned. All ten findings are accepted. None was rejected; three were taken further than asked, and are marked.

| | Finding | Verdict | What changed |
|---|---|---|---|
| High | The list of frames did not cover every page | Accepted | `shotFor` gives every address a frame in each set, by rule, and the build fails where it cannot. The climb has ten stops: Merge is at the masthead and there is no eleventh. 40 desk frames and 30 phone frames, after the frames spike dropped the five horizon views. (`frames.yml`) |
| High | A picture and its controls could disagree | Accepted, and taken further | One definition of seen, covered and off, read from a part-index buffer by both stages. One fit function places the picture and its tags. A picture and its record are swapped together. One host replaces a stage. Further than asked: the frames stage does no hit-testing at all. (`the-scene.yml`, `frames.yml`) |
| High | The navigation example could not deliver what it promised | Accepted | A navigator with numbered requests, three conditions for accepting a page, two defined outcomes for failure, real links, and history as the only record of where the visitor came from. Steps are fragments, not query strings. (`content-and-pages.yml`) |
| High | The renderer could not capture the cabin's steps or a flight | Accepted | A pose is a plain value drawn on demand. The picture is read back in the call that drew it. The browser, encoders and fonts are pinned, and two cold runs are compared. (`the-scene.yml`, `frames.yml`) |
| High | A phone could exceed its budget while every file passed | Accepted, and taken further | Limits are set on the visit: 350 kB for the first view, 160 kB for each further one, 1.8 MB for the climb. Further than asked: the cross-fade is the phone's climb, and clips are out until proven on physical phones. (`frames.yml`, `DESIGN.md`) |
| High | The collections could not carry the accepted copy | Accepted | Callouts keep their labels and captions, the telemetry wire keeps its gap, Xolotl keeps its longer page, `visitor` is an accepted step, and the interface is one entry. (`content-and-pages.yml`) |
| Medium | Placement, focus and wire routes had no owner | Accepted | A table of who owns what. `on` is required and checked against a table of kinds and for cycles. `speaks_to` is data. Routes run through named fittings and are checked against the steps. The focus rule now agrees with the concept. (`the-scene.yml`) |
| Medium | The notes' links to each other were not rewritten | Accepted | The 29 relative links are rewritten through the routes. Links and anchors are checked on the built pages. Every link out is listed with whether it is public. (`content-and-pages.yml`) |
| Medium | The build and what it hands to the host were not defined | Accepted, and taken further | One command builds; the deployment action runs it. The table of what is deployed and how each is cached, with a 404 page. Further than asked: frames are not cached at all, they are accepted, locked and stored. (`content-and-pages.yml`, `frames.yml`) |
| Medium | The custom element was justified by a byte count | Accepted | The reason is now what the element is: the owner of a canvas for the life of the page, whose panels are the page's own HTML. The drawing code does not depend on it. (`the-scene.yml`) |

On the budgets, also accepted: the page count was double-counting the five landings and is 192; the two triangle limits did not agree and are now one derivation; the frame time's 95th percentile is two display intervals, 33.4 ms, which the one reading sits on and does not clear; 6 megapixels is a candidate; and the scene asks for four samples on a render target, since the canvas's antialias option does not let a page choose.

The reviewer's three spikes are taken in the order given:

1. **Frame time on the operator's laptop** (`docs/spikes/frame-time-on-the-laptop.yml`). A first reading needs nothing built: the frozen copy at two window sizes. The reading that settles the budgets needs switches the proof does not have, in `design/briefs/proof-benchmark.md`.
2. **The phone from frames,** reshaped around the hardest cases (`docs/spikes/frames-on-a-phone.yml`, `design/briefs/frames.md`): a pose on demand, one definition of where a part is, a render that repeats, then the cabin's steps, a wire with a stop off the picture, a part chosen from a crowd, and physical phones.
3. **One navigation path end to end** (`docs/spikes/navigation-end-to-end.yml`, `design/briefs/navigation.md`): five generated addresses, the navigator, a stand-in stage, and a suite that drives every failure. It touches none of the proof's files, so it can run beside the other two.

Not checked by the design lead: that the revised documents satisfy the reviewer. A second reading by the reviewer is the way to know.

## The navigation spike: accepted

By Opus 5.5 to `design/briefs/navigation.md`. Findings in `docs/spikes/navigation-end-to-end.yml`; code in `src/rig/`, `src/content.config.ts`, `src/content/`, `src/pages/spike/`, `scripts/` and `tests/`; pages at `/spike/`.

What the design lead ran: the suite in Chromium, 48 of 48, script off included; the copy-to-collections check, and an independent count that all 2,159 values of the copy appear in the generated files; a full `astro build` of the committed proof together with the spike's files, to a separate directory, which built 195 pages with the proof's pages intact; and a selection and a Back by hand on the development address. Firefox and WebKit were run by the maker on a sandbox and not by the design lead.

The design holds for one navigation path, after six changes. All six are accepted and written into the technical designs:

| | Change | Verdict | Reason |
|---|---|---|---|
| 1 | A part's longer page carries its own kicker, heading, a label on each neighbour, and its source | Accepted | The design lead's type dropped four fields the accepted copy has. |
| 2 | The links onward go inside the words element | Accepted | The words element is what the Rig moves into a plate. Links left outside it do not travel, and a plate opened in the Rig had no way on. |
| 3 | The navigator keeps the current entry's scroll and focus up to date as they change | Accepted, with a limit added | Back and Forward arrive after the entry has changed, so writing only before a push loses the entry being left. Added: writes are coalesced and a refused one is dropped, since browsers limit how often history may be written. |
| 4 | `start` keeps an entry's own state when it has one | Accepted | Otherwise a reload loses scroll, focus and how the entry was reached. |
| 5 | The tour's HTML always stands above the stage | Accepted | A stage laid over a callout left it reachable by keyboard and not by pointer. |
| 6 | Back and Forward with no network, to a page this tab never fetched | Defined | Words accepted earlier in the tab are shown from memory. Otherwise the address is loaded in full, which with no network is the browser's own error page. The visitor cannot be left where they were, because the address has already changed. |

Also settled: a build's id is the commit it was built from, so any deployment sends an open tab through one full load; `docs/foundation/README.md` is the notes' front page at `/notes/`; and a structure may stand on a landing, which the plumb line does.

**The spike's code is kept as the start of the build,** not as evidence only. The collections' schemas, the generator, the routes, the navigator, the host and the suite are what the design describes and are tested. What is stand-in and will be replaced: the two stages, the table of positions, the drawn frames, the `/spike/` prefix and its 404 endpoint, and the page styles, which are not the design's (a plate's text is cut off at the right at 1280 pixels wide).

Not known after it: a physical phone, touch and a screen reader; layout shift when a directly opened part moves its words into the panel; the rule for links out, which is not built, so the notes still render every repository link as written; fetching ahead, the manifest and the two check scripts; and `on` for 150 parts.

The copy lacks seven texts, the six the spike found and the cabin's five step lines counted as one: `design/briefs/copy-texts.md`.

## The frames spike: accepted as a spike

By GPT-6.2 Astra to `design/briefs/frames.md`. Findings in `docs/spikes/frames-on-a-phone.yml`; evidence in `design/proof/frames/`; the phone's Rig at `/proof/` at phone width, and a check page for physical phones at `/proof/check/`.

What the design lead looked at and ran: every one of the 35 phone pictures at full size; eight of the paired screens beside the phone storyboard; the phone's Rig live at 390 by 844 on the development address; a third cold run of the renderer, whose 219 files matched the maker's two byte for byte; `/proof/?bench=1`, which completed with the same triangle counts as before; and the interaction suite, which passed under the original line and passed two of four runs under the contour line (below).

**The pipeline is proven.** A pose is drawn on demand, the cabin's five steps included. One part index answers the pointer, the live callouts and each picture's record. The render repeats. The hardest screens work from a picture and its record: the cabin's steps, the events wire with GitHub off the picture, a tool chosen from a list and marked, a sheet that moves picture and marker together, a phone on its side, a context refused or lost. The phone's bytes are well inside every limit at 780 pixels wide.

**As pictures, the set is uneven, and it is as finished as the scene is.**

| Pictures | Judgment |
|---|---|
| The opened cabin's five steps; Xolotl | At the bar. The cabin's screen is better than the storyboard's. |
| The ground, the legs, the cabins, the mast, Prove, Review, Merge | Good compositions. The mast's figures and platforms are sketch detail, as known. |
| The workbench stop | Not accepted. The racks are a small band across the middle, with line-drawn beams in front of them. |
| The Own landing | Not accepted. The mast's pole fills a third of the frame as a dark slab. |
| Boat, the Deck horn, the Seek light, the Toha template | Their views keep the whole workbench or crane in paint. The concept says the part alone. The bodies are sketch detail. |
| The five horizon lights | Not usable: a speck of light and a speck of Rig on an empty plain. Their views are dropped from the design. |
| The six wires | Three share one camera, and two routes leave the frame. The five wires not yet framed are a known unknown. |

**The phone's tags are not the concept's.** On the cabins and workbench stops five tags stand in a column over the left of the picture, on top of the parts they name, and a leader crosses the caption. `DESIGN.md` puts a tag on open ground or sky beside its part. The record makes a placed tag possible; the placement is not yet designed, and goes in the feature documents.

**The part index found a real fault at once.** In the legs view the Caddy gate's callout is now hidden, because the gate is covered at its anchor at that camera. The callout had been pointing at a covered part since the first proof. The build's check now fails on this.

**The interaction suite is unreliable under the contour line on a software renderer.** Two of the design lead's four runs failed at one step: a click on leg 02's callout straight after a drag found the canvas at the click point. By hand the callout stays visible through a turn. The likely cause is a callout still moving as the view eases back, on a renderer drawing two or three frames a second. The suite should wait for the view to settle; the design now says a hidden callout is hidden in place and the others do not move.

Its proposed design changes:

| Change | Verdict | Reason |
|---|---|---|
| The phone set is 780 pixels wide, and a picture's width is part of its name | Accepted | At 1170 the set and one picture are over their limits; at 780 the largest picture is 101 kB of 150. One rendition is built; a second can be added if a phone shows 780 to be soft. |
| The part index is a pass of its own over the same geometry | Accepted | The contour line paints into the multisampled canvas, where an index beside the paint would be averaged. Drawn only when asked for. Its cost on hardware is not read: the benchmark does not draw it. |
| An anchor outside the picture is told apart from a covered one | Accepted | Cover cannot be sampled where there is no picture. The record now says seen, covered or out. |
| The picture and its markers share one fit to the area above the sheet, limited so the picture's edge never shows | Accepted | Measured: both moved 90 pixels together. The stage also tells the tour when a decoding picture has been swapped in. |
| The five horizon views need a framing decision | Decided: dropped | A light is shown from the view of the fitting its line reaches, with a marker at the picture's edge, as the events wire already shows GitHub. 40 desk frames and 30 phone frames. |

A clip of one flight is 904 kB against a limit of 200 kB. The cross-fade is the climb. The clip stays on the check page for the operator to compare and is otherwise out of the design.

Not known after it: anything on a physical phone; a render on a second kind of machine; the cost of the index pass on a graphics card; `shotFor` over all 185 addresses, which needs what carries each part; the store and lock for accepted frames, which were outside the brief.

To serve the phone's Rig or the check page from a fresh checkout, `node scripts/frames.mjs` has to be run first, about two minutes: the pictures are build output and are not committed.

## The copy texts: accepted

By Gemini 4 Neon to `design/briefs/copy-texts.md`. All seven items are in `design/copy/copy.yml`; the check reports 173 plates, 467 source references and no errors. The design lead read each text beside its source, and the five step lines beside `docs/foundation/workspaces.md`.

Answers to its questions:

1. **Placeholders.** `{name}`, `{rig_name}` and `{stack_name}` in braces are the form. The two climb links take the `rig_name` of the place they lead to ("Climb up: Cabins"), not its two names joined.
2. **The check.** `design/copy/check.mjs` is not extended. The schemas in `src/content.config.ts` enforce the limits on the new texts, and the copy file and its check are retired when the collections become the source.

The generator and schemas were extended by the design lead to carry the new texts: the ground as a tenth place, the page that is not there, and the events table's headings. The collections are regenerated, nothing is dropped, and the navigation suite still passes.

## What carries each part: written for 172 of 173

In `src/content/relations.yml`, from each plate's `carried_by` sentence, checked against the table of kinds and for cycles. The copy's check, the generator's check and the navigation suite pass.

What the foundation notes do not say, for the next survey and not invented here:

1. **Which hosts carry a Wyrwood agent.** The notes say "Docker hosts" and name none. They also say the workstation's play deploys "Wyrwood", without saying that is the agent. The Wyrwood agent has `on_unknown`.
2. **Whether the data role runs the Arcane agent and the socket proxy.** The notes say "workers" run them, and the plates of legs 02 and 04 name them. Leg 03's does not. Both pods are on legs 02 and 04 only.

One entry written earlier is corrected: Wyrwood's tree stands on the OpenBao vault, as its concept and its plate's sentence say. It had been put on leg 01, which is where its controller is, and the controller is a pod of its own.

One thing for the copy and the feature documents to agree: Beholder, Boat, the Deck horn and the Seek light are landmarks with bodies of their own on the bench deck, and their plates say a tool rack carries them. The data follows the plates.

In the same pass:

- **The interaction suite waits for a callout to stand still** before a pointer acts on it. Seven runs under the contour line and three under the original passed.
- **The Caddy gate's callout in the legs view is a framing decision, not a fault in the data.** At that camera Xolotl's head stands in front of the gate and a sliver shows. It goes to the legs view's feature document: move the camera, or name another part.
- **Pods were being read as covered when they were not.** A pod's anchor is above its housing, in the air, so the part index read whatever stood behind. Cover is now read at a point inside the pod's body; cables and leaders end where they did. Every picture of the accepted frames is unchanged, byte for byte, and 53 of 108 records changed. In the build a body's callout anchor and its cable fittings are separate points, as `the-scene.yml` already says.

## The technical design, reviewed a second time

By GPT-6.2 Sol, read-only, on the three documents as they stood after the spikes. The verdict: request changes; ready for an integration slice; the full build plan should wait. All eight findings are accepted.

The design lead checked the two findings that claimed a fault in running code before accepting them. For the first, six new cases were written into the navigation suite and all six failed; after the fix all 54 pass. For the second, the proof's error path was read: it writes a message and never marks itself settled.

| | Finding | Verdict | What was done |
|---|---|---|---|
| P1 | A wire step can lose to a page still arriving; Close after a step leaves the panel open | Accepted; fixed now | A step takes a request number like any navigation. Close goes back past every step within the address. Fixed in `src/rig/navigator.ts`, with six cases in the suite. |
| P1 | A picture that fails leaves the new destination's words over the old picture, and never settles | Accepted; for the integration slice | The design now says: a destination is its words and its picture follows; the frames stage veils its picture the moment the place changes; a picture that fails or takes eight seconds leaves a stated failed state; focus moves to a picture-borne control only once the stage settles. Building it needs the navigator and the real frames stage together. |
| P1 | `shotFor` left destinations and markers undefined | Accepted | Restated in two stages: candidate shots from the data alone, then the choice from the records. Marks are a list of names, so a light's two markers fit. The visitor is a named point. The check covers all 185 addresses and all 33 steps. With script off a wire's page shows every step's marker and the cabin's steps carry their own pictures. |
| P1 | The phone's visit budgets had no visit-level check | Accepted | What counts before first use is defined, what is fetched ahead counts, and over frames no page is fetched ahead. Three journeys are measured in the suite on every change. The spike's 905 kB climb is now described as what it was: the proof's presenter, with no pages fetched. |
| P2 | The record's form and the fit in the design disagreed with the code | Accepted; the design was wrong | The design now states the form the renderer writes, a 0 or 1 flag with out read from the position, and the fit the spike measured, to the clear area. One decoder, `fixFrom`, is named as the only reader. The marker test through a resize, a crop and a stage replacement is the slice's. |
| P2 | A repeated body could not be placed; the wire's step and the cabin's entry were not in the contract | Accepted | A part on several carriers is one part drawn on each, with one index and one address. A step lights and offers its part's plate by a link, which is what the retained page already renders, and the concept's sentence is corrected to match. A wire end on the cabin is a link to its wire at the step that stands there. |
| P2 | The laptop's run skips the part index and the render path the design proposed; the risk overstated the evidence | Accepted | The design now draws by the path every reading was taken on, the canvas's own multisampled buffer. A frame that draws the index is counted, and at the present allowance is over the limit; a reading with the index drawn decides. The risk's wording is corrected: one run under the older line is a baseline, not evidence that the look holds. `design/briefs/proof-benchmark-index.md`. |
| P2 | No clean, safe artifact to publish | Accepted | `pnpm build` is the one build and is a Node script, so the deployment action needs no other tool. The proof's and the spike's routes are not built for a deployment, and the check fails a `dist` that holds them. One commit is one artifact, because the lock names every picture. |

Also taken: the retained pages hard-coded six texts the copy now has, the failed message, the events table's headings, the four links onward and the page that is not there; all now read the copy. The inventory of 40 and 30 frames is marked as the design's and not yet rendered. `/spike/manifest/` and `/spike/notes/` are not built; both are in the slice.

**On what comes next, the design lead agrees with the reviewer.** One integration slice before the build is planned: the navigator and the real frames stage together, `shotFor` over every address, the three journeys measured, and the site's own routes and build. It is a slice and not the build: the live scene on a desktop is not in it. The brief is `design/briefs/pages-and-frames-together.md`. Recommended to Opus 5.5, who built the navigator where the three first findings meet, with GPT-6.2 Sol reviewing the result.

Not checked by the design lead: the reviewer's blocked-picture reproduction was confirmed by reading the proof's code, not by running it. Firefox and WebKit were not run on the six new cases.

## The benchmark with the part index: accepted

By GPT-6.2 Astra to `design/briefs/proof-benchmark-index.md`. The design lead ran `/proof/?bench=1` with and without `index=1`, and at load 3 with it, and the interaction suite under the contour line. Without the switch every phase's counts are what they were, to the triangle.

The index pass submits the paint pass's triangles again, as the design had estimated: at load 3 a frame that draws it submits 1,446,080 at arrival against 1,021,352 without. The design's reasoning stands and its estimate is replaced by the measurement. One thing is added: at sixty frames a second and ten index draws a second, one frame in six draws the index, so a run's 95th percentile with the index drawn is an index frame's time. The frame-time limit already governs those frames; the laptop's reading says whether the allowance of 350,000 source triangles survives it.

Not checked: the ten-run matrix with the index, which the maker ran on an accelerated clock and the design lead did not; a graphics card.

## The integration slice: accepted

By Opus 5.5 to `design/briefs/pages-and-frames-together.md`. Findings in `docs/spikes/pages-and-frames-together.yml`; the site's routes in `src/pages/`, its code in `src/rig/`, its build in `scripts/`, its suite in `tests/site/`.

What the design lead ran: the site's suite, 60 of 60 in Chromium, twice, the second time after two changes of his own; the navigation spike's suite, 54 of 54; the proof's interaction suite under both ink lines; and the built site at phone and desk size, six pages by eye. Firefox and WebKit cannot start in this workspace. The navigation spike's three-browser result was run on a sandbox, as its findings say, so there is no discrepancy; the slice's suite has not been run there.

| Item | Verdict |
|---|---|
| A destination's words and picture | Accepted. A delayed, a blocked, an eight-second and an overtaken picture each end shown or failed, and focus waits for a picture where it needs one. |
| A frame for every address | Accepted as built; what it found is below. |
| What a visit costs | Accepted. Every journey is inside its limit, by a wide margin. |
| The site's routes and its build | Accepted. `pnpm build` now builds the site alone; the proof and the spike are built only when asked for. |
| One decoder, one marker | Accepted. Within one pixel through a sheet, a crop and a stage replaced. |
| Links out | Not reached. `design/briefs/links-out.md`. |

**What 162 and 129 of 218 mean.** `shotFor` works as designed; the numbers are a list of what is missing, and nearly all of it is the proof's scene.

| Why an address does not resolve | Phone | Desk | Whose |
|---|---:|---:|---|
| A wire's step is read at its part's body, which its own lit cable covers; five wires have no route in the record | 16 | 16 | A design gap, closed now: a step is marked at its fitting, and the index reads a lit route's fitting as the step's part. The scene then has to build it. |
| A mark is not in the record: the visitor, the identity keys, the workspace overlay | 20 | 21 | The proof's scene, which registers 82 of 173 parts. Closed when the scene is built from the parts list. |
| The part and everything that carries it are not in the scene: the keel, the decks, the mast, the pennants | 11 | 11 | The same. |
| Not seen in any candidate | 6 | 40 | On the desk, 33 are four tool racks and their tools, which have no close view in the proof. The rest are framing, for the feature documents. |
| A light whose line's part is not seen | 3 | 1 | Framing, for the feature documents. |

Beyond those, 98 parts on the phone and 64 on the desk resolve only by a carrier: the page shows where the part's carrier is, not the part. That too ends when every part is registered. And ten callouts on the phone and fifteen on the desk are not seen in their own place's picture, which is the feature documents' to put right.

Nothing in it changes the design. It does fix the order of the build: the scene from the parts list comes first, with default bodies and all six routes, because until then the build has to be told to allow unresolved addresses, and a deployment must not be.

Its proposed design changes:

| Change | Verdict | Reason |
|---|---|---|
| Remove the older `a-frame-for-every-address` from `frames.yml` | Accepted; it was the design lead's editing error | The revised text had been written over the design challenge of the same name, leaving the old section standing. Put right. |
| Say which part a light's line reaches | Accepted, differently | The slice took the first entry of `speaks_to`, which is an order nobody would know to keep. A light now names the part outright, `reaches`, and the generator fails a light without one. |
| A rule for a step covered by its own route | Accepted | A step is marked at its fitting, not its part's body. |
| Register the visitor and the missing parts; give the desk its rack views | Deferred to the build | The scene's work, and the first piece of the plan. |
| Say where close views live | Accepted | With the scene, as a table for each frame set. The parts list's `view` field is removed. The masthead view is not in the inventory. |
| One rule for counting a picture fetched ahead; fetch ahead only when scrolling toward the stop | Accepted | Bytes count in the stretch they arrive in. The fetch rule is written and not yet built, because the slice's climb is walked by links. |
| The build runs `shotFor` and the data file carries the result | Accepted | The browser could not choose without fetching every candidate's record. |
| `fixFrom` takes two arguments | Accepted | The fitted placement already carries the clear area. |
| Favicons and a page's byte limit in the table of what is deployed | Accepted | 10 kB compressed; the largest page built is 5 kB. |
| A failed message of its own for a picture | Accepted, and written | "The picture for this view did not load; the words are complete. Open it directly:" |
| The routes module takes a base, so the spike stays under `/spike/` | Noted | An arrangement of the code, retired with the spike. |

Two things to know about the slice's numbers. It loads no fonts, so its first view of 72 kB is about 52 kB short of the design's. And its pages are the spike's plain reading pages, not the look in `DESIGN.md`: on a phone some tags run off the picture's edge.

`pnpm build` no longer builds the proof. The frozen copy the operator reads is built with `pnpm astro build`, as before, after `node scripts/frames.mjs`.

## The technical design, reviewed a third time

By GPT-6.2 Sol, read-only, with the slice's code beside the documents. The verdict: the first milestone is ready to draft; the plan for the whole build needs changes first. All eight findings are accepted.

| | Finding | Verdict | What was done |
|---|---|---|---|
| P1 | The frame results show more than missing bodies: 98 and 64 destinations are shown by a carrier, every wire fails, callouts fail, and the suite passes because some picture exists | Accepted | The milestone's done-condition is written, in seven parts, in `the-scene.yml`. Stand-ins go on a committed list that the check holds to. The selection rule is restated: the first candidate in which every mark can be drawn. The light selector's fault was confirmed by reading it. Code queued. |
| P1 | One cable through a wire's steps would join telemetry's loose end to ClickHouse; the cabin's entry step was worked out, not named | Accepted | A wire is now one or more cables that are not joined, with each step at a named waypoint. Each wire names its step at the cabin. Writing them out showed the design and the concept disagreed on credentials: the concept says the roots, and the design now does too. |
| P1 | The deployment runs the permissive build, runs no suite, has no frames to fetch, and accepts a build with no commit | Accepted | `pnpm build` is strict. A draft build that allows what does not resolve is a second command, for laptops, until the milestone is done. A deployment is three steps, the same in both actions. Nothing is published today, since no target is set. Code queued. |
| P2 | The triangle allowance still hangs on the laptop, and a percentile over all frames does not govern index frames | Accepted; the design lead's reasoning was wrong | Drawing the index less often does not lower what an index frame submits. An index frame now has its own limit, two display intervals, read on index frames alone. The benchmark reports them apart, built now. |
| P2 | The visit test walks links, charges bytes to where a request began, and has no fonts | Accepted | The design states the three things the measurement owes. They are met when the phone's scroll-driven climb is built, which is after the first milestone. |
| P2 | A picture fetched ahead can undo its own timeout | Accepted | Confirmed by reading: the timeout does not retire the request. The design says the failed state is final for that request. Code queued. |
| P2 | Links out: match on the parsed address, say what replaces a link whose text is the address, test an unlisted source | Accepted | Written into `content-and-pages.yml`. The maker has been told. |
| P3 | Two places still said the benchmark skips the index | Accepted | Both corrected. |

The code fixes, made once the checkout was free. The site's suite is 73 of 73 and the navigation spike's 54 of 54, in Chromium.

1. **Done.** The light selector takes the first candidate in which the light can also be drawn, with a test on a small fixture.
2. **Moved to the first milestone.** A wire's marks looked up by step. The slice's pages, stage and tests all name a step's mark by its part, and the records hold no fittings to name instead. Changing the lookup alone would leave every wire's page with no markers. The strict check already fails all six wires, so nothing passes falsely meanwhile.
3. **Done.** A picture's timeout retires its request, with a test that holds a picture fetched ahead and releases it after the failure.
4. **Done.** `frames.unresolved.json` and `frames.standins.json` are committed, the check and the suite hold the result to them, and anything new fails.
5. **Done.** `pnpm build` is strict and fails today, as it should; `pnpm build:draft` passes; `pnpm build:deploy` adds the clean-commit rule.
6. **Done.** The check of the built site refuses any build id that is not a commit's.
7. **Done.** Both deployment actions fetch the accepted frames, build strictly and run the suite against what was built. The fetch fails today with a message saying why: no frames have been accepted.
8. **Done.** The visit test counts bytes as they are received. Its numbers did not move: 72 kB, 56 to 98 kB, 843 kB.

**The operator's run list does not change:** the same seven addresses. The reports for the runs with the index drawn now carry one more table, index frames beside the rest, so the frozen copy is rebuilt first.

## Links out of the site: accepted

By Sonnet 5.5 to `design/briefs/links-out.md`, with the third review's three additions. The design lead ran both suites and searched the built site himself: no file holds `github.com`, the name of the private owner, or the address of any of the seven repositories. The only outside addresses in 327 files are the site's own, in the sitemap, and two XML namespaces. One string looks like a repository and is not: the npm package name `@wyrd-company/t3code-cli`, which is the notes' own text.

All 248 links in the notes and all 248 source rows on the plates are now text. They become links as the operator marks each source public in `src/content/rig/links.yml`, which refuses the mark without his name and a date.

Two pieces of wording are new and are not from the copy: "an outside source", for a link whose own text was an address under a source the list does not name, and "Documentation", for a plate's link to a product's documentation, which no plate has yet. Both are acceptable as they stand and go to the copywriter with the next pass.

Not checked: addresses written with character entities or percent-encoding inside running text, which the maker also names.

## Answers to the second round
## Answers to the second round

**To the copy questions.**

1. Level 04's callout is "The landings" at `landing-frame`, and the climb starts there. A wire's step is at a part and opens its plate; the visitor on the ground is the one step with no plate. The model exchanges wire starts at the Agent sessions machine. The skills wire's fourth step is at `skills sync` and its fifth at the Agent sessions machine.
2. One plate for the optional toolchains.
3. `source_repo` is a list, the main repository first, and the plate links each.
4. `design/copy/voice.md` now says "Caddy gate".

**To the questions about the 3D work.**

1. The stop condition should not have bound. No later brief stops on a frame time from a software renderer.
2. The contour line is the look, with short creases dropped and no outline on lettering, windows or engraving. It becomes the proof's default; the original stays selectable until the operator's readings are in.
3. The work that does not depend on the line proceeds now.
4. The fallback is not triggered. The cabin has a brief to itself, and the fallback attaches to that brief's result.

**Changes to the Rig that followed.** The six Feature groups in a cabin are six machines, each a part with a plate. There are five horizon lights; Cloudflare R2 is the fifth. The registry's line ends at the new cabin. The reporting lantern hangs behind Prove, and the contact and upstream lanterns behind no landing.

## Answers to the specialists

**To the copy questions.**

1. Level 03's seven callouts are the five tool racks, Boat and Beholder, as drafted. The Deck horn and the Seek light are reached from their rack and the manifest.
2. Level 01's seventh callout is Xolotl. The NATS trunk is named on two wires and has its own plate.
3. A plate's Source row links the repository at its short revision, as the proof does ("Homelab · 819ab74"), and the foundation note. The survey date is one line beneath the rows.
4. The lede and the "What it is" row keep the jobs the copy gave them: the lede pairs the part's body with what it does, and "What it is" is the plain statement with no Rig words.
5. Review's actor is "Independent reviewer". Merge's actor is "Whoever holds merge authority". The notes do not restrict either to an agent or an operator.
6. The night walk has no caption. Its only words are the "Stand still" control.

**To the phone questions.**

1. `display-level-sm` is 36 px.
2. A plate over the held view is right for every part that is not a landmark. The close views are the eight landmarks and the opened cabin.
3. Landscape is the reading layout. There is no second, wide set of frames.
4. The altimeter stays on the right. The dock is in reach of either thumb, and a setting for handedness is more than an abbreviated experience needs.
5. A phone uses authored frames only. The operator's answer on phones covers it.

## The workspace container, 2026-12-23

The operator told the twelve steps, saw three rounds of drawings, and approved the third the same day. What was decided, and by whom:

| Decided | By |
|---|---|
| A shipping container replaces the cabin that opened in five steps. Its long side folds down, and it is 12.2 m long so that six racks fit | The operator |
| `menagerie` on the crane's lifting bar, in place of the Toha template's sign on its tower. Nothing on the container's roof | The operator |
| The twelve steps, the six racks, and the units of the first three | The operator |
| No plaque for Claude, Codex, Antigravity and Pi, and each lights in its own colours, at random. Grok is left out, since it is on its way out | The operator |
| The strip shows only what connects the workspace to the outside: Caddy, SSH, T3 Code, Xolotl, Telemetry | The operator |
| The units of Toolchain, Projects and Repos | The design lead; approved in the pictures |
| The events and skills cables end outside, and their last steps light inside | The design lead |
| At rest the container is closed and running, and selecting something inside it lowers the side | The design lead |
| The rules about the earlier cabin's plate, cradles, dish and open end are dropped, with the choice of 2026-12-16 to close that end | Follows from the first |

## Names

The copy notes' nine naming questions are decided by one rule, written in `docs/concepts/the-rig.yml`, `naming`: a part takes the stack's own name, and where two parts would share it each adds its body on the Rig.

| Was | Is |
|---|---|
| The deck (under the cabins) | Overlay deck |
| The open deck (level 03) | Bench deck |
| Rack (level 02) | Cabin rack |
| Rack (level 03) | Tool rack |
| The vault / OpenBao | OpenBao vault; the command is `bao` |
| Edge gate / Edge Caddy | Caddy gate |
| Cabin door / Caddy (workspace) | Caddy socket |
| Trowel (leg 02) | Trowel pod |
| Trowel (cabin) | Trowel unit |
| Deck service / `deck` horn | Deck pod / Deck horn |
| Seek service / `seek` light | Seek pod / Seek light |
| Menagerie (leg 05) | Menagerie pod |
| Legs & keel | Legs and keel |
| The tool racks | The catalog's own titles: Planning, build and release; Agent tools, search and communication; Evidence and publishing; Shell, data and infrastructure; Workspace commands |
| Open the cabin | Play the steps |

## What is not known yet

| # | Unknown | Kind | How it gets settled | Who | Lands in |
|---|---|---|---|---|---|
| 1 | The frame time on real hardware, as the buffer and the triangle count grow | Spike | A first reading of the frozen copy at two window sizes; then `design/briefs/proof-benchmark.md` and one seven-minute run | Operator, the proof's maker, then design lead | `docs/spikes/frame-time-on-the-laptop.yml`; the four candidate budgets in `the-scene.yml`; `docs/assumptions/one-scene-holds-fifty-frames-a-second.yml` is replaced |
| 2 | The feel of the climb by hand | Conversation | The operator climbs the scene assembled from the parts list, at piece 10 of the first milestone's plan, and says where it fought him | Operator | `docs/assumptions/native-scroll-drives-the-climb.yml` is replaced; feature documents |
| 3 | Whether the cabin meets the bar in the operator's eyes | Conversation | He looks at the opened cabin | Operator | `docs/risks/finish-falls-short-of-the-bar.yml` |
| 4 | Whether the scene made from the parts list gives every destination a frame in both sets | Groundwork | The first milestone, to the done-condition in `the-scene.yml` | The build, then design lead | `docs/technical-designs/the-scene.yml`, `frames.yml` |
| 5 | Which source repositories a public site may link to, and the rule that enforces it | Answered on 2026-12-24 | "What the site may link to", above. The rule and its check are built, to `design/briefs/links-out.md` | Nobody | `src/content/rig/links.yml`, in the publication milestone; `docs/risks/private-material-reaches-a-public-site.yml` |
| 6 | On a physical iPhone and Android phone: whether 780-pixel pictures are sharp, how long one takes to decode, and whether a clip follows a thumb | Conversation | The operator opens `/proof/check/`, follows it, and copies its readings | Operator, then design lead | `docs/spikes/frames-on-a-phone.yml`; `docs/technical-designs/frames.yml` |
| 7 | Whether navigation works on a physical phone, by touch and with a screen reader | Conversation | The operator and a screen reader on the spike's pages; the desktop cases are proven | Operator, then design lead | Feature documents |
| 8 | Where the public site is hosted, and where accepted frames are kept | Answered on 2026-12-24 | Cloudflare Pages, and the public assets bucket under `rig.wyrd.team/frames` | Nobody | `docs/assumptions/cloudflare-pages-hosts-the-site.yml`; `frames.yml`; `content-and-pages.yml` |
| 9 | Whether the Rig's element may be an exception to the stack standard's React islands | Answered on 2026-12-24 | Yes: a plain custom element | Nobody | `docs/technical-designs/the-scene.yml`, `the-element-and-the-stack` |
| 10 | What each part speaks to, as data, for the 159 parts not yet written; and three things the survey does not say (below) | Groundwork | `speaks_to` is written from each plate's `wired_to` sentence when the pages are generated; the three go to the next survey | Design lead; the survey | The parts list: `speaks_to`, `on_unknown` |
| 11 | The camera and the tag placement for each view, in both frame sets: the workbench stop, the Own landing, the bench's landmarks and the phone's tags first | Prototype | Designed view by view in the feature documents, on the proof's cameras | Design lead | Feature documents; `src/proof/shots.js` |
| 12 | The camera framing of the five wires not yet traced live | Prototype | Framed with the method the events wire proved | Design lead | Feature document for the wire view |
| 13 | What a frame that draws the part index costs on a graphics card | Spike | `design/briefs/proof-benchmark-index.md`, then one more sitting on the laptop | The proof's maker, operator, then design lead | `docs/spikes/frame-time-on-the-laptop.yml`; the budgets in `the-scene.yml` |
| 14 | Whether the renderer repeats on a second kind of machine | Groundwork | A render on the integration image | The build | `docs/technical-designs/frames.yml` |
| 15 | Which products have documentation on wyrd.foo for a plate to link to | Research | Checked when the pages are generated; the survey names only the Dev Containers documentation | Design lead | The parts list |

The nine risks in `docs/risks/` after the review of the technical design:

| Risk | State |
|---|---|
| Finish falls short of the bar | Reduced. The developed parts are at the bar; the rest of the Rig is still at sketch detail and is finished when the site is built. |
| The look does not hold in real time | Open, at the likelihood it had. Under the contour line on a production build, with the part index, the weaker machine prints 16.8 to 19.4 ms at six megapixels at four times the proof's triangles, and the M3 holds everything in its window. That load is copies, which raise the triangle count and not how much of the frame is filled. The assembled scene, then the finished one, are read on the weaker machine. |
| Interaction is unproven | Reduced. Navigation between generated pages passes its suite in three desktop browsers. Waits on the operator's hands, a phone and a screen reader. |
| The Rig hides the words | All but retired. A plate for every part; the pages are still to be generated. |
| First paint waits for the Rig | Reduced. To be measured again on a production build of the finished proof. |
| The site drifts from the stack | Unchanged in likelihood; it has its check. |
| Private material reaches a public site | Unchanged, low. |
| A phone cannot carry the live Rig | Retired by decision, and the phone's Rig from frames now runs. |
| Tools do not read as parts | Retired by decision. |

`DESIGN.md` lints with no errors. Its warnings are the scene's colours, which no page component references, and the `motion` block, which the published linter does not read yet though the format defines it.

## The operator's answers

The first pass ended with five questions for the operator. He answered all five on 2026-12-03. His words, and where each is written:

| Question | His answer | Where it is written |
|---|---|---|
| Is the site public, and which workspaces may it name? | "Yes it will be public. It can use real workspace names - but naming the workspaces is not important. What is important is that it show how workspaces work." | `the-rig.yml`, description; `cabins.yml`, description, `cabin` and `wire-ends`; `docs/risks/private-material-reaches-a-public-site.yml` |
| How deep does the reading go? | "The visitor should not have to leave the site to learn more - up to a point. If we have documentation on wyrd.foo, then at some point they can go there for that." | `the-rig.yml`, `reading-layer` and `plate` |
| Is there a company mark and typeface to follow? | "Yeah, just keep the word WYRD for now" | `DESIGN.md`, Typography |
| Are authored frames acceptable on a phone that cannot hold the live Rig? | "Yes. Mobile can have a abbreviated experience. The primary intended viewport is a desktop." | `the-rig.yml`, `viewports`; `DESIGN.md`, Layout; `docs/risks/the-phone-cannot-carry-the-live-rig.yml` |
| Who keeps the site true as the stack changes? | "Sound good, and we will probably also update skills to do so as well." This agrees to the survey date on every plate and a refresh that regenerates the parts list. | `the-rig.yml`, `truth-to-the-stack`; `docs/risks/the-site-drifts-from-the-stack.yml` |

His last answer points at work outside this repository: changing the shared skills so that work which changes the stack also refreshes the survey. It is not designed here.

## Questions for the operator

Asked now: one, his approval of the plan for the first milestone, with its three questions. They are at the top of this document and in the plan's last section.

Not asked now. Each is asked at the stage it gates, and is kept here so that the question and its recommendation are not lost.

1. **The look of the model and the climb by hand.** He asked to be told when to critique it, the proof being a test rig. He is asked at piece 10 of the plan, when the scene is first assembled, for the layout, the views and how the climb moves; and as each level is finished, in the milestone after, for the look against the bar he set. Until then the accepted cabin and Xolotl frames are the working standard, on the design lead's judgment.
2. **One benchmark run on the Radeon 610M, at piece 10:** `?bench=matrix&index=1` on a production build of the assembled scene. The sitting on the frozen copy is done: all seven runs on the Radeon 610M and two on the Apple M3.
3. **The phone check, with piece 13.** On an iPhone in Safari and an Android phone in Chrome, open `/proof/check/` upright and follow its steps: scroll from Cabins to Workbench and back, switch the flight and repeat with one fast reversal, test the sheet, turn the phone, copy the readings. Then the same at `/proof/check/?width=1170`, and say whether the 780-pixel picture looks soft beside it. If he has only one phone, the other is a gap to name. It gates the plan for the phone's climb.
4. **May the Rig's element be a plain custom element, not a React island?** Answered on 2026-12-24: yes, as an exception for this one element. The reason is in `docs/technical-designs/the-scene.yml`, `the-element-and-the-stack`.
5. **Where is the public site hosted, and where are accepted frames kept?** Answered on 2026-12-24: Cloudflare Pages for the site, and the company's public assets bucket for the frames, under `rig.wyrd.team/frames`.
6. **Which source repositories may a public site link to?** Answered on 2026-12-24, under "What the site may link to", above.

## The briefs

| Brief | Work | State |
|---|---|---|
| `design/briefs/3d-proof.md` | The Rig in a real browser | Done by GPT-6.2 Astra; accepted as a proof |
| `design/briefs/phone-concept.md` | What the Rig is on a phone | Done by Opus 5.5; accepted |
| `design/briefs/copy.md` | The voice, and one of each kind of surface | Done by Gemini 4 Neon; accepted |
| `design/briefs/copy-plates.md` | A plate for every part | Done by Gemini 4 Neon; accepted |
| The finish brief of the second round | The ink line, the cabin and Xolotl | Stopped at the ink line by its own stop condition; replaced by the two below and removed |
| `design/briefs/cabin.md` | At first the opened cabin to its finish, done by GPT-6.2 Astra and accepted. Rewritten for the workspace container that replaces it | To be built |
| `design/briefs/rack-clears-crane.md` | The cabin rack, its cabins and the bench deck's corner make room for the crane's tower | To be built |
| `design/briefs/copy-followups.md` | Seven plates and five corrections | Done by Gemini 4 Neon; accepted |
| `design/briefs/proof-findings.md` | The proof's fourteen open findings | Done by GPT-6.2 Astra; accepted |
| `design/briefs/proof-small-fixes.md` | Five small fixes: two leaders, the rack's tags, the meter's wording, one level name over the machine | Done by GPT-6.2 Astra; accepted |
| `design/briefs/proof-benchmark.md` | Switches for a buffer cap and a geometry load, and one run that prints a table | Done by GPT-6.2 Astra; accepted |
| `design/briefs/frames.md` | The phone from frames, hardest cases first | Done by GPT-6.2 Astra; accepted as a spike |
| `design/briefs/navigation.md` | One navigation path end to end, with a stand-in for the scene | Done by Opus 5.5; accepted. Its first stop rule halted it over four fields of Xolotl's longer page; the builder was told to widen the type and go on |
| `design/briefs/copy-texts.md` | Seven missing texts, the cabin's five step lines among them | Done by Gemini 4 Neon; accepted |
| `design/briefs/pages-and-frames-together.md` | The integration slice: navigator and frames stage together, a frame for every address, a visit's cost | Done by Opus 5.5; accepted |
| `design/briefs/links-out.md` | Which links to the outside are shown, and the check that proves it | Done by Sonnet 5.5; accepted |
| `design/briefs/proof-benchmark-index.md` | The benchmark with the part index drawn | Done by GPT-6.2 Astra; accepted |

Three briefs change `src/proof/` and run one after another: the small fixes, the benchmark switches, the frames. The frozen copy has been rebuilt with the benchmark switches.

Two briefs written in this pass carried a rule that stopped all of the work over something most of it did not depend on: the second round's finish brief, and the first rule of the navigation brief. A brief's rule for trouble now ends one item, names what goes on without it, and tells the maker to make the smallest change to a wrong design and report it.

## References

- The chosen storyboard: The Rig. Its stills are in [`references/the-rig/`](references/the-rig/), converted to WebP. Its model source is `design/rig-storyboard-source/`.
- The bar for finish: Signal Moth, [`references/signal-moth/`](references/signal-moth/). Taken from it: every surface of the object drawn with care at the nearest view, few and quiet labels, one soft grounding shadow, and transitions that are things done to the object.
- The climb past Frame, Own, Prove, Review and Merge: The Wired Isles, [`references/wired-isles/08-spire.jpg`](references/wired-isles/08-spire.jpg); the clip it comes from is `f/clips/07-spire.mp4` in the archive. Taken from it: five waystations on a spiral, each tied to the skill behind it.

The full storyboards, including their films, fonts, pages and the phone storyboard, are in the team's private archive, and are no longer served. Earlier notes in this map that name `public/storyboards/<letter>/` refer to that archive, where `i` is The Rig, `j` is Signal Moth, `f` is The Wired Isles and `phone` is the phone concept. The proof's uncommitted captures from earlier rounds, including `design/proof/fixed-run.mp4` and `design/proof/phone/`, are archived the same way, under their paths in this repository. The full storyboards are under the archive prefix `…/stack.wyrd.team-storyboards-2026-12-05/`, and the earlier proof captures under `…/stack.wyrd.team-proof-captures-2026-12-05/`.

## Where the storyboard and the design differ

The storyboard is the reference for the look and the views. Where it and the design documents disagree, the documents hold.

| The storyboard shows | The design has |
|---|---|
| Four flags on the mast: Frame, Own, Prove, Review | Five landings on a spiral ladder, with Merge at the masthead |
| A crow's nest with two operators | The crow's nest is the Review landing; operators stand at Frame and Merge |
| Four tool racks | Five racks and four hoists |
| A Xolotl pod on leg 01 as well as the figurehead; the crane on the deck | Xolotl only as the figurehead. The crane's tower on the overlay deck, as in the storyboard, with Leg 04 as the role that runs it |
| Xolotl carried by leg 01, "where it meets the prow" | Leg 01's role runs Xolotl, and the hull holds it at the prow |
| Up to eleven callouts a view, some in 10 px type | Seven at most, in type no smaller than 14 px |
| "Harnesses: five coding-agent CLIs" | The five harnesses named |
| No keys, owner marks, pennants, Kaizen locker or overlay rings | All five, as parts |
| "Nothing to steal: the container holds no token"; "Workspaces run for months" | Neither claim: the foundation notes contradict the first and do not support the second |
| Telemetry lines from several pods into the gateway | The telemetry wire starts at the gateway |
| A caption on the night walk | No caption |
| Four horizon lights, the registry's line to the crane | Five lights, the registry's line to the new cabin |
| Small modules in a row inside the cabin | Six machines, each with its fittings; since 2026-12-23, six racks of units in a shipping container |

## Ruled out

- **One change followed through the whole stack as the site's story.** Tried in the first prototypes and rejected by the operator. The progression of work is one stretch of level 04.
- **Wells, looms and fate.** Set aside by the operator after the first storyboard round.
- **A seventh wire for supply.** See decision 3.
- **Sound.** See decision 8.
- **Sliding the cabin rack away from the crane, or moving the crane.** Tried on a scratch copy of the scene on 2026-12-23, when the crane's tower was found inside the end of the rack. The cabins meet Wyrwood's trunk when the rack slides a little over 0.3 m, and clear the tower only at about 2 m, and the bench, the mast and the landings would slide with it. The crane holds the container where the operator approved it. The rack's corner is cut back instead: `design/briefs/rack-clears-crane.md`.
- **A separate reference site beside the Rig.** The addresses make the Rig and the reading pages one site.
