---
level: rigging
allowances:
  mast: 4400
  landing-frame: 3050
  landing-own: 2900
  landing-prove: 2800
  landing-review: 2800
  landing-merge: 2800
  operators-and-agents: 7800
  kaizen-locker: 400
  plumb-line: 400
  skills-repository: 1350
  instruction-pennants: 350
  pennant-core: 350
  pennant-harness: 350
  pennant-workspace: 350
  pennant-repository: 350
  lantern-lines: 1750
  workspace-overlay: 3000
  project-overlays: 3000
  lantern-designing: 280
  lantern-task-authoring: 280
  lantern-task-ownership: 280
  lantern-epic-planning: 280
  lantern-epic-orchestration: 280
  lantern-executing: 280
  lantern-boat: 280
  lantern-public-assets: 280
  lantern-reporting: 280
  lantern-review: 280
  lantern-standards: 280
  lantern-upstream: 280
  lantern-contact: 280
---

# Finish brief: the rigging

You are finishing level 04: the mast and its ladder, the five landings, the people on them, the Kaizen locker, the thirteen lanterns and their lines, the overlay rings, the plumb line, the pennants and the masthead light. `design/briefs/finish-rules.md` says what finished means. This says what each part becomes.

Piece 05 builds the landing at Own with its board and its lanterns, and every kind of figure. Piece 11 builds the rest.

One drawing goes with this: [the four kinds of figure, a landing, the board, the chart table, the locker, a lantern, the pennants and the masthead light](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-rigging-r4.png). It fixes the forms, and not the finished detail.

## What the level is for

This is the part of the climb about people and how they work. A visitor who has seen hosts, workspaces and tools comes to a place where someone is standing, with something in front of them. Five places, five moments of one change. At each they should see in a second who is there and what that person is busy with.

So the figures lead, then what they leave behind, then the lanterns. The mast, the ladder and the rails are what a person would need to be up here, and no more.

## Where each part is seen

Measured on the scene at `b23a6c6`. Each cell names the view, by the scene's own name for it, and the part's size there: the side of a square with the area of the box round the part, in pixels. The overlay rings and the lines are each all thirteen together. A metre at a landing's own stop is 140 to 167 pixels on the desk and 91 to 98 on a phone, so a figure stands about 255 pixels tall.

