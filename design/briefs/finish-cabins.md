---
level: cabins
allowances:
  wyrwood: 23500
  menagerie-crane: 5600
  cabin: 9900
  cabin-rack: 2200
  overlay-deck: 2850
  # Finished. Each stands at what it is, and is not touched.
  ansible-feature: 757
  antigravity-cli: 450
  backup: 1746
  caddy-header-auth: 188
  caddy-socket: 813
  chezmoi: 424
  claude-code-cli: 534
  clones: 1362
  codex-cli: 486
  dagu: 3081
  devcontainer-frame: 1182
  docker-in-docker: 86
  docker-outside-of-docker: 86
  docker: 420
  features: 1750
  group-automation: 3048
  group-connection-strip: 5581
  group-projects: 1850
  group-repos: 1816
  group-setup: 1660
  group-toolchain: 1780
  homebrew-feature: 2281
  identity-keys: 492
  key-automation-app: 56
  key-harness-app: 72
  key-operator: 92
  kiroshi: 482
  local-build-feature: 188
  memory: 987
  nats-unit: 3108
  new-cabin: 4594
  node-feature: 2144
  optional-toolchains: 4965
  otel-collector: 720
  pi: 102
  references: 1089
  registry-line: 696
  skills-unit: 787
  sshd: 710
  state: 1050
  t3-code: 4030
  tasks: 430
  telemetry-loose-end: 832
  toha-template: 1611
  trowel-unit: 2589
  vector: 2567
  worktrees: 2091
  wyrwood-roots: 7744
---

# Finish brief: the cabins

You are finishing what stands round the workspace container on level 02: Wyrwood, the Menagerie crane, the cabins on the rack, the rack and the overlay deck. `design/briefs/finish-rules.md` says what finished means. This says what each becomes.

**The container and everything in it is finished.** So are its six racks, its units, its connection strip, its roots, its telemetry lead, the lifting bar with its slings, the Toha words and the registry line. Their figures above are what they are today. No piece here writes them or the files that only they use: `container.scene.js`, `container.js`, `cast.js`, `racks.js`, `units.js`, `strip.js`, `roots.js`, `sequence.js` and `player.js`.

Piece 06 builds Wyrwood and one cabin. Piece 12 builds the crane, then the rack and the deck, then the other cabins.

One drawing goes with this: [Wyrwood from its roots to its crown, the crane, and a cabin](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-cabins-r4.png). It fixes the forms and what stands where, and not the finished detail.

## What the level is for

The container leads. It is what a visitor comes to this level for, and it is the most worked thing on the Rig. What stands round it has two jobs: to look as if the same people built it, and to stay behind it. The crane should make you believe it could lift the container. The tree should be the one thing on the Rig that was not built.

## Where each part is seen

Measured on the scene at `b23a6c6`. Each cell names the view, by the scene's own name for it, and the part's size there: the side of a square with the area of the box round the part, in pixels. `cabin` is all thirteen together.

| Part | Desk, in paint | Desk, any | Phone, in paint | Phone, any |
|---|---|---|---|---|
| `wyrwood` | `cabins` 753 | `rack` 1,518 | `part-treeTop` 951 | `part-deckHorn` 1,147 |
| `menagerie-crane` | `cabins` 789 | `Own` 1,518 | `cabins` 648 | `Own` 1,147 |
| `cabin` | `cabins` 561 | `container-step-10` 1,518 | `cabins` 411 | `container-step-10` 1,142 |
| `cabin-rack` | `cabins` 555 | `container-step-10` 1,518 | `cabins` 406 | `container-step-10` 1,147 |
| `overlay-deck` | `wire-ingress` 486 | `rack-agents-search-comms` 869 | `cabins` 274 | `Frame` 760 |

**One cabin**, the largest copy, is 225 pixels in paint on the desk and 164 on the phone, both at the cabins stop. So a cabin is a part that is always small. 1,518 on the desk and 1,147 on the phone mean that a part's box fills the picture.

The finished parts keep the views they were accepted in.

Two things follow:

