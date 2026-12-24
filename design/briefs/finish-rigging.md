---
level: rigging
allowances:
  mast: 5500
  landing-frame: 2900
  landing-own: 2900
  landing-prove: 2300
  landing-review: 2300
  landing-merge: 2300
  operators-and-agents: 6600
  kaizen-locker: 600
  plumb-line: 600
  skills-repository: 900
  instruction-pennants: 300
  pennant-core: 220
  pennant-harness: 220
  pennant-workspace: 220
  pennant-repository: 220
  lantern-lines: 1800
  workspace-overlay: 2500
  project-overlays: 3800
  lantern-designing: 180
  lantern-task-authoring: 180
  lantern-task-ownership: 180
  lantern-epic-planning: 180
  lantern-epic-orchestration: 180
  lantern-executing: 180
  lantern-boat: 180
  lantern-public-assets: 180
  lantern-reporting: 180
  lantern-review: 180
  lantern-standards: 180
  lantern-upstream: 180
  lantern-contact: 180
---

# Finish brief: the rigging

You are finishing level 04: the mast and its ladder, the five landings, the people on them, the Kaizen locker, the thirteen lanterns and their lines, the overlay rings, the plumb line, the pennants and the masthead light. `design/briefs/finish-rules.md` says what finished means. This says what each part becomes.

Piece 05 builds the landing at Own with its board and its lanterns, and every kind of figure. Piece 11 builds the rest.

One drawing goes with this: [the four kinds of figure, a landing, the board, the chart table, the locker, a lantern, the pennants and the masthead light](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-rigging.png). It fixes the forms, and not the finished detail.

## What the level is for

This is the part of the climb about people and how they work. A visitor who has seen hosts, workspaces and tools comes to a place where someone is standing, with something in front of them. Five places, five moments of one change. At each they should see in a second who is there and what that person is busy with.

So the figures lead, then what they leave behind, then the lanterns. The mast, the ladder and the rails are what a person would need to be up here, and no more.

## Where each part is seen

Measured on the scene at `b23a6c6`. A size is the side of a square with the area of the box round the part, in pixels. A metre at a landing's own stop is 140 to 167 pixels on the desk and 91 to 98 on a phone.

| Part | Nearest painted view, desk | Nearest painted view, phone | Nearest view of any kind, desk |
|---|---|---|---|
| Landings | Each its own stop: Frame 531, Own 433, Prove 403, Review 620, Merge 522 | 316, 279, 263, 362, 336 | Frame, in the Seek light's view, 626 in line. The others the same as in paint |
| Figures | Prove's stop, 183. One stands about 255 pixels tall | Prove's stop, 119 | The same |
| Kaizen locker | Frame's stop, 253 | 127 | The same |
| Plumb line | Review's stop, 298, nearly all of it line | 263 | The same |
| Pennants | Merge's stop, 242 each | 155 | The same |
| Masthead light, `skills-repository` | Merge's stop, 137 | 88 | The same |
| Lanterns | Own's: task ownership 128, task authoring 125, epic orchestration 70, epic planning 59. Designing 107, boat 94, standards 73, review 57, executing 40, reporting 24, public assets 19, contact 18, upstream 16 | At most 100, designing | Epic planning 195, in the Beholder's view |
| Mast | The skills wire 387, the mast stop 334 | 544 | Prove's stop, 1,246, in the paler paint of what carries the landing |
| Overlay rings | The skills wire: project 294, workspace 225, all thirteen together | 354, 278 | 1,304 and 908, in line |
| Lantern lines | The mast stop, 948 | 1,045 | Prove's stop, 1,346, in line |

- **Only the landings are ever large in paint**, and only at their own stops.
- **The mast and the ladder stand behind every landing at a quarter of their paint.** What is modelled on them is seen five times over, close, behind the thing the visitor came for. Keep them plain.

## The figures

**Bare today:** two paints of one peg, with a ball for a head. `docs/features/the-landing-stops.yml` asks that a coat or a visor can be told, and neither is there.

**They are turned pieces, as in a board game, and not people.** The container's approved picture has one on its lowered side: a tapered body, a collar, a ball for a head, no limbs and no face. These are its family. Each kind is told by its outline and by one thing it wears. Nobody has a skin, a sex or an age.