| Part | Desk, in paint | Desk, any | Phone, in paint | Phone, any |
|---|---|---|---|---|
| `landing-frame` | `Frame` 531 | `part-seek` 626 | `Frame` 316 | `part-beholder` 470 |
| `landing-own` | `Own` 433 | the same | `Own` 279 | the same |
| `landing-prove` | `Prove` 403 | the same | `Prove` 263 | the same |
| `landing-review` | `Review` 620 | the same | `Review` 362 | the same |
| `landing-merge` | `Merge` 522 | the same | `Merge` 336 | the same |
| `operators-and-agents` | `Prove` 183 | `part-seek` 293 | `Prove` 119 | `part-beholder` 164 |
| `kaizen-locker` | `Frame` 253 | the same | `Frame` 127 | `Own` 148 |
| `plumb-line` | `Review` 298 | `Own` 367 | `Review` 263 | `Own` 338 |
| `instruction-pennants` | `Merge` 233 | the same | `Merge` 149 | the same |
| `pennant-core` | `Merge` 242 | the same | `Merge` 155 | the same |
| `pennant-harness` | `Merge` 241 | the same | `Merge` 155 | the same |
| `pennant-workspace` | `Merge` 241 | the same | `Merge` 155 | the same |
| `pennant-repository` | `Merge` 242 | the same | `Merge` 155 | `Review` 188 |
| `skills-repository` | `Merge` 137 | the same | `Merge` 88 | the same |
| `lantern-designing` | `Frame` 107 | the same | `Frame` 100 | `part-beholder` 109 |
| `lantern-task-authoring` | `Own` 125 | the same | `Own` 81 | the same |
| `lantern-task-ownership` | `Own` 128 | the same | `mast` 22 | `part-seek` 39 |
| `lantern-epic-planning` | `Own` 59 | `part-beholder` 195 | `Own` 38 | `part-beholder` 172 |
| `lantern-epic-orchestration` | `Own` 70 | the same | `mast` 21 | `part-beholder` 61 |
| `lantern-executing` | `Prove` 40 | the same | `Prove` 26 | `Own` 43 |
| `lantern-boat` | `Prove` 94 | the same | `Prove` 61 | the same |
| `lantern-public-assets` | `Prove` 19 | `Own` 103 | `mast` 20 | `Own` 67 |
| `lantern-reporting` | `Prove` 24 | `bench` 27 | `mast` 21 | `Own` 69 |
| `lantern-review` | `Review` 57 | the same | `Review` 33 | the same |
| `lantern-standards` | `Review` 73 | the same | `Review` 42 | the same |
| `lantern-upstream` | `mast` 16 | `part-beholder` 119 | `mast` 19 | `part-beholder` 105 |
| `lantern-contact` | `mast` 18 | `Prove` 144 | `mast` 22 | `part-xolotl` 25 |
| `mast` | `wire-skills` 387 | `Own` 1,474 | `wire-skills` 544 | `Own` 1,070 |
| `workspace-overlay` | `wire-skills` 225 | `Own` 908 | `wire-skills` 278 | `Prove` 779 |
| `project-overlays` | `wire-skills` 294 | `rack-workspace-commands` 1,355 | `wire-skills` 354 | `part-seek` 951 |
| `lantern-lines` | `mast` 948 | `Own` 1,518 | `mast` 1,045 | `Own` 1,147 |

- **Only the landings are ever large in paint**, and only at their own stops.
- **The mast and the ladder stand behind every landing at a quarter of their paint.** What is modelled on them is seen five times over, close, behind the thing the visitor came for. Keep them plain.

## The figures

**Bare today:** two paints of one peg, with a ball for a head. `docs/features/the-landing-stops.yml` asks that a coat or a visor can be told, and neither is there.

**They are turned pieces, as in a board game, and not people.** The container's approved picture has one on its lowered side: a tapered body, a collar, a ball for a head, no limbs and no face. These are its family. Each kind is told by its outline and by one thing it wears. Nobody has a skin, a sex or an age.

| Kind | Stands at | The body | What tells it |
|---|---|---|---|
| **Operator** | Frame | A long coat in oxide, wider at the hem than any other body, down to the floor. It hangs open at the front over an iron body, with three brass buttons and two pocket flaps. A bone head | **The collar.** It stands up on both sides of the head, to a little above its middle, open at the front |
| **Agent** | Own, Prove, and the balcony of the first cabin | A straight, narrow body in teal, with an iron ring at the shoulders and one at the waist, and a small panel on the chest | **The visor.** An iron head with one lit band round it at eye height, two thirds of the way round, so that it is seen from the side as well |
| **Reviewer** | Review | A body in slate with a bone sheet hung on its front, ruled with three lines. A bone head | **The lens.** A brass ring nearly as wide as the head stands out in front, before its right eye, on a short stem from the collar. That is the eye further from the camera, so the ring is seen clear of the head |
| **Holder of authority** | Merge | A body in iron with a mustard sash from one shoulder to the hem, and a bone key on it, since brass is lost on mustard. A bone head | **The cap.** Flat and wide, wider than the head, with a mustard band |

The visor is a new lamp, and the rules ask for a reason: the agents in the container are lit screens, and this is the same thing standing up. It is the one light a figure has.

Metres, with heights above the feet:

| | Operator | Agent | Reviewer | Holder |
|---|---|---|---|---|
| Hem, radius at 0.05 | 0.40 | 0.30 | 0.33 | 0.36 |
| Body, radius at 0.6 | 0.31 | 0.28 | 0.28 | 0.30 |
| Shoulders, radius at 1.17 | 0.20 | 0.23 | 0.20 | 0.22 |
| Ring or collar | Two leaves from 1.08 to 1.50, 0.20 from the middle at the foot and 0.31 at the tips, round each side and the back and open 100 degrees at the front | Two rings, each 0.30 in radius: 0.10 high at 1.12, and 0.09 high at 0.62, where it stands 2 cm out of the body | A ring 0.24 in radius and 0.09 high at 1.12 | A ring 0.26 in radius and 0.09 high at 1.12 |
| Its mark | | Band from 1.39 to 1.53, 2 cm proud of the head | Ring 0.20 in radius, bar 0.025, its middle at 1.50, 0.25 ahead of the head's middle and 0.08 to its right | Brim 0.36 in radius, from 1.56 to 1.63. Crown 0.22, to 1.75, with a band 0.04 high |
| Front pieces | Opening 0.13 wide at the top and 0.30 at the hem | Panel 0.20 by 0.22 at 0.86 | Sheet 0.36 by 0.75, its foot at 0.35 | Sash 0.12 wide. Key 0.30 long at 0.55 |

Rings and bands are given by their middles. All have a head of 0.225 m in radius with its middle at 1.47, in 24 sides, and **a neck** in the head's own paint, 0.12 m in radius from 1.15 to 1.30, in 16 sides: without it a head hangs clear of its body. All stand on an iron disc 5 cm high and as wide as the hem. Bodies are turned in 28 sides. The lens's ring has 28 sides and 8 across, and its bar is 0.025 m thick, so that it ends 0.39 m from the middle. Its stem is 0.03 m thick, from the collar's ring to the foot of the lens. The operator's buttons are 0.03 m in radius, one above another at 0.65, 0.82 and 0.99, and the pocket flaps 0.14 by 0.05 m at 0.62. All of these stand 1.5 cm out. They stand 1.70 m to the top of the head, as now, and the cap adds 5 cm.

Nothing of a figure is outside 0.40 m from its middle, because that is the space the landings keep clear for it.

**How each is turned.** A figure faces what it is busy with, but its mark has to be seen from the stop's camera. In the landing's frame, with 0 degrees straight out from the mast and the angle growing toward `+z`:

| Landing | The camera is at | The figure faces | What it is busy with |
|---|---|---|---|
| Frame | 63 on the desk, 52 on a phone | 110 | The chart table |
| Own | 24 | -50 | The board, over its shoulder |
| Prove | 9 | 110 | The lifeboats, below and behind the camera's view of the rail. The visor goes far enough round to be seen from there |
| Review | -68 | -20 | The change it has in hand. It stands at the rail with the plumb line at its side and looks out through the lens |
| Merge | 146 | 180 | The pennants on the mast |

**One file makes them all:** `src/scene/figures.js`, `figure(parent, kind)`, with its origin at the feet and facing `+x`. Piece 05 writes it and uses it for `operators-and-agents`. Piece 12 uses it for the two on the cabin rack, which are agents. The operator on the container is finished and is not changed, though its paints are not these.

## The landings

**Bare today:** a slab with a sharp rim, a rail made of ten straight bars where a curve should be, square posts, and a bracket that ends in the air wherever the mast is only pale.

The same landing five times, since it is the same kind of place:

| Item | Body | Figures |
|---|---|---|
| Floor and rim | The floor as now with a rolled rim, and boards drawn on it as eight flat seams that run out from the mast | 1.75 m in radius, 64 sides, its top at 0. A bracket of the skills wire stands at one of its corners. The rim is two bands: straight down 0.10 m, then in to 1.69 at -0.14 |
| Tub | Under the floor, in two steps, with ten ribs and an iron hoop, like the underside of a crow's nest | 52 sides. The upper step from 1.69 m in radius at -0.14 to 1.40 at -0.32. The lower from 1.40 at -0.32 to 1.10 at -0.50, and its foot, in the same bone: from the ground a visitor looks up at them, and in iron the five landings are dark lumps. Ribs 0.06 m wide and 0.04 proud, on the upper step, in iron like the hoop. The hoop is one flat band 0.06 m high where the steps meet, 0.03 m proud. The ribs and the hoop have no ink of their own: from the ground it covers the pale step between them |
| Rail | One round bar that follows the circle, a thinner bar at half height, and slim posts with a foot plate and a cap. It opens where it opens now | The bar 0.05 m in radius on a circle of 1.64, at 1 m, nine sides and 50 lengths. The bar at half height is square on purpose, 0.03 m, in 50 lengths. Posts 0.09 m square, at the eleven places they stand now. Foot plates 0.14 m square and 0.03 high, whole on the floor. At 0.17 the last post's plate reaches into the way off the landing at Own and at Prove. Caps 0.12 m square |
| Bracket | A beam that is deeper at the mast than at the floor, and an iron clamp round the mast with two bolts. The clamp belongs to the landing, so that at the stop the landing is seen to be held by something | The beam 0.2 m wide, 0.42 deep at the mast and 0.20 at the floor. Clamp 0.5 m high, 0.08 thick and 40 sides, round the mast at the bracket's foot |

What differs is what stands on them:

- **Own: the board.** *Bare today:* a block on a post, 0.65 m thick. It becomes a board on two legs, each 0.07 m square and splayed back 0.2 m at the foot, 0.84 m apart: a frame 1.1 by 0.93 m and 6 cm thick with its lower edge at 0.38 m, a bone face in three columns, each with a strip across its head, and six cards in four paints, three in the first column, two in the second and one in the third. Each card is 0.24 by 0.16 m, laid on flat, with two short ruled lines. There is a brass clip, 0.42 by 0.13 m, on the top edge. **No word and no letter is on it.** Its place on the floor and its turn stay as they are, so it still faces the camera. Its middle rises by 17.5 cm, to 0.845 m.
- **Frame: the chart table.** *Bare today:* a slab on a post. It becomes a table on two crossed trestles with a top tilted by 8 degrees toward the operator, who stands off its end. So it is tilted to its end and not to a long side: tilted to a long side, the sheet is edge-on from Frame's stop on a desk. The landing's rail still crosses it there, so on a desk the dividers, the curled sheet and the trestles say what it is, and the plan is read on a phone. On it lies one sheet that curls at one end, with the outline of a plan in teal and one point marked in oxide. Two iron weights hold the sheet, and a pair of brass dividers stands on it. It keeps the slab's place, 1.1 by 0.65 m, and is 0.75 m high at its front edge.
- **Prove, Review and Merge** carry nothing. Prove has the lifeboats below it, Review its plumb line, Merge the pennants. Do not furnish them.

## What piece 11 builds