- **Wyrwood's own view on a phone is the largest look anyone gets at a painted part here.** Its biggest leaf mass is 400 pixels across there. That view sets the sides of its curves.
- **All five are seen larger in line than in paint**, and closest in the pictures the container was accepted in. The cabins and the rack fill the desk's step 10 behind it, and the crane and the tree stand behind the whole bench. Whatever is modelled on them is drawn there as lines. Look at `container-step-10` and `container-step-11` in both sets, and at `rack` and `Own`, before calling any of them done.

## Wyrwood

**Bare today:** seven-sided pipe for a trunk, cut off flat at the bottom and bent once at the deck. Six straight sticks for limbs. Eight faceted balls for a crown, with lamps in the air beside them that nothing holds.

**It is a tree, and it is alive.** Bark, not plumbing. The only fittings on it are where it goes through something. It keeps its line from the vault to the crown, its limbs' ends and its leaf masses' places, because the lantern lines, the credentials wire and the rack were laid out round them.

| Item | Body | Figures |
|---|---|---|
| Roots | Four roots spread from the trunk's foot over the vault's crown and grip it. They lie on the ball, taper, and end blunt and round. They pass between the vault's four supports and stop above its ring. The front one stops higher, clear of the vault's door | 0.42 m in radius at the trunk to 0.13 at the ends, 10 sides. The lowest end 1.2 m above the ball's middle; the front one 2.1 m |
| Trunk | Round, with five long ridges that wind as they climb. Three knots, and four long flat strokes of a paler wood between the ridges, in the colour of `sky.night-haze`. It goes through both decks at the radius it has there, with no change: the collar covers the join | 30 sides, 42 lengths, closer together where it bends. Radii in the table below. The ridges' tops are at that radius and the hollows between them 0.07 m lower. A ridge is 0.35 m wide at the foot and narrows with the trunk. They make one turn from the vault to the first limb and fade out over the last 3 m. Knots are ovals 0.5 m high, 0.35 wide and 0.08 proud, at 17.5, 29 and 37 m, on the side the cabins stop sees, but for the highest, which is on the flank, clear of the two root leads. Strokes are 0.06 m wide and 2 to 4 m long |
| Collars | An iron ring with four bolts lying on the overlay deck, and one on the bench deck. They are Wyrwood's, and close the hole the trunk goes through | On the overlay deck 2.28 m across and 0.2 m high, no larger: the nearer of the rack's ground beams is 0.108 m from it. On the bench deck 2.0 m across and 0.3 m high. 32 sides |
| Limbs | Six, to the same ends as now. Each leaves the trunk with a flare, bends once, tapers, and forks into two twigs inside its leaf mass | 0.42 m to 0.16 in radius, 16 sides, the twigs 10. No more than 0.3 m from the straight line between its ends as they are today |
| Crown | Eight leaf masses where the eight balls are, each no larger than its ball. A mass is one closed shape with a soft, uneven edge: seven to nine swells round it, and hollows between them that can be seen to dip in the outline. On each, eight to ten short curved strokes in the other green, in groups of two or three and clear of the outline. At its edge a few tufts of two or three leaves, of different lengths and unevenly spaced, most of them in the hollows. A tuft or two covers the place where the trunk's top meets the lowest mass at the cabins stop | Each from an icosahedron, cut as many ways as the half pixel of the rules asks in Wyrwood's own view on a phone. With swells a twentieth of the radius deep the eight take 12,920 triangles, since a swell bends more sharply than a plain ball. Smooth normals. Leaves of four triangles, fifty to seventy in all. The two leaf paints as now |
| Lamps | Fourteen, one for each workspace the tree serves: thirteen on the rack and the one on the hook. Each hangs on a short stem from the underside of a leaf mass, and is a small five-sided pod with a cap | 0.55 m long, on a stem of 0.45. Two to each of the six lower masses and one to each of the two highest |

**The trunk's radius**, by height above the ground. Up to the overlay deck and past the bench it is close to today's; between the decks it is 0.9 of it, for the rack's sake.

| Height | 14 m | 20 m | 22 m | 24 m | 26 m | 28 m | 30 m | 33 m | 34.6 m | 36 m | 38 m | 40 m | 44.5 m |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Radius | 1.10 | 1.05 | 1.02 | 0.97 | 0.91 | 0.85 | 0.80 | 0.71 | 0.67 | 0.65 | 0.61 | 0.55 | 0.40 |

