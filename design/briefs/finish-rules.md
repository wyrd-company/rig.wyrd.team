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

- A part is **painted** in a view when it is in that view's focus, or when the view has no focus: the ground and the manifest. In every other view it counts as line drawing here, and so does what carries the subject, though that keeps a quarter of its paint.
- The **nearest view** is the one that draws the part largest, whether painted or in line. The **nearest painted view** is the largest of those where it is painted.
- **Curves are checked in every held view the part is seen in**, each against that view's own limit, because a curve that steps in any picture can be seen. The nearest view is not enough: a smaller view that paints the part has the tighter limit. Clean edges are checked in the nearest view, because an outline shows in line drawing too. Bare faces, pieces and lettering are checked in the nearest painted view, because a face with no paint on it cannot be bare. `DESIGN.md` says so too. The nearest painted view can hide a part's largest face, so the finish table takes the painted view in which that face is largest.
- A part with several copies is checked at its largest copy.

## The six checks, made exact

| Check | What passes |
|---|---|
| No facet shows on a curve | The outline of a curve is never further from the true curve than half a pixel where it is painted, and one pixel where it is only a hairline. A full circle of radius `r` pixels then needs `3.2 × √r` sides in paint and `2.25 × √r` in line: at 25 pixels 16 and 12, at 50 23 and 16, at 100 32 and 23, at 200 46 and 32. The larger of the two holds. A radius under 12 pixels is not judged, if it has six sides, and from 12 to 17 pixels ten sides are enough. Normals are smooth round the curve. A shape that is meant to have flats, such as a hex bolt, a lantern or an eight-sided tube, is not a curve |
| No large face is bare | Take a flat face. Take out of it every seam, fixing, vent, letter and mark of wear at least 1.5 pixels thick. The largest connected piece that is left is no more than a tenth of the picture: 230,400 square pixels on the desk, 131,664 on the phone. A row of fixings counts as a cut along its line where the gaps in it are 40 pixels or less, and otherwise takes out only itself |
| Hard edges carry the line | Every hard edge that is at least 12 pixels long in the view has one line, unbroken, and never two. A shorter one gets none, by `DESIGN.md`, and none is asked of it. A square edge has its line without help. See below |
| Its pieces differ by shape | Filled in black at the size of the nearest painted view, no two pieces of a group can be taken for each other, nor can two parts that stand side by side on one carrier |
| Painted lettering is readable or absent | Its capitals are at least 10 pixels tall in some painted view, and it is not cut by an edge or bent over one. Otherwise it is not there. A part's name is the callout's job. The container is the exception, and its own rule stands |
| Edges are clean | No two faces lie within 2 cm of each other unless one is laid on as paint. Nothing modelled is thinner than 1.5 pixels in the nearest painted view. No two parallel lines are nearer than 4 pixels, but for the two outlines of one thin bar or cable, which read as a single line |

**Edges are sharp.** The renderer draws a line along a square edge from every side, whether the edge is inside the shape or on its outline. So a plain box passes, and it is 12 triangles. The container is mostly made of them.

**How deep one thing is let into another decides whether the join has a line.** An edge that is meant to be hidden lies 3 cm or more behind the face that covers it, as in the shared shapes. Nearer than that its line can show through. A join whose line is wanted, such as a floor against a wall, is let in by no more than 2 cm. Deeper than that its line can go from far off.