| Part | Bare today | The body it gets |
|---|---|---|
| **Kaizen locker** | A box, 1.2 by 1.7 by 1 m | A cabinet of the same size on an iron plinth, with an iron lid that slopes to the front. Two doors with louvres and a brass knob each. Above them a bone flap with a slot, and a folded note half in it: observations are left here. On one side hang the lamp trimmer's shears, in brass: it trims the lanterns. The doors are on the side the Frame stop sees |
| **Lanterns**, all thirteen | A lit cup | The shape of the lantern on the container's Skills unit: six lit panes between iron ribs, wider at the bottom, an iron base, a sloped cap and a ring. It hangs from its line by the ring. All alike: they are one kind of thing, and their places tell them apart. 0.62 m from the ring's top to the base's foot. Ring 0.06 m in radius, bar 0.015 thick, 12 sides and 5 across, its lower 5.5 cm let into the cap. Cap six-sided, 0.07 m in radius at the top and 0.23 at the foot, 0.13 high. Glass 0.19 m at the top, 0.25 at the foot and 0.36 high. Base 0.28 m in radius and 0.05 high. Ribs 0.015 m. The ribs, the cap and the base are laid on as paint with no ink of their own: from the ground and the mast stop their ink would be wider than the panes and put the light out. No glass shows inside a rib. At the ground stop on a desk each lantern keeps at least a sixth of the lit pixels of the cup it replaces, and reads as a light. They are counted in the held frames, old and new, and a pixel is lit when it is within 40 of the lamp's yellow |
| **Lantern lines** | Square ropes, brass cubes | Square ropes of 0.085 m, as before, on a new way down. **No two touch, from the light to their hems.** They used to run inside the mast, through the ladder and out through the clamp at Merge. Now they come out all round the light, from under its gallery, each cut level inside it. An iron saddle holds each beside the long yard, 0.22 to 0.42 m off its middle. The six on the crane's side go over the upper yard first, on saddles there, in the order they pass the long one, so that none crosses another and none meets the ladder. The lines to roofs 1 and 6 pass the mast on the pennants' side. Three, to roofs 8, 10 and 13, lean about 5 cm off the middle of their rings, to clear a neighbour's ring or the Deck horn's lip. The thirteen brass blocks at the turn become pulley blocks: two cheeks and a wheel, with no ink |
| **Workspace overlay** | Thirteen rings of twelve sides | The same rings in brass on the same places, 22 sides round, and 30 on the four that Frame's stop is close to. They are made of square bar on purpose, 0.10 m, with a flat side up. They have no ink: from the ground and the mast stop it covers the brass |
| **Project overlays** | The same rings, lower down | Told from the others by shape: each is of thinner square bar, 0.06 m, 24 sides round and 0.324 m in radius at the middle of its bar, and a small square tag 0.18 m wide hangs from it on a short bar. They have no ink either. A project has a name, and the shared ones above do not |
| **Plumb line** | A square bar and a cone of 12 sides | A brass bob turned in 14 sides: a cap, a waist, a long point with an iron tip. A thin line, 4 cm. At the rail, a clamp with a small reel |
| **Pennants** | Four flat shapes that lie into each other, so that each shows through the next | Four of cloth, each 0.8 m deep where it is widest so that **none touches the next**. A gentle wave along the length, a stitched hem, two rings on the pole. On core one bar, on harness two, on workspace three, on repository four: the order in which an agent reads them. The bars are iron on bone and mustard, bone on oxide and teal |
| **Their pole**, `instruction-pennants` | A bar and two arms | The same, round, 0.1 m thick, with a cap no wider than 0.14, a pulley at the top on the side away from the light and a cleat at the foot, and the cord between them. **Its upper arm comes down 0.2 m**, so that it meets the masthead light's iron foot: where it is now it would go through the new gallery's rail and into the lit drum |
| **Masthead light** | A cup of ten sides | A small light house: an iron foot, a gallery with a rail, a lit drum of 28 sides behind five iron ribs, and a brass dome with a ball on it. It is 1.10 m tall from the foot's underside and no more, because at 1.26 it touches the top of Merge's picture on the desk and nothing may be above it but sky: foot 0.39 m in radius and 0.12 high, gallery 0.44 and 0.05, no wider because the pennants' pole is beside it: the pole's middle is 0.55 m from the light's middle, and its near face 0.50. The gallery's rail is 0.16 high and stands at its edge, no further out, drum 0.36 and 0.48, a sloped ring 0.46 and 0.08, dome 0.36 and 0.27, ball 0.05 in radius. **All of it is laid on as paint, with no ink**, as the lanterns' iron is: with ink it was a dark lump from the ground |
| **Mast** | Six sides from foot to top, square yards, a block for a foot | A round mast, 26 sides, tapered as now, with an iron band every 4 m. Yards that are round, 16 sides, and thinner toward their ends, each held by a cross clamp. A foot in two steps with eight bolts, the lower 2.12 m wide, which leaves 6 cm to the locker. **The ladder keeps its line and its treads.** Each of its two side pieces becomes one strip from foot to top, where today it is a hundred short bars that show a step at each tread |