There are twenty-four lamps today, and twenty-four stands for nothing. `docs/concepts/the-rig.yml` leaves out lights that stand for nothing. Fourteen is what the parts list and the hook hold. If the number of cabins changes, the lamps follow it: count them from the cabins' own list.

**What would make it wrong:** a crown that reads as eight balls, or as eight smooth boulders. Leaves in a row, like a crest. Leaves everywhere. A trunk with straps, plates or pipes on it. Bark so busy that it draws the eye from the container in front of it.

## The Menagerie crane

**Bare today:** a lattice tower, which is right, and above it a cube with lit squares, a square beam, a cube for a weight, a cube for a hook, and one thick bar for a rope. It could not lift anything. Its painted name is 7 pixels tall and does not read.

**A visitor should be able to follow the rope.** It leaves the winch's drum on the back arm, runs along the top of the jib over three rollers, goes over a sheave above the hook's place, falls through the lattice to the hook block, and comes back up to a second. Along the jib it lies in the middle plane, and nothing else is there above the jib: what holds the jib up stands in pairs, to each side of it.

Lengths along the jib are from the end of the back arm. The tower's middle is at 5.6 m, the hook's place at 19.4 and the tip at 21.7.

| Item | Body | Figures |
|---|---|---|
| Tower | The four posts and the zigzag braces as now. A level ring of four struts at each joint, and a plate with two flat bolts on each post there, but for the last joint, at 23.5 m, where the slewing ring is. A ladder up the inside of one face | Posts 0.3 m, braces 0.14, plates 0.5 by 0.48 and 3 cm thick. Each plate is set inward, with its edge at its post's outer corner, so that it stands past the post on the brace's side only. None is on the tower's face toward the rack, `x` 0.95 in its own frame, where two cabins stand 0.23 m away. The post with the wire's bracket at 10.1 m has no plate at the 10.3 m joint, and its other plates start beside the wire, which climbs its face from there to 21.8 m. **The plates are in the posts' own oxide**, and their bolts are dark. A dark plate is nearly black in the shade: its bolts are lost, and it spots the tower beside the container. A plate stands out by 2 cm, so that its bolts reach the 3 cm below. Rungs every 0.6 m. Nothing stands more than 3 cm outside the posts' outer faces |
| Slewing ring | A round iron ring **round the tops of the posts**, with a row of flat bolts | 1.55 m in radius, from 23.65 to 24 m, 44 sides |
| House | Machine house and cab in one, where it stands now, with an iron roof plate, a door in its back wall, and its two lit windows, each divided by a mullion, in a dark frame | 2.8 by 2.4 by 2.8 m from 24 m, as now. The panes keep their places and size, 2.0 by 1.0 m. The frame is 0.1 m wide at the sides and foot, and has no bar above, because the wall at `z` -1.4 stays flat from 25.9 to 26.3 m for the credentials wire. Only its outer edge has a line, as on a cabin's |
| Walkway | A floor and a rail, on the two sides where there is no window and no wire: `x` -1.4 and `z` 1.4 | 0.7 m wide with its floor's top at 24.1 m; the rail 1.0 m high, two bars, eight posts |
| Seat | Two iron beams across the house's roof that carry the jib | From the roof at 26.4 to the jib's underside at 26.75 m |
| Jib, first stretch | **A closed box beam, as now.** The registry line runs inside it from one hole to the other, so it cannot be opened here | 0.9 m square, from 1.9 to 8.2 m along. The line comes in almost level from one side, so its first hole is in the box's end face, 0.12 m from the middle and 27.56 m high. It is 0.12 m across and no more, since the box's top is at 27.65. The other is where it is, in the underside |
| Jib, the rest | An open lattice: two chords below, one above, and braces between, narrowing to a point over the last 1.7 m, from 20.0 m along | Chords 0.2 m, the lower two 0.7 m apart from middle to middle. From 26.75 to 27.65 m. A brace every 1.15 m on each of the three sides. **The lower two chords are paint alone, with no line**, and the upper one keeps its own. From the ground on a phone a chord is about two pixels, and a line down each side of it left almost none of the crane's red. The cost is that the two read as one from the cabins stop on a phone, which is accepted. A brace between the two is a flat of which only the underside is drawn, because its sides catch the sun and show as specks |
| Back arm | Two chords on from the closed box to a cross piece at the end. The back pendants end on them | From 0 to 1.9 m. Chords 0.2 m, 0.7 m apart from middle to middle, 26.85 m high, as the lower ones of the lattice are |
| Frame | An A-frame on each side of the jib, standing on the roof, and one pin across their tops | Feet 1.8 m apart, 0.65 m to each side of the jib's middle. Top at 31.5 m, as now |
| Pendants | Two pairs of bars, one bar on each side of the rope: from the pin to the lower chords at 20.0 m along, just before they narrow, and to the back arm's end. Each bar in three links joined by plates | 0.1 m thick, 0.35 m to each side of the middle at the pin and at the chords. The rope is then 0.35 m from them where they cross its height, and the falls 0.15, middle to middle |
| Winch | A drum on the closed box, across it, wound with rope in five shallow grooves. A flange at each end, a brass hub, and a motor box beside it on the side away from the hook, no nearer the back arm's end than 2.6 m, to keep clear of the registry line | Middle of the drum at 3.8 m along and 28.3 m high, so that the flanges clear the box by 5 cm. 0.45 m in radius and 0.8 long, flanges 0.6, 24 sides |
| Counterweights | Three slabs side by side in a cradle under the back arm | Each 0.65 by 1.5 by 1.7 m, their tops at 26.6 m, between 0.2 and 2.2 m along. They are no wider, because two of the lantern lines pass 1 m from the jib's middle as the levels draw apart in the manifest |
| Rope | From the drum's top, over three rollers on low stands on the jib's upper chord, then to one side over the first head sheave, down to the hook block, round its wheel, up over the second and made fast there | 0.05 m thick, 28.75 m high at the drum and 28.3 at the sheaves. The falls are 0.4 m apart, one to each side of the upper chord, 6 m long as now, and hang plumb at 19.4 m along. Each goes through the jib's sloping side and its underside, so **no brace crosses there** |
| Head sheaves | Two wheels, one to each side of the jib's upper chord, just behind the hook's place, between two cheeks | Each 0.35 m in radius and 20 sides, their middles at 19.05 m along, 27.95 m high and 0.4 m apart across the jib |
| Hook block | Two mustard cheek plates with a wheel between them, turned across the jib so that it takes both falls, and below them an iron plate that the four slings hang from | The wheel 0.2 m in radius. The plate's underside is at the hook's seat, as now, 0.4 m under the hook's middle |

