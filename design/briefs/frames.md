# Brief: the Rig from frames, hardest cases first

> This brief is done. The cabin with five steps that it rendered is replaced by a workspace container with twelve: `docs/features/the-workspace-opens.yml` and `design/briefs/cabin.md`.

You are proving that a website's central object, a 3D machine called the Rig, can be shown on a phone from pictures rendered ahead of time from the working desktop scene. The result comes back to the design lead, who reviews it. Do the work yourself; do not hand parts of it to other agents.

## The goal

Answer the six questions in `docs/spikes/frames-on-a-phone.yml`, hardest first, with something that runs, and write what you found into that document.

The desktop Rig is proven: it draws live, its opened cabin and Xolotl are at their finish, and its interaction works. A phone does not draw it live. The operator decided that a phone gets an abbreviated Rig from frames, a designer drew what that is, and a technical design says how the frames are made and shown. An independent reviewer read that design and found the places it would break. This spike goes to those places before anything else: a pose drawn on demand, a part's position that means the same thing live and in a picture, a render that repeats, and the phone screens where a picture is hardest to use. The easy screens come last, and may be left if time runs out.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/technical-designs/the-scene.yml`: `the-pose`, `the-stage`, `where-a-part-is`, `the-host` | The pose, the stage interface, the one definition of where a part is, and what replaces a stage. |
| `docs/technical-designs/frames.yml` | Shots, `shotFor`, the record, the renderer, the frames stage, the phone's budgets. |
| `design/phone/notes.md` | The phone concept: each view's layout, its decisions and its cameras. |
| `DESIGN.md`, Layout | The phone's layout. |
| `docs/concepts/the-rig.yml`, `viewports` | What a phone keeps and what it cuts. |
| `src/proof/` | The live scene. In `machine.js`, `project()` calls a part visible by depth alone, `pick()` knows one part, `placeCabin(t)` already takes the cabin's opening as a value, and `frame()` has a `hold` switch, added for the benchmark, that sets the cabin fully open at once. |
| `public/storyboards/phone/` (not committed; also served by the local development server at `/storyboards/phone/`) | The phone storyboard's frames, as the picture of what each screen is. |
| `design/copy/copy.yml` | Every name and sentence, including `sentence_short` for a phone. |

If your harness has the skills `web-craft` and `standards` (Interface and Marketing UX), the work is held to them.

## What is fixed

- **Frames come from the live scene.** The renderer draws with the proof's own stage. No second model, and no picture placed or retouched by hand.
- **The designs.** The two technical designs say what a pose, a fix, a shot, a record and a frames stage are. Where building shows one of them wrong, make the smallest change that works, carry on, and report it as a proposed change; do not quietly build something else, and do not stop.
- **A picture is not hit-tested.** On the frames stage every selection is a named link.
- **The climb cross-fades.** A scrubbed clip is something to compare against it, not something the phone depends on.
- **The phone's layout** in `DESIGN.md` and `design/phone/notes.md`: the dock, the chips, the caption at the top, one-line tags, sheets.
- **The look, the Rig and the names,** as before.
- **The desktop proof keeps working,** and `design/proof/interactions.mjs` passes. The benchmark keeps working: `/proof/?bench=1` gives the same thirty-second headline, and `?bench=matrix` still completes.
- **The proof stays the proof.** Add to it. Rebuilding it into the module layout of `the-scene.yml` is later work, not this.
- **The local dev server** stays running. Do not restart it.

## What is yours to decide

How the proof's machine exposes a pose. How the part index is encoded and read back. How the render page mounts the stage alone. How the frames stage shares the proof's tour. Encoding settings. How a sheet is dragged and dismissed. Which of the proof's named anchors stand for which parts in a record.

## What to build

In this order. Items 1 to 3 are the pipeline; 4 is the hardest screens; 5 and 6 are for the operator's hands; 7 is the rest.

1. **A pose on demand.** The proof's machine draws a pose given as plain values: a view or a point between two views, the focus, the cabin's opening, a wire lit. Its own frame loop draws through the same call. Show the cabin at each of its five steps and the camera at a third of the way from the cabins to the bench, each drawn cold with nothing played first.
2. **One definition of where a part is.** The geometry pass writes a part index. `where()` answers seen, covered or off as `the-scene.yml` defines them, and `pick()` returns whichever part is under the point, read from the same buffer. On the live proof, a callout whose part goes behind the hull when the view is turned disappears, and clicking any named part selects it.
3. **The renderer.** `scripts/frames.mjs` and its render page, with the browser build, the encoders, the fonts and the flags named in `frames.toolchain.json`. It draws a pose and reads the picture and the index buffer back in the same call. Run it cold twice and compare every file.
4. **The hardest phone screens,** from the phone set, with the frames stage behind the stage interface:
   - the opened cabin's five steps, as chips, each its own picture;
   - the events wire, whose first stop, GitHub's light, is off an upright picture: its step gets an edge marker, and the other four their markers;
   - a part chosen from a crowded view: a tool on the workbench's stop, picked from the list behind the control that says how many more parts the view holds, marked in the picture with its plate as a sheet;
   - a sheet rising and being pulled up: the picture and its tags move together, by the one fit function;
   - the phone turned on its side: the reading layout;
   - a desktop whose WebGL context is refused, and one whose context is lost mid-visit: the frames stage takes over with the desk set's ground, Xolotl and opened cabin, and the address and open plate are unchanged.