The masthead light's panes are the skills repository, which every lantern's line starts from. It should look like the largest of the lanterns' family and not like a cup on a pole.

**At Merge the light is in focus and the lines that hang from it are not.** They come down in front of the mast, and in paint they are the heaviest thing in the picture, where that stop is about the figure, the pennants and the light. So its focus names the light by its joint, `light`. Two pale stripes are left, one at each side of the mast, and they make it look narrower than it is. That is accepted: the mast carries the subject and is not the subject, and the landing's clamp shows how thick it is.

## What must not move

Besides what `finish-rules.md` keeps for every part. Points are in the part's own frame.

| Part | Point | What is there |
|---|---|---|
| Landing at Merge | (1.24, 0, -1.24) | A bracket of the skills wire on the edge of the floor's top. The rolled rim is flat there |
| Masthead light | (0.25, 0.25, -0.12) and (0.229, -0.36, -0.316) | The skills wire leaves the light, and its first bracket is on the foot's lower edge |
| Masthead light | (0, 0.3, 0) | The seat of all thirteen lantern lines. They come out lower, from under the gallery, 0.395 m from the light's middle |
| Mast | (0, 20.7, 5) | The middle of the long yard. The lantern lines cross that yard at their own places along it |
| Workspace and project rings | Their middles, and (0.3, 0, 0) on the ring that is called out | The skills wire goes through them |
| Project rings | 0.353 m from the ring's middle, on its outer side, on one of them | A bracket of the skills wire. It stands on the bar, so the middle of the bar stays 0.324 m out |
| Lanterns | The top of the ring | Each hangs from its line there, so the lantern moves down by the height of its cap and ring and its light with it |
| Plumb line | Its hook on the rail | At the seventh of the eleven posts, counted as `rim` counts them |

**Names the checks use.** Landings: `floor`, `bracket`, `post-1` to `post-11`, `board`, `table`. Mast: `long-yard`, `upper-yard`, `ladder`, `treads`. Masthead light: `light`, `foot`, `gallery`. Figures: `feet`, `coat`. The lines: each roof's name with `-arrive`, `-depart` and `-drop`.

**What stays clear.** `src/scene/levels/rigging/landing.solids.js` holds the space for a person to stand in, 0.8 m across and 2 m high, and the two ways between the ladder and that space. The board and the table do not come nearer to them than they are. The deeper tub is clear of the ladder, since no tread passes under a landing, but it comes within 0.3 m of three things, and each is a case to declare: a project ring at Frame, 0.27 m, a lantern line at Prove, 0.25, and the plumb line at Review, 0.09.

**New cases to declare:** the clamp meets the mast; the board and the table bear on the floor; `lantern-designing`, which is longer now, comes within 0.19 m of a project ring and 0.29 of the landing at Frame; the pole's upper arm meets the masthead light's foot, and the gallery and its rail are 6 cm from the pole's near face and 4 cm from its cap, so that case asks 0.03 m.

## What piece 05 builds, in order

1. The agent and the operator, side by side, at the size of Own's stop. The coat and the visor have to be told from each other in black at the size a phone shows a figure at Own, about 165 pixels tall. Do not go on until they are.
2. The reviewer and the holder of authority.
3. All of them on their landings, turned as above. Look at all five stops, desk and phone.
4. The landing at Own: rail, tub, bracket.
5. The board.
6. The lantern, for the four behind Own. It is one body, so all thirteen change.

**Then ask someone who has not read this** which figure is the operator, which the agent and which the reviewer. If they cannot say, the figure is wrong and not the person.

## Triangles taken from the workbench

The five landings did not fit when they were counted piece by piece. **2,000 triangles move here from the workbench**, so this level's share is 42,000 and the workbench's 78,000. The total does not change. `design/briefs/finish-workbench.md` records the same.

## What would make this wrong

- A figure with arms, a face or feet.
- Any word on the board, the sheet or the pennants.
- A landing that has more on it than its person needs.
- A mast that is more interesting than what stands on it.