The painted sign comes off the house. The lifting bar already says `menagerie`, larger than anything else on the level.

**It is one machine in one paint.** Oxide for the structure, iron for what turns or bears, mustard for the hook block alone.

## The cabins on the rack

**Bare today:** thirteen extrusions in seven paints, with lit squares laid on them.

**They are thirteen of the same thing**, as containers in a yard are. The check that pieces differ by shape is for pieces that are different things, so it does not ask these to differ. They are told apart by their paint, which stays as it is.

A cabin is always small, so it gets two details and no more. At the cabins stop, where it is judged, every door end faces away from the camera, so nothing is added there that only that stop would show. One body, used thirteen times:

| Item | Figures |
|---|---|
| The skin and the balcony | As now. The skin's two ends are hidden and are left out |
| The sill and the head frame | Each keeps its height and its outline, 7.2 by 3.8 m, but in three pieces that leave room for the castings: a middle 7.2 by 3.2 m, and along each long side a rail 6.6 by 0.3 m. So a foot 3.52 m from the middle still has sill over it, and the lantern line's point on the roof, 3.5 m along, still has head frame under it |
| **1. Corner castings**, eight, in slate | 0.30 by 0.22 by 0.30 m, one in each corner the rails leave. Nothing stands further out or lower than it does today |
| **2. Window frames**, one round each of the six panes, dark | A band 0.15 m wide, 1.4 by 1.0 m round a pane of 1.1 by 0.7, and 0.05 m proud of the skin's ribs. Narrower, its two edges run together on a phone. **Only the outer edge has a line.** One round the pane lies on the light, and from the ground it took five cabins under what is asked next. **Every window stays lit**: at the ground stop each cabin keeps at least half the lit pixels its windows had on a desk when they were bare squares of light, and a third on a phone. `windows.browser.mjs` counts them. **One is exempt, in one picture: cabin 4 on a desk.** Its window shows there only as two strips four pixels wide between the treads of the lower stair, and the finished stair covers them |
| The door end | The lit door, 1.0 by 1.9 m, and the lit pane beside it, as now. Two flat lock bars, 0.08 m wide, from the sill to the head frame, 0.7 m to each side of the door's middle, for the line drawing behind the container at steps 10 and 11. **Nothing on this end is further than 3.62 m from the cabin's middle**, where the lit door is now: two cabins stand with it toward the crane's tower. At that they have 0.23 m to its posts, where 0.2 is asked |

