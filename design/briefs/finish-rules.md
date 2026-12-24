# The finish rules

These hold for every part that is finished under `design/epics/the-parts-finished/`. `DESIGN.md`, "A part is finished when", gives six checks. This says what each means where it leaves room, what finished means for a part that is always small, and what a finished body may not change. The five level briefs, `design/briefs/finish-*.md`, say what each part becomes.

## The standard

**The workspace container is the standard**, as it stands in the scene. Hold a finished part beside the container at step 11 and ask whether the same hand made both. Four things make it what it is:

- **Detail is shape and flat paint.** A lid is a lid and a seam is a line. Nothing on it is a drawing of detail laid over a plain box.
- **Every unit is told from its neighbour by outline.** The colour only helps.
- **There are few paints on each thing**, two or three and the dark iron, all from `DESIGN.md`.
- **There is quiet between the details.** The roof has seven strokes on it and nothing else.

So the stock drawing of vents, kinks and scratches in `src/proof/engraving.js`, which leg 02 and its pods wear, is not used on a new body, and comes off where a body is replaced. The same drawing on twenty faces reads as noise. Xolotl keeps its own engraving, which was drawn for it and accepted.

## Which picture a check is made in

Sizes are in pixels of the held pictures: 1,920 by 1,200 for the desk and 780 by 1,688 for the phone. A turn by dragging and a flight are not measured.

- A part is **painted** in a view when it is in that view's focus, or when the view has no focus: the ground and the manifest. In every other view it is line drawing.
- The **nearest view** is the one that draws the part largest, whether painted or in line. The **nearest painted view** is the largest of those where it is painted.
- Curves and clean edges are checked in the nearest view, because an outline shows in line drawing too. Bare faces, pieces and lettering are checked in the nearest painted view, because a face with no paint on it cannot be bare.
- A part with several copies is checked at its largest copy.

## The six checks, made exact

| Check | What passes |
|---|---|
| No facet shows on a curve | The outline of a curve is never more than half a pixel from the true curve. A full circle of radius `r` pixels needs at least `3.2 × √r` sides: 16 at 25 pixels, 23 at 50, 32 at 100, 46 at 200, 64 at 400. Normals are smooth round the curve, so the tone steps are smooth as well. A shape that is meant to have flats, such as a hex bolt or an eight-sided tube, is not a curve |
| No large face is bare | No flat face has an unbroken stretch of more than a tenth of the picture: 230,400 square pixels on the desk, 131,664 on the phone. A seam, a row of fixings, a vent, lettering or wear breaks a face where it crosses it or fills part of it. A mark thinner than 1.5 pixels breaks nothing |
| Hard edges carry the line | An edge longer than 40 pixels is bevelled, by the uneven bevel below, at least 2 pixels wide. A shorter edge may be sharp |
| Its pieces differ by shape | Filled in black at the size of the nearest painted view, no two pieces of a group can be taken for each other, nor can two parts that stand side by side on one carrier |
| Painted lettering is readable or absent | Its capitals are at least 10 pixels tall in some painted view, and it is not cut by an edge or bent over one. Otherwise it is not there. A part's name is the callout's job. The container is the exception, and its own rule stands |
| Edges are clean | No two faces lie within 2 cm of each other unless one is laid on as paint. Nothing modelled is thinner than 1.5 pixels in the nearest painted view. No two parallel lines are nearer than 4 pixels |

**The uneven bevel.** The renderer draws an inside edge only where the two faces turn by more than about 46 degrees. An even bevel turns by 45 twice, so it loses its line. Cut the bevel so that it takes more from one face than from the other, in the ratio 10 to 6. One of its two edges then turns by about 60 degrees and carries the line, and the other turns by about 30 and does not. That is one line, unbroken, with a lit strip beside it. The line falls on the edge with the face that gave up less. Where two faces of the same importance meet, give the line to the upper one.

## A part that is always small

A part is **always small** when it is never drawn at 480 pixels on the desk or 363 on the phone, taking the side of a square with the area of the box round it. The check on bare faces can never fail such a part. It is finished when these hold as well as the other five checks:

1. **Its outline says which it is.** That comes before anything drawn on it.
2. **It has two or three details, and each can be seen.** Each is at least 6 pixels across in the nearest painted view. Fewer than two is a sketch. More than three is clutter.
3. **No face is more than half of what is seen of it without something on it.** This is judged by eye.
4. **It has a top, a bottom and a front.** What it stands on, what covers it and which way it faces can be seen.

Under 65 pixels only the first holds, and the part gets an outline and one paint besides the iron. Spend nothing more on it.

## What a body may not say

- **Nothing on it looks like a connection that does not exist.** A pipe or a cable that leaves one part toward another says that the two are joined, and the scene draws only the connections in the notes. A machine's own hose starts and ends on that machine and is seen to.
- **No real mark without a source, and none invented.** A plain sign, such as a padlock's shackle or a funnel, is not a mark.
- **Nothing alive that is not.** Lamps and windows stay where they are lit today, because the night is judged with them. A new one needs a reason in the brief.

## What a body keeps

The rest of the Rig is built against the bodies that are there. A finished body keeps, to within a millimetre unless its brief says otherwise:

- its place and turn on its carrier, and the size of the space it fills. A brief gives the exceptions;
- its anchor, its fittings and the names of its joints;
- the surface under the foot of every cable's bracket. The level's brief lists the points. `src/scene/wires/anchors.test.mjs` fails when a bracket is left in the air;
- every declared solid case, with the pieces named as they are. A new piece that comes within 0.3 m of another part gets a case of its own;
- how it moves. What moved with a joint still does.

Two more things to look at, which no test says:

- **The line drawing.** Everything modelled is also drawn in line where the part is out of focus. Look at the part's largest view in line. If it has filled in to a dark patch, take detail away.
- **The shadow.** A body with more than about 600 triangles gives a simple `shadow()` of its own, with the same outline.

## Shapes more than one level uses

`src/scene/levels/cabins/cast.js` holds the container's castings: `sheet`, `prism`, `rod`, `turned`, `ring`, `disc`, `lead`, `group`, `add` and `flat`. Any level may import them as they are. Nobody edits that file. Its lettering is the container's alone.

These are missing, and more than one level needs them. **Piece 03 builds them first**, in `src/scene/shapes.js`, as a pull request of its own before its bodies, so that the other four samples can start on it:

| Shape | What it is | Triangles |
|---|---|---|
| `block(parent, w, h, d, paint, x, y, z, cut = 0.06)` | A box with the uneven bevel on its twelve edges. The line falls on the top and the front | 44 |
| `bolts(parent, points, size, paint, normal)` | Hex heads at the given points, in one mesh, with no hidden back | 16 each |
| `louvre(parent, w, h, count, paint, x, y, z)` | A frame with slats that slope down and out | 12 and 8 a slat |
| `hatch(parent, w, h, paint, x, y, z)` | A bevelled door, proud by 5 cm, with two hinges and a latch | About 90 |
| `handwheel(parent, r, spokes, paint, x, y, z)` | A round rim, spokes and a hub | About 260 |

Each has a test of its triangle count, and `block` has one that its ink edges are twelve and unbroken. A level that needs another shape keeps it in its own folder.

## Triangles

Each level's brief opens with the allowances, as `design/epics/the-parts-finished/epic.md` says under "Triangles and frame time". An allowance is a limit and not a target. A part that passes at half of it is finished at half of it. Where a part needs more, take it from another part of the level and say so in the pull request. The level's share holds.

## How a part is scored

The pull request carries one table with a row for each part and a column for each of the six checks, and the finish table's output beside it. The table gives the measured ones: curves, faces, triangles. The executor marks the others and says for each in a few words what makes it pass. The design lead then scores the same table from the pictures.

The pictures, for each part: its nearest painted view and its largest view in line, before and after, in each set. For a group, one more, filled in black.

A part passes when all six do. A part that cannot pass one says which and why, and goes back to the design lead. It is not passed with a note.