**No edge is bevelled.** An even bevel turns by 45 degrees twice, and the renderer draws an inside edge only where two faces turn by more than about 46, so it loses its line. An uneven one, cut 10 to 6, keeps its line and was tried in [the pull request for the shared shapes](https://github.com/wyrd-company/rig.wyrd.team/pull/86). On the one part that was to have it, the legs' shin, [the strip is as dark as the face beside it in leg 03's own view](https://assets.wyrd.foo/rig.wyrd.team/pr-86/shin.png), so what it adds is a line in dark paint and not a lit edge. The sharp shin beside it reads better. A part that would look like card gets seams, ribs and fixings.

## A part that is always small

A part is **always small** when it is never painted at 480 pixels on the desk or 363 on the phone, taking the side of a square with the area of the box round it. The check on bare faces can never fail such a part. It is finished when these hold as well as the other five checks. A part that is large only in line, such as the hull, is always small by this rule and is held to it:

1. **Its outline says which it is.** That comes before anything drawn on it.
2. **It has two or three details, and each can be seen.** Each is at least 6 pixels across in the nearest painted view. Fewer than two is a sketch. More than three is clutter.
3. **No face is more than half of what is seen of it without something on it.** This is judged by eye.
4. **It has a top, a bottom and a front.** What it stands on, what covers it and which way it faces can be seen.

Under 65 pixels only the first holds, and the part gets an outline and one paint besides the iron. Spend nothing more on it. There is one exception: a part that is this small in paint but is drawn at 200 pixels or more in line in some view, as a hoist is in front of a rack. It gets two or three details for that view as well, and still one paint besides the iron.

## What a body may not say

- **Nothing on it looks like a connection that does not exist.** A pipe or a cable that leaves one part toward another says that the two are joined, and the scene draws only the connections in the notes. A machine's own hose starts and ends on that machine and is seen to.
- **No real mark without a source, and none invented.** A plain sign, such as a padlock's shackle or a funnel, is not a mark.
- **Nothing alive that is not.** Two round things of one size, side by side on a box, are a pair of eyes. Set them one above the other, or make them different. Lamps and windows stay where they are lit today, because the night is judged with them. A new one needs a reason in the brief.

## What a body keeps

The rest of the Rig is built against the bodies that are there. A finished body keeps, to within a millimetre unless its brief says otherwise:

- its place and turn on its carrier, and the size of the space it fills. A brief gives the exceptions;
- its anchor, its fittings and the names of its joints;
- the surface under the foot of every cable's bracket. The level's brief lists the points. `src/scene/wires/anchors.test.mjs` fails when a bracket is left in the air;
- every declared solid case, with the pieces named as they are. A new piece that comes within 0.3 m of another part gets a case of its own;
- how it moves. What moved with a joint still does.

Two more things to look at, which no test says:

- **The line drawing.** Everything modelled is also drawn in line where the part is out of focus. Look at the largest view in line in which most of the part is seen. If it has filled in to a dark patch, take detail away.
- **The shadow.** A body with more than about 600 triangles gives a simple `shadow()` of its own, with the same outline. **Where a view focuses one piece of a body by itself, that piece of its shadow names the same joint**, in `userData.casts`, so that it casts as strongly as the piece is in focus. The four landmarks on the bench deck do, with `hardware`, and the masthead light, with `light`. Only the piece that is focused by itself names one: the rest casts with the body. A name that the body does not have, or that takes no focus of its own, fails the build. A simple shadow stays fixed to the body's frame, so it does not follow a joint that moves, as `shadow?` in `docs/technical-designs/the-scene.yml` says.

## Shapes more than one level uses

`src/scene/levels/cabins/cast.js` holds the container's castings: `sheet`, `prism`, `rod`, `turned`, `ring`, `disc`, `lead`, `group`, `add` and `flat`. Any level may import them as they are. Nobody edits that file. Its lettering is the container's alone.

These are missing, and more than one level needs them. **They are built first**, in `src/scene/shapes.js`, as piece 03s, the shared shapes, which all five samples wait for:

| Shape | What it is | Triangles |
|---|---|---|
| `bolts(parent, points, size, paint, normal)` | Hex heads at the given points, in one mesh, with no hidden back. Under 8 pixels they are flat hexagons laid on | 16 each, flat 4 |
| `louvre(parent, w, h, count, paint, x, y, z)` | A raised frame, and slats that slope down and out and run into its sides | 24 and 4 a slat |
| `hatch(parent, w, h, paint, x, y, z)` | A door, proud by 5 cm, with two hinges and a latch | 48 |
| `handwheel(parent, r, spokes, paint, x, y, z)` | A round rim of 20 sides, three to five spokes and a hub | About 310 |

Each has a test of its triangle count. A level that needs another shape keeps it in its own folder.

## Triangles

Each level's brief opens with the allowances, as `design/epics/the-parts-finished/epic.md` says under "Triangles and frame time". They are counted, not guessed. Each body was added up from its pieces and a tenth put on top:

| Piece | Triangles |
|---|---|
| A box | 12, or 10 with a hidden underside |
| A turned shape of `n` sides | `2n` for each band of its outline and `n` for each flat end |
| A tube of `n` sides and `m` lengths | `2nm` |
| A bolt | 16, or 4 laid flat |

An allowance is a limit and not a target. A part that passes at half of it is finished at half of it. Where a part needs more, take it from another part of the level and say so in the pull request. The level's share holds. Where a body cannot be built for its allowance, the count is wrong: say which piece, and the design lead mends the brief.

**A picture has a limit too.** A desk picture is 138 kB or less, and step 11 of the container 140, as `budgets` in `docs/technical-designs/the-scene.yml` says. The renderer lowers a heavy picture's quality by itself: a desk picture, an AVIF, from Q55 down to Q50, and a phone picture, a WebP, from Q76 down to Q70. The WebP beside a desk picture is always Q76. A piece says in its pull request how many bytes are left in each desk picture it made heavier and that is over 130 kB. Where a picture does not fit at its floor, or the WebP beside a desk picture is over its limit, the render fails: stop and ask the design lead. Do not take the ink line off a hard edge to make it fit: a rack without its posts and stairs, or a deck without its rail, has lost what was finished.

## How a part is scored

The pull request carries one table with a row for each part and a column for each of the six checks, and the finish table's output beside it. The table gives the measured ones: curves, faces, triangles. The executor marks the others and says for each in a few words what makes it pass. The design lead then scores the same table from the pictures.

The pictures, for each part: its nearest painted view, and **the largest view in line in which most of the part is seen**, before and after, in each set. The largest box is not enough: it can be a part that is nearly all behind another, and such a picture does not show whether its lines are whole. One picture may serve several parts that stand together. Where no view in line shows most of a part, give the one that shows the most, and say so. For a group, one more, filled in black. **And the ground stop and the level's own stop, whole, before and after, in each set.** A part is finished up close and is mostly seen from far off. What was pale there stays pale, what was lit stays lit, and what could be told from its neighbours still can.

A part passes when all six do. A part that cannot pass one says which and why, and goes back to the design lead. It is not passed with a note.

## The accepted bodies are held where they are

The workspace container and Xolotl were accepted before these rules were written. Measured by the letter of them, eleven of the container's parts and Xolotl miss a limit:

| Part | What misses | By |
|---|---|---|
| Connection strip | Its plate runs on round its lettering, the keypad and the sockets, so the face is not cut | 18.1% of the desk's picture and 16.6 of the phone's, where a tenth is allowed |
| Toha template | The same: the board runs on round its words | 10.4% of the desk's |
| Xolotl | The long lines of the muzzle and the brow | 1.96 pixels off where half a pixel is allowed |
| Six parts with small turned or bent pieces | Tank ends, and the bends of leads and roots | 0.52 to 1.26 pixels off |
| The lantern on the Skills unit | Six sides, on purpose | Not a curve by these rules, but its body does not say so to the table |
| Dagu's gear | It is cut from a sheet and shaded flat, with 105 sides to the circle, and its body does not say that flats are meant | 0.01 pixels off |
| The mark on the Claude Code card | One rounded corner, laid on flat | 0.73 pixels off |

The container's own body passes: its curves are within 0.34 pixels, and its largest bare face is 8.1% of the picture. The others were judged by eye and they hold. **The rules are not loosened for them**, since each limit is where a new body would begin to look unfinished. The finish table keeps these twelve on a list, each at its figure today, and fails one only if it gets worse. The last two are ones the table found, and the operator accepted them on 2026-12-24. Nobody adds to that list without the operator's acceptance, and nobody mends these parts to shorten it.

**Lettering cuts a face only where it parts it**, as a seam does. A word in the middle of a plate takes out its own strokes and leaves the plate in one piece.

**A new body says where its flats are meant.** Where a round shape has few sides on purpose, such as a hex bolt, a lantern or square bar, give its mesh `userData.flats = true`, and the finish table does not judge it as a curve. The thirteen lanterns of the rigging and every hex bolt are such shapes.

## What these rules changed in `DESIGN.md`

Two lines of "A part is finished when", both proposed with these rules and both for the operator to see at the first sitting:

- **A part's faces, pieces and lettering are judged where it is painted**, at the nearest view that paints it. The hull and the pipe fill a picture only as line drawing, where a face has no paint to be bare.
- **A hard edge long enough for an ink line has one, and need not be bevelled.** The line used to be asked for by way of a bevel. This renderer gives it to a sharp edge, and an ordinary bevel takes it away.