No shutter, no roof seam and no change to the balcony. About 500 triangles each, with 24 for its two feet. The two figures on the balconies are part of this body: they are the finished agents that piece 05 makes, about 1,160 each, and the allowance has them in it. Until then they stay as they are.

**Piece 06 finishes one of them:** the teal one on the lower floor, on the hook's side, third in the file's list. At the cabins stop it is the one nearest the camera with nothing in front of it.

## The rack and the deck

| Part | Bare today | The body it gets |
|---|---|---|
| **Cabin rack** | Dark posts and beams that pass through each other, and stairs of floating slabs | The same posts and beams. A foot plate 0.5 m square and 6 cm thick with four bolts under each post but the one beside the crane's tower. A joint plate 0.4 m square and 3 cm thick, on the outer face of the posts of the two long sides, where a beam meets them, and again none beside the tower, and none on the top floor, whose beams are inside the bench deck. Two posts stand past the deck's cut corners, and a small iron shelf carries each on from the deck. A pair of crossed rods, 0.06 m thick, on each floor in the outer face at `z` 6.4, between the posts at `x` -2.7 and 4.7: that face is clear of every cabin, and the rack's ends are not. The stairs get two stringers and a handrail, and their slabs are slate with a dark nosing. A short bar carries each stair's stringers to the beam beside it. The lower stair's handrail is on the side away from Wyrwood, 0.1 m in from the slabs' ends, at `x` -3.0. It is 4 cm thick and 0.9 m above the slabs, and there it is 0.13 m from the nearest beam and 0.17 from the nearest cabin. The upper stair's is at `x` -4.7, the same height above its slabs. No other change: it is a frame for what stands in it |
| **Overlay deck** | One flat bone plate and a rail of two bars | The plate in panels, by flat seams 3.7 m apart along `x` and 4.4 along `z`, so that a row of panels lies under each row of cabins. Two lift-out covers, 1.0 m square with a ring handle, on the open part toward the prow, at `x` 9 and 12 and `z` 3. An iron edge strip all round, 9 cm wide, because the ingress wire leaves the deck over it and has to clear it by 8 cm. The rail's posts get a foot and a cap, and its top bar is round, 8 sides. A small flat clamp on that bar carries the ingress wire's bracket. The rail stops on each side of the rack's end, where a cabin and its balcony stand over the deck's edge. **The deck's edge meets the hip drums of legs 01 to 04 and Xolotl's neck, and that is meant**: it is let in round them. The rail should not, and it is to stop short of each at the checkpoint that assembles the finished Rig |

The deck is the network that every workspace is reached across, and it is empty at the front because the ingress wire crosses it there. Leave that part open.

## The container at step 11

This is the view with no frame time to spare. Triangles of the scene at `b23a6c6` that fall inside the desk's picture there:

| | Triangles in the picture |
|---|---|
| The whole scene | 81,515 of 159,849 |
| The container and what is in it | 74,915 |
| The cabins behind it | 2,831 |
| The rack | 543 |
| The crane | 344 |
| Wyrwood | 294 |
| The overlay deck | 138 |
| The other three levels together | 2,450 |

The scene is not cut to the picture before it is drawn, so what a part costs there is more than what is seen of it. Even so, the picture says where to look first. The cabins are two thirds of what this level's unfinished parts put into it. At their new count they would put in about 4,400.