5. **One flight, both ways.** Between the cabins and the bench: the cross-fade, and a scrubbed clip, with a visible switch between them and a line on screen saying which is showing.
6. **A check page for the operator's phone,** at an address of its own: it walks him through item 5 in both scroll directions, the sheet, and turning the phone, shows the time each picture took to decode and whether a seek stalled, and has one control that copies the readings.
7. **The rest of the climb:** the other stops of the ten, with the level's two names and short sentence, the altimeter chips, up to five tags from the record, and the dock.

## What to measure

- The phone set's pictures at 1170 and at 780 pixels wide: bytes each, and the total, against the limits in `frames.yml`.
- Bytes transferred, cold, on a production build: the first view until it can be used, each further view, and the climb.
- The time one cold run of the renderer takes, and whether the two runs agree, file by file.
- Target sizes, text sizes and contrast on each phone screen, as the phone storyboard's `capture.mjs` measured them.

You have no phone and no graphics card. Whether a scrubbed clip follows a thumb, and how long a phone takes to decode a picture, are the operator's to read on his phones with the page from item 6.

## What to deliver

- **The phone's Rig,** at the proof's address when opened at phone width, and the check page. Say what the addresses are.
- **Findings** in `docs/spikes/frames-on-a-phone.yml`: add `findings` with one entry for each question, keyed `pose-on-demand`, `where-a-part-is`, `renderer`, `hardest-screens`, `flights` and `bytes`, each with `notes` and either a `rating` or a `verdict` with `measurements`; then `conclusion` and `next-steps`. Leave `flights` and the decode time open for the operator's readings and say so.
- **Evidence** under `design/proof/frames/`: each screen of item 4 at 390 by 844, beside the phone storyboard's frame where it has one; the record for the workbench stop drawn over its picture, a dot at every recorded part, coloured by seen or covered; the byte table; the two runs' hashes.
- **Your reply,** in this shape: the addresses; which of items 1 to 7 are built; one line for each finding; what you did not check; any change you propose to the technical designs or `DESIGN.md`.

Write only under `src/proof/`, `src/pages/proof/`, `scripts/`, `design/proof/frames/` and `docs/spikes/frames-on-a-phone.yml`, plus the package manifest and lockfile and `frames.toolchain.json`. Rendered frames are build output: write them under `public/frames/` and leave them out of any commit. Commit only if whoever dispatched you says to.

## What it is checked against

- The two technical designs: the pose, the fix, the shot, the record and the stage are what they say, or the reply says where they differ and why.
- The record drawn over its picture: every dot on its part, and every part behind another marked covered.
- The two runs' hashes.
- The side-by-sides with the phone storyboard: the same layout, with the finished scene in place of the sketch.
- The interface standard's floor for a phone: targets, text size, contrast, nothing on hover, every gesture with a control.
- The desktop proof's interaction suite still passing.

## When something will not work

Nothing in this brief stops the whole of it. Each rule below ends one item, or one part of one, and the rest goes on. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| The proof's scene cannot draw a pose on demand without changing how it is built (item 1) | The poses that cannot be reached: likely the cabin's first four steps and the point between two views | Everything else. Items 2 and 3 do not need it. Render what the scene can hold still: the ten stops, the cabin fully open, Xolotl, the events wire. In item 4 the cabin's chips then show only its last step, and item 5 is the cross-fade alone. |
| A part index cannot be written or read back in this renderer (item 2) | Seen and covered | Everything else. Records then hold positions only, and say that cover was not measured. Do not present depth as cover. |
| Two cold runs of the renderer differ (item 3) | Nothing | Report which files differ and by how much, keep the first run's pictures, and go on. |
| One screen in item 4 cannot be built from a picture and its record | That screen | The other screens, and items 5 to 7. |
| A design document is wrong: a type cannot hold what it must, an interface cannot do what the text says | Nothing | Make the smallest change that works, build on it, and report it as a proposed change with its reason. |

A render time or a frame time measured on a software renderer is a number to report, never a reason to stop. So is a picture over its byte limit and a clip that will not shrink.

Come back before finishing only if the work cannot go on at all: the proof no longer builds or draws, and you cannot tell why.
