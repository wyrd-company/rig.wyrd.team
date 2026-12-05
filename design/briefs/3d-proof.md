# Brief: the Rig in a browser

You are building a working proof of a website's central object, a 3D machine called the Rig, so that the design lead can decide how the real site is built. The result comes back to the design lead, who reviews it and combines it with two other pieces of work. Do the work yourself; do not hand parts of it to other agents.

## The goal

Answer the six questions in `docs/spikes/rig-in-the-browser.yml` with something that runs in a browser, and write what you found into that document. The questions are whether the look holds in real time, how a part reaches the finish and what that costs, whether the interaction works in the hand, whether a part's page works with and without the scene, whether thirteen tools read as thirteen parts, and what the page weighs.

A sketch of the Rig already exists, and a storyboard made from it was chosen by the operator as the base for the site. Nothing has yet been drawn in real time or operated by a person.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/concepts/the-rig.yml`, then the five other files in `docs/concepts/` | What the Rig is: its levels, parts, wires and views, and every name. |
| `DESIGN.md` | The look: palette, type, how depth is drawn, motion, components, and the finish the Rig is held to. |
| `docs/spikes/rig-in-the-browser.yml` | The questions, and where your findings go. |
| `docs/risks/` | Why each question is asked. |
| `design/rig-storyboard-source/` | The sketch: `rig.js` builds the geometry and the walk, `main.js` holds the render passes and the ink shader, `stage.js` holds the camera for each view, the callout layout and the storyboard's timeline. A starting point you may reuse or replace. |
| `public/storyboards/i/` (not committed; also served by the local development server at `/storyboards/i/`) | The storyboard the operator chose: fifteen stills in `stills/` and `the-rig.mp4`. |
| `public/storyboards/j/` (not committed; also served by the local development server at `/storyboards/j/`) | Signal Moth, another proposal. It is the bar for finish: look at how every surface of its one object is drawn, and how few labels it uses. Take its finish and restraint, not its subject, palette or type. |
| `docs/foundation/` | The stack itself, when a name or a fact needs checking. |

If your harness has the skills `web-craft` and `standards` (its Interface and Marketing UX references), read them before you write code: the proof is held to them.

Two things differ between the storyboard and the design as it now stands, and the design documents win: the mast carries five landings on a spiral ladder where the storyboard shows four flags, and the workbench has five racks and four hoists where the storyboard shows four racks. `design/README.md` lists every difference.

## What is fixed

- **What the Rig is.** Its parts, their names and where they sit come from `docs/concepts/`. Draw nothing the concepts do not name.
- **The look.** `DESIGN.md` is normative. Colours come from its tokens and are not typed as literals outside one generated token file. When you need to change the look to gain frame rate, keep the unchanged version switchable beside it so both can be compared.
- **The stack.** The site is Astro with Tailwind CSS, and interactive parts are client islands. The proof is a page at `src/pages/proof/` with one island and one WebGL context.
- **Words are HTML.** Callouts, plates, panels and navigation are DOM elements over the canvas, selectable and reachable by keyboard. The only text drawn in the scene is lettering painted on the Rig.
- **The browser's own scroll.** The climb reads the native scroll position. Wheel and touch physics are not replaced.
- **A still first.** The page paints a still of the Rig with the title before the scene is ready, and keeps it when the scene cannot run.
- **Reduced motion** follows the last paragraph of `DESIGN.md`, Motion.

## What is yours to decide

Plain three.js or React Three Fiber. How the ink line is drawn. How focus cross-fades. How parts are modelled: in code, as authored glTF, or both. Batching and instancing. How callouts are laid out so they do not collide. The camera path, the bounds of look-round, and how a part is picked. How the still is produced. Say what you chose and why in the findings.

## What to build

Build in this order. Items 1 to 5 are the proof. Items 6 to 8 follow as far as you get, in order; say which you did not reach.

1. **The whole Rig, in real time, in the look.** Every part named in the concepts at sketch quality, on the plain at dusk: three flat tones, the ink line, the one shadow, the haze, the cables and the lights. The arrival: it walks in and plants its feet, with no foot sliding.
2. **The climb.** Scrolling raises the camera from the ground through the four levels. At each level the other three turn to line drawing and the level's callouts appear, seven at most.
3. **Three parts at finish:** Xolotl; leg 02 with its seven pods and its Arcane agent; and the new cabin, which opens in start order. "Finish" is defined in `DESIGN.md`: the Overview's fourth paragraph, Shapes, and the Do's and Don'ts.
4. **One part selected, at its own address.** Selecting Xolotl by pointer, touch or keyboard frames it, turns the rest to line drawing and opens its plate; closing returns to where the visitor was. The page `/proof/parts/xolotl/` carries the plate's words as HTML, opens on the Rig framed on Xolotl when the scene runs, and reads as a plain page with a still when it does not.
5. **One wire traced: events.** The Rig turns to the blueprint, the pulse runs the route in `docs/concepts/wires.yml`, and the route panel's steps are buttons that move the pulse.
6. **One rack at finish:** Plan, build and release, with its thirteen tools from `docs/concepts/workbench.yml`, and the rack view that frames it square-on.
7. **The mast:** the five landings at sketch quality, with the climb continuing round the mast to the masthead.
8. **The manifest:** the four levels pulled apart at sketch quality, with a list that flies to a part.

Use the words in the concepts for callouts and plates. Final copy is being written separately.

## What to measure

You are likely to have no GPU where you work. Measure what you can there and say that it was software rendering. The numbers that matter will be read by the operator on a laptop and a phone, so make that easy:

- **An on-screen meter,** switched on by a visible control and a key: mean and 95th-percentile frame time over the last five seconds, draw calls, triangles, device pixel ratio in use, canvas size, and the GPU renderer string. A control copies the readings as text.
- **A fixed run** at `?bench=1`: a scripted pass of about thirty seconds through the arrival, the climb, the selected part and the traced wire, ending on a screen of results that can be copied.
- **Weight,** from a production build served by `astro preview`: bytes transferred for script, models, fonts and images; time to the still; time to an interactive scene.

Mark every number as measured, with the command or device that produced it, or as judged.

## What to deliver

- **The proof,** as code under `src/` and assets under `public/proof/`, at a URL the operator can open. Say what the URL is. When you cannot serve it where the operator can reach it, give the two commands that build and serve it instead.
- **Findings** in `docs/spikes/rig-in-the-browser.yml`: add `findings` with one entry for each question, keyed `look-in-real-time`, `finish-method`, `interaction`, `part-address`, `tool-rack` and `weight`, each with `notes` and either a `rating` (`GREEN`, `YELLOW` or `RED`) or a `verdict` with `measurements`; then `conclusion` and `next-steps`. Write each finding so it can be understood after the proof's code is gone.
- **Evidence** under `design/proof/`:
  - a still of each view you built, at 1440 by 900 and at 390 by 844;
  - side by side at the same size, your frame and the storyboard's still, for the arrival, the legs, leg 02, the selected part, the open cabin and the events wire;
  - each finished part beside a frame of Signal Moth at the same pixel size;
  - a screen recording of the fixed run.
- **Your reply,** in this shape: the URL; which of items 1 to 8 are built; one line for each finding; what you did not check; and any change you propose to `DESIGN.md` or the concepts, as a proposal.

Write only under `src/`, `public/proof/`, `design/proof/` and `docs/spikes/rig-in-the-browser.yml`, plus the package manifest and lockfile. Leave `docs/concepts/`, `DESIGN.md`, `docs/foundation/`, `design/briefs/` and `public/storyboards/` as they are. Commit only if whoever dispatched you says to.

## What it is checked against

- `DESIGN.md`: its tokens are the only colours and type in use, and the finished parts meet its finish.
- `docs/concepts/`: every name on screen is a part's name, and nothing is drawn that the concepts do not name.
- The side-by-sides: the proof holds the storyboard's look, and the finished parts hold their own beside Signal Moth.
- The Interface and Marketing UX standards: everything works by keyboard with visible focus, the page reads without script, reduced motion has its own path, scroll is native, and motion is interruptible.
- The numbers: each says how it was made.

## When to stop and come back

- The look cannot be drawn steadily without changing what `DESIGN.md` says. Stop at that item and send the options, with frames.
- A concept is silent or contradicts another on something you need to place a part. Ask; do not invent a part or a name.
- Item 3 is taking most of your effort and items 4 and 5 are not started. Stop finishing parts, build 4 and 5 at sketch quality, and report how far finish got.