| Kind | Stands at | The body | What tells it |
|---|---|---|---|
| **Operator** | Frame | A long coat in oxide, wider at the hem than any other body, down to the floor. It hangs open at the front over an iron body, with three brass buttons and two pocket flaps. A bone head | **The collar.** It stands up on both sides of the head, to half its height, open at the front |
| **Agent** | Own, Prove, and the balcony of the first cabin | A straight, narrow body in teal, with an iron ring at the shoulders and one at the waist, and a small panel on the chest | **The visor.** An iron head with one lit band round it at eye height, two thirds of the way round, so that it is seen from the side as well |
| **Reviewer** | Review | A body in slate with a bone sheet hung on its front, ruled with three lines. A bone head | **The lens.** A brass ring as wide as the head stands before one eye, on a short stem from the collar |
| **Holder of authority** | Merge | A body in iron with a mustard sash from one shoulder to the hem, and a brass key on it. A bone head | **The cap.** Flat and wide, wider than the head, with a mustard band |

The visor is a new lamp, and the rules ask for a reason: the agents in the container are lit screens, and this is the same thing standing up. It is the one light a figure has.

| Measure | Figure |
|---|---|
| Height | 1.70 m to the top of the head, as now. The cap adds 5 cm |
| Head | 0.225 m in radius, its middle at 1.47 m, 24 sides |
| Hem | Coat 0.40 m in radius, sash 0.36, sheet 0.33, visor 0.30. Bodies turned in 28 sides |
| Foot | An iron disc 5 cm high, as wide as the hem |

Nothing of a figure is outside 0.40 m from its middle, because that is the space the landings keep clear for it.

**How each is turned.** A figure faces what it is busy with, but its mark has to be seen from the stop's camera. In the landing's frame, with 0 degrees straight out from the mast and the angle growing toward `+z`:

| Landing | The camera is at | The figure faces | What it is busy with |
|---|---|---|---|
| Frame | 63 on the desk, 52 on a phone | 110 | The chart table |
| Own | 24 | -50 | The board, over its shoulder |
| Prove | 9 | 35 | The lifeboats, over the rail |
| Review | -68 | -20 | The plumb line at the rail |
| Merge | 146 | 180 | The pennants on the mast |

**One file makes them all:** `src/scene/figures.js`, `figure(parent, kind)`, with its origin at the feet and facing `+x`. Piece 05 writes it and uses it for `operators-and-agents`. Piece 12 uses it for the two on the cabin rack, which are agents. The operator on the container is finished and is not changed, though its paints are not these.

## The landings

**Bare today:** a slab with a sharp rim, a rail made of ten straight bars where a curve should be, square posts, and a bracket that ends in the air wherever the mast is only pale.

The same landing five times, since it is the same kind of place:

| Item | Body | Figures |
|---|---|---|
| Floor and tub | The floor as now, with a rolled rim, and boards drawn on it as flat seams that run out from the mast. Under it a tub in two steps with ten ribs and an iron hoop, like the underside of a crow's nest | Floor 1.75 m in radius, 56 sides, its top at 0. The tub's lower step 1.1 m in radius, down to -0.5 |
| Rail | One round bar that follows the circle, a thin bar at half height, and slim posts with a foot plate and a cap. It opens where it opens now | Bar 0.05 m in radius on a circle of 1.64, 54 sides to the full circle, at 1 m. Posts 0.09 m, at the eleven places they stand now. Foot plates 0.17 m, whole on the floor |
| Bracket | A beam that is deeper at the mast than at the floor, and an iron clamp round the mast with two bolts. The clamp belongs to the landing, so that at the stop the landing is seen to be held by something | Clamp 0.5 m high, 0.08 m thick, round the mast at the bracket's foot |

What differs is what stands on them:

- **Own: the board.** *Bare today:* a block on a post, 0.65 m thick. It becomes a board on two splayed legs: a frame 1.1 by 0.93 m and 6 cm thick, a bone face in three columns, each with a strip across its head, and six cards in four paints, three in the first column, two in the second and one in the third. Each card has two short ruled lines. There is a brass clip on the top edge. **No word and no letter is on it.** Its middle and its turn stay as they are, so it still faces the camera.
- **Frame: the chart table.** *Bare today:* a slab on a post. It becomes a table on two crossed trestles with a top tilted by 8 degrees toward the operator. On it lies one sheet that curls at one end, with the outline of a plan in teal and one point marked in oxide. Two iron weights hold the sheet, and a pair of brass dividers stands on it. It keeps the slab's place, 1.1 by 0.65 m, and is 0.75 m high at its front edge.
- **Prove, Review and Merge** carry nothing. Prove has the lifeboats below it, Review its plumb line, Merge the pennants. Do not furnish them.

## What piece 11 builds