**What piece 12 may add there** is these allowances, as they stand. The plan left it to the reading at the samples, and in [that reading](https://github.com/wyrd-company/rig.wyrd.team/pull/139) the buffer's cap holds at 4 megapixels, with room.

**If a later reading is over**, the cap is lowered first, though not below 3 megapixels. Only then does detail come off, in this order, until the reading holds:

1. The cabins' lock bars, on the cabins that stand behind the container.
2. The rack's plates and rods.
3. The cabins' corner castings and window frames, on the same cabins.
4. The deck's rail, back to what it is.
5. Wyrwood's leaves, then its three smallest masses, to five ways.
6. The crane's ladder, then the plates on its tower. Nothing else on the crane goes. It carries the container, and it is seen with it in every picture of the twelve steps.

## What must not move

Besides what `finish-rules.md` keeps for every part. Points are in the part's own frame.

| Part | Point | What is there |
|---|---|---|
| Wyrwood | (-5.437, 21.102, 0.102) | The credentials wire leaves the trunk. The bark's surface passes within 0.1 m of where it does today |
| Cabin rack | (-5.15, 10.603, 6.55) and (-11.45, 9.819, -6.55) | Two brackets of the credentials wire, on the faces of beams or posts |
| Crane, tower | (-0.95, 10.836, 0.95), (-0.8, 10.1, -0.95) and (-0.8, 21.8, -0.95) | Three brackets of the credentials wire, on the posts' outer faces. No plate or bolt is at those heights on those posts |
| Crane, house | (-1.4, 26.15, -1.4), (0, 25.98, -1.39) and (0.999, 26.054, -1.4) | The credentials wire on the front wall |
| Crane, jib | `fairlead-in` and `fairlead-out` | The registry line is held at 2.2 m along, inside the closed box, which it enters by the hole in the box's end. It comes out at 7.8, in the underside. Between the two it is not drawn |
| Crane, hook | `hook`, and `sling0` to `sling3` | The four slings, on the underside of the block's plate |
| Cabins | `roof-1` to `roof-13`, and their `-lead` points | The lantern lines end on the roofs, 3.46 m above each cabin's sill. The roof's frame stays at that height there |
| Cabins | `balcony` | A figure stands on the first cabin's balcony, 0.16 m above its sill |

**Names the checks use.** Crane: `plinth`, `shelf`, `bracket`, `tower`, the four posts, `outboard-left`, `inboard-left`, `outboard-right` and `inboard-right`, and the slings. Wyrwood: `trunk`. Cabins: `foot-1-outer` to `foot-13-aisle`. Deck: `deck` and `rail`.

**Clearances that are tight.** The trunk stands 0.1 m or more from the rack and the cabins, and has about that much to spare and no more at the two middle floors: this is why it is 0.9 of today's radius there. The tower stands 0.2 m from the rack, the cabins and the bench deck. The lantern lines pass the crown closely, and more closely as the levels draw apart in the manifest: `src/scene/levels/rigging/canopy.test.mjs` holds that.

**New cases to declare:** the registry line passes one of the back pendants, 0.14 m from middle to middle and 0.08 between their surfaces, so its case asks 0.05 m; the roots bear on the vault's ball and stand clear of its four supports; each collar bears on its deck, and the lower one stands 0.1 m from the rack; the seat bears on the house and carries the jib; the winch and the head sheaves bear on the jib.

## What piece 06 builds, in order

1. The trunk and the collars. Look at the cabins stop, where the container stands in front.
2. The crown's largest mass alone, in Wyrwood's own view on a phone. This is the shape everything turns on. Do not make eight until one is right.
3. The other seven, the limbs, the lamps, then the leaves last.
4. The roots. No accepted picture shows them with the vault in paint but the credentials wire's. Look there.
5. The one cabin.

## What the figures are counted from

So that an executor can say which one is wrong:

| Part | Its larger pieces |
|---|---|
| Wyrwood | The leaf masses 12,920 with shallow swells, and up to 16,300 with deeper hollows. The strokes, leaves, trunk, limbs, roots, lamps, collars and knots the rest, 7,200 at most |
| Crane | Braces, rings and plates 1,490, ladder 480, slewing ring 240, lattice 430, winch 950, frame and pendants 280, head sheaves, rollers and hook block 480 |
| A cabin | Skin 134, castings 96, frames and panes 100, sill, head and end panel 84, lock bars 24, balcony 48 |
| Rack | As now 864, foot plates 420, joint plates 380, stairs 240, rods 70 |
| Deck | As now 636, posts' feet and caps 960, edge strip 190, top bar 260, covers 500 |
