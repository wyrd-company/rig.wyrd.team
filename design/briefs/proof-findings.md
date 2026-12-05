# Brief: the proof's open findings

You are closing a list of findings on a working 3D proof of a website's central object, a machine called the Rig. The result comes back to the design lead, who checks each finding closed. Do the work yourself; do not hand parts of it to other agents.

## The goal

Every finding below is closed, with a picture that shows it, and everything the proof already does still works.

The proof has been reviewed three times. Its structure, interaction and weight are accepted. The contour ink line is the Rig's line. The opened cabin has been rebuilt as six machines and meets the finish under that line; it is the standard for the rest. These findings are what stands between the proof and that standard everywhere else, and three small things on the cabin itself.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `DESIGN.md` | The look. Elevation & Depth sets the ink line, including which creases carry it. Shapes sets the six finish checks. Layout sets where callouts and leaders may go and what stands behind a subject. |
| `design/proof/cabin/README.md` and `design/proof/cabin/contour/dpr-2/opened.webp` | The opened cabin: the finish every other developed part is held to, and how it was scored. |
| `docs/concepts/the-rig.yml`, `naming` and `horizon-lights` | How parts are named, and the five horizon lights. |
| `docs/concepts/workbench.yml`, `tool` | A tool's name is also HTML. |
| `design/copy/copy.yml` | The name of every part, under `plates`. |
| `design/proof/round-2/README.md` | The findings as last measured, with the overlaps in pixels. |
| `src/proof/` | The proof. `edges.js` draws the contour line; `cabin.js` builds the cabin. |
| `public/storyboards/i/stills/00-key.png`, `02-legs.png` (not committed) | The storyboard's line and its plain. |

## What is fixed

- **The method, the look and what the Rig is,** as in `DESIGN.md` and `docs/concepts/`.
- **The cabin's machines stand as built.** Findings 12 to 14 change how the cabin is framed and three small things about it. They do not remodel a machine.
- **The proof keeps working,** and `design/proof/interactions.mjs` passes under both ink lines.
- **The local dev server** stays running. Do not restart it.

## The findings

### The line

1. **The contour line draws too many creases.** At the arrival view it outlines every rib, window and letter, so the cabin rack and the keel's lettering clog toward black (compare the two halves of `design/proof/round-2/comparisons/dpr-2/ink-methods.webp`). `DESIGN.md` sets the rule: a silhouette always carries the line; a crease carries it only where it is at least 12 CSS pixels long in the view; lettering, windows and engraving carry no outline of their own. A crease is the whole run of edges along one fold, so a round rim built from many short segments counts by its whole length and keeps its line. `src/proof/edges.js:93` is where a crease is decided today, one segment at a time.
2. **The contour line becomes the default.** `?ink=original` and the meter's selector keep the original line available.
3. **A leader with no coordinates.** Entering the legs view logs an invalid SVG coordinate for a callout's leader. A leader is drawn only when both its ends are known.

### The Rig beyond the cabin

4. **Curves facet.** The OpenBao vault and the drums on the legs show straight chords on their silhouettes. The vault is built from a low-detail icosahedron at `src/proof/rig.js:92`. The cabin's tanks and flywheel show what a curve looks like when it is right.
5. **Xolotl's crown and ears** are a few broad flat faces. Take the head through the six finish checks, to the standard of the cabin's machines.
6. **The plain is bare.** Make the Rig's footprints plain to see trailing behind it, and add the scatter of stones the storyboard has.
7. **The horizon.** There are five lights; the fifth is Cloudflare R2, with its line to `awscli` on the bench. The registry's line ends at the lug on the new cabin's roof, not at the crane.

### The page furniture

8. **Callouts collide with the page furniture.** The leg view's callout column begins 18 px inside the altimeter, and at arrival the altimeter runs 12 px into the caption. `DESIGN.md`, Layout: a callout that would cross the altimeter, the level's names or another callout moves to the other column.
9. **The halo on text over the scene shows as a hard rim.** It is paper, wide and soft, and is not seen as an outline.
10. **A tool's name is only paint.** In the rack view each of the thirteen tools gets an HTML callout, and the manifest lists each tool.
11. **Names.** Every name on screen is the `name` of that part's plate in `design/copy/copy.yml`: OpenBao vault, Caddy gate, Deck pod, Seek pod, Trowel pod, Trowel dish, and the tool racks' names among them.

### The cabin's view

12. **The opened cabin does not stand clear.** In `design/proof/cabin/contour/dpr-2/opened.webp` the Agent sessions leader crosses the cabinet, and a leg of the Rig and its cast shadow lie behind the lower machines and the crates. `DESIGN.md`, Layout: a leader does not cross a part in focus, and the subject of a part's view stands against sky or open ground. Move the camera or the callouts; the machines stay where they are.
13. **Define and Provision look the same.** In `design/proof/cabin/contour/dpr-2/opening.webp` the first two steps of the opening cannot be told apart. At Define the Toha stencil is seen arriving. At Provision the key and the two roots are seen attaching.
14. **The loose end is easy to miss.** The telemetry cable that connects to nothing is a short hook at the cabin's side. It is the site's one drawn gap: let it hang below the Caddy door, long enough to be seen at the opened view, ending in a bare plug.

## What is yours to decide

How each is done, and the order. How a crease's whole length is known to the line. Where the camera stands for the opened cabin.

## What to deliver

- **The proof, updated,** at the same addresses.
- **Findings** in `docs/spikes/rig-in-the-browser.yml`: replace the `ink-at-weight` entry with the contour line's cost before and after finding 1, at the arrival view and at the opened cabin, as lines drawn, draw calls, triangles and frame time, with the renderer named.
- **Evidence** under `design/proof/findings/`: for each finding, one picture at 1440 by 900 that shows it closed, at device pixel ratio 2 where the finding is about the line, a curve or an edge. For finding 1, the arrival view and the opened cabin, each before and after. For finding 8, the callout and altimeter bounds as numbers. For finding 12, the opened cabin beside `public/storyboards/j/workspace.webp` again.
- **Your reply,** in this shape: each finding by number, closed or not, with its picture; the cost of the contour line before and after finding 1; what you did not check.

Write only under `src/proof/`, `public/proof/`, `design/proof/findings/` and `docs/spikes/rig-in-the-browser.yml`. Commit only if whoever dispatched you says to.

## What it is checked against

- Each finding, against its picture and against the running proof.
- The opened cabin still passing the six finish checks after finding 1: its round rims keep their line.
- `DESIGN.md`, Elevation & Depth and Layout.
- The names, against `design/copy/copy.yml`.
- The interaction suite passing under both ink lines.

## When to stop and come back

- Closing a finding would need a change to `DESIGN.md` or a concept. Leave that finding, say what the change is, and go on to the next.

A frame time measured on a software renderer is a number to report. It is never a reason to stop: there is no graphics card where you work, and the readings that decide the frame budget come from the operator's hardware.