| Part | Bare today | The body it gets |
|---|---|---|
| **Kaizen locker** | A box, 1.2 by 1.7 by 1 m | A cabinet of the same size on an iron plinth, with an iron lid that slopes to the front. Two doors with louvres and a brass knob each. Above them a bone flap with a slot, and a folded note half in it: observations are left here. On one side hang the lamp trimmer's shears, in brass: it trims the lanterns. The doors are on the side the Frame stop sees |
| **Lanterns**, all thirteen | A lit cup | The lantern on the container's Skills unit: six lit panes between iron ribs, wider at the bottom, an iron base, a sloped cap and a ring. It hangs from its line by the ring. All alike: they are one kind of thing, and their places tell them apart |
| **Lantern lines** | Square ropes, brass cubes | The ropes stay as they are. The thirteen brass blocks at the turn become pulley blocks: two cheeks and a wheel. A small iron saddle where each rope crosses the long yard |
| **Workspace overlay** | Thirteen rings of twelve sides | The same rings in brass, 18 sides round and 6 across, on the same places |
| **Project overlays** | The same rings, lower down | Told from the others by shape: each is a pair of thinner rings, 8 cm apart, joined by three pins |
| **Plumb line** | A square bar and a cone of 12 sides | A brass bob turned in 28 sides: a cap, a waist, a long point with an iron tip. A thin line, 4 cm. At the rail, a clamp with a small reel |
| **Pennants** | Four flat shapes that lie into each other, so that each shows through the next | Four of cloth, each 0.8 m deep where it is widest so that **none touches the next**. A gentle wave along the length, a stitched hem, two rings on the pole. On core one bar, on harness two, on workspace three, on repository four: the order in which an agent reads them. The bars are iron on bone and mustard, bone on oxide and teal |
| **Their pole**, `instruction-pennants` | A bar and two arms | The same, round, with a cap, a pulley at the top and a cleat at the foot, and the cord between them |
| **Masthead light** | A cup of ten sides | A small light house: an iron foot, a gallery with a rail, a lit drum of 28 sides behind five iron ribs, and a brass dome with a ball on it. No taller than 1.6 m from the foot's underside |
| **Mast** | Six sides from foot to top, square yards, a block for a foot | A round mast, 32 sides, tapered as now, with an iron band every 4 m. Yards that are round and thinner toward their ends, each held by a cross clamp. A foot in two steps with eight bolts. **The ladder stays as it is.** Only its two side pieces are joined where they now show a step at each tread |

The masthead light's panes are the skills repository, which every lantern's line starts from. It should look like the largest of the lanterns' family and not like a cup on a pole.

## What must not move

Besides what `finish-rules.md` keeps for every part. Points are in the part's own frame.

| Part | Point | What is there |
|---|---|---|
| Landing at Merge | (1.24, 0, -1.24) | A bracket of the skills wire on the edge of the floor's top. The rolled rim is flat there |
| Masthead light | (0.25, 0.25, -0.12) and (0.229, -0.36, -0.316) | The skills wire leaves the light, and its first bracket is on the foot's lower edge |
| Masthead light | (0, 0.3, 0) | All thirteen lantern lines start here |
| Mast | (0, 20.7, 5) | The middle of the long yard. The lantern lines cross that yard at their own places along it |
| Workspace and project rings | Their middles, and (0.3, 0, 0) on the ring that is called out | The skills wire goes through them |
| Lanterns | The top of the ring | Each hangs from its line there, so the lantern moves down by the height of its cap and ring and its light with it |
| Plumb line | Its hook on the rail | At the seventh of the eleven posts, counted as `rim` counts them |

**Names the checks use.** Landings: `floor`, `bracket`, `post-1` to `post-11`, `board`, `table`. Mast: `long-yard`, `upper-yard`, `ladder`, `treads`. Figures: `feet`, `coat`. The lines: each roof's name with `-arrive`, `-depart` and `-drop`.

**What stays clear.** `src/scene/levels/rigging/landing.solids.js` holds the space for a person to stand in, 0.8 m across and 2 m high, and the two ways between the ladder and that space. The board and the table do not come nearer to them than they are. The deeper tub is over the heads of people on the ladder below, so run that check after the first landing and before the second.

**New cases to declare:** the clamp meets the mast; the board and the table bear on the floor.

## What piece 05 builds, in order

1. The agent and the operator, side by side, at the size of Own's stop. The coat and the visor have to be told from each other in black at 119 pixels, which is the largest a phone shows a figure. Do not go on until they are.
2. The reviewer and the holder of authority.
3. All of them on their landings, turned as above. Look at all five stops, desk and phone.
4. The landing at Own: rail, tub, bracket.
5. The board.
6. The lantern, for the four behind Own. It is one body, so all thirteen change.

**Then ask someone who has not read this** which figure is the operator, which the agent and which the reviewer. If they cannot say, the figure is wrong and not the person.

## What would make this wrong

- A figure with arms, a face or feet.
- Any word on the board, the sheet or the pennants.
- A landing that has more on it than its person needs.
- A mast that is more interesting than what stands on it.
