---
level: cabins
allowances:
  wyrwood: 19900
  menagerie-crane: 6700
  cabin: 10600
  cabin-rack: 2250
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

One drawing goes with this: [Wyrwood from its roots to its crown, the crane, and a cabin](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-cabins.png). It fixes the forms and what stands where, and not the finished detail.

## What the level is for

The container leads. It is what a visitor comes to this level for, and it is the most worked thing on the Rig. What stands round it has two jobs: to look as if the same people built it, and to stay behind it. The crane should make you believe it could lift the container. The tree should be the one thing on the Rig that was not built.

## Where each part is seen

Measured on the scene at `b23a6c6`. Each cell names the view, by the scene's own name for it, and the part's size there: the side of a square with the area of the box round the part, in pixels. `cabin` is all thirteen together.

| Part | Desk, in paint | Desk, any | Phone, in paint | Phone, any |
|---|---|---|---|---|
| `wyrwood` | `cabins` 753 | `rack` 1,518 | `part-treeTop` 951 | `Own` 1,056 |
| `menagerie-crane` | `cabins` 789 | `part-seek` 1,465 | `cabins` 648 | `part-deckHorn` 1,147 |
| `cabin` | `cabins` 561 | `leg03` 837 | `cabins` 411 | `part-seek` 854 |
| `cabin-rack` | `cabins` 555 | `rack-agents-search-comms` 1,141 | `cabins` 406 | `Frame` 626 |
| `overlay-deck` | `wire-ingress` 486 | `rack-agents-search-comms` 869 | `cabins` 274 | `Frame` 760 |

The finished parts keep the views they were accepted in.

Two things follow:

- **Wyrwood's own view on a phone is the largest look anyone gets at a painted part here.** Its biggest leaf mass is 400 pixels across there. That view sets the sides of its curves.
- **All five are seen larger in line than in paint.** The crane and the tree stand behind the whole bench. Whatever is modelled on them is drawn there as lines, so look at the planning rack's view before calling either done.

## Wyrwood

**Bare today:** seven-sided pipe for a trunk, cut off flat at the bottom and bent once at the deck. Six straight sticks for limbs. Eight faceted balls for a crown, with lamps in the air beside them that nothing holds.

**It is a tree, and it is alive.** Bark, not plumbing. The only fittings on it are where it goes through something. It keeps its line from the vault to the crown, its limbs' ends and its leaf masses' places, because the lantern lines, the credentials wire and the rack were laid out round them.

| Item | Body | Figures |
|---|---|---|
| Roots | Four roots spread from the trunk's foot over the vault's crown and grip it. They lie on the ball and end in points. They pass between the vault's four supports and stop above its ring. The front one stops higher, clear of the vault's door | 0.42 m in radius at the trunk to 0.13 at the ends, 10 sides. The lowest end 1.2 m above the ball's middle; the front one 2.1 m |
| Trunk | Round, with five long ridges that wind a little as they climb and fade out by the first limb. Cuts between the ridges, three or four long strokes of a paler wood along them, three knots | 38 sides, 28 lengths: the Deck horn's view draws it large, in line. From the vault's crown to the first limb. Between the overlay deck and the bench deck its radius, ridges and all, is 0.9 of today's at the same height |
| Collars | An iron ring with four bolts, lying on the overlay deck, and one on the bench deck. They are Wyrwood's and close the hole the trunk goes through | 3.0 and 2.5 m across, 0.34 m high, 32 sides |
| Limbs | Six, to the same ends as now. Each leaves the trunk with a flare, bends once, tapers, and forks into two twigs inside its leaf mass | 0.42 m to 0.16 in radius, 20 sides, the twigs 10. No more than 0.3 m from the straight line between its ends as they are today |
| Crown | Eight leaf masses where the eight balls are, each no larger than its ball. A mass is one closed shape with a soft, uneven edge: seven to nine shallow swells round it, a twentieth of its radius deep. On each, four to six short curved strokes in the other green, and at its edge a few single leaves that break the outline | Each from an icosahedron, by its size in the phone's picture: the two largest cut nine ways, 1,620 triangles; the next three eight ways, 1,280; the last three seven ways, 980. That is the half pixel of the rules in Wyrwood's own view on a phone. Smooth normals. Leaves of four triangles, sixty in all. The two leaf paints as now |
| Lamps | Fourteen, one for each workspace the tree serves: thirteen on the rack and the one on the hook. Each hangs on a short stem from the underside of a leaf mass, and is a small five-sided pod with a cap | 0.55 m long, on a stem of 0.45. Two to each of the six lower masses and one to each of the two highest |

There are twenty-four lamps today, and twenty-four stands for nothing. `docs/concepts/the-rig.yml` leaves out lights that stand for nothing. Fourteen is what the parts list and the hook hold. If the number of cabins changes, the lamps follow it: count them from the cabins' own list.

**What would make it wrong:** a crown that reads as eight balls. Leaves everywhere. A trunk with straps, plates or pipes on it. Bark so busy that it draws the eye from the container in front of it.

## The Menagerie crane

**Bare today:** a lattice tower, which is right, and above it a cube with lit squares, a square beam, a cube for a weight, a cube for a hook, and one thick bar for a rope. It could not lift anything. Its painted name is 7 pixels tall and does not read.

**A visitor should be able to follow the rope:** from the winch's drum, over the sheave at the top of the frame, out along the jib to the trolley, down to the hook block and back. Everything else is there to hold that up.

| Item | Body | Figures |
|---|---|---|
| Tower | The four posts and the zigzag braces as now. A level ring of four struts at each joint and an iron-dark plate on each post there, with two bolts. A ladder up the inside of one face: two rails and a rung every 0.6 m | Posts 0.3 m, braces 0.14, plates 0.5 by 0.48. Nothing stands more than 3 cm outside the posts' outer faces |
| Slewing ring | A round iron ring between the tower and the house, with a row of bolts | 1.55 m in radius, 0.35 high, 40 sides, at 24 m |
| House | A machine house with an iron roof that overhangs, a door, and a cab on the hook's side with two tall lit windows in dark frames and a sill between them. A narrow walkway with a rail goes round two sides | 2.8 by 2.4 by 2.8 m, as now. The wall at `z` -1.4 stays flat from 25.9 to 26.3 m, for the credentials wire. The lit panes keep their place and size |
| Jib and its short back arm | An open lattice: two chords below, one above, braces between. Tapered to a point at the tip | Chords 0.2 m, from 26.7 to 27.65 m, on the line it has now, with braces every 1.15 m. A closed plate at each of the two points where the registry line is held |
| Frame and pendants | An A-frame on the house in place of the single post, a sheave at its top, and two pendant bars, each in links joined by plates, one to the jib and one to the back arm | Top at 31.5 m, as now. Sheave 0.42 m in radius, 24 sides |
| Winch | A drum lying across the back arm, wound with rope: five shallow grooves. A flange at each end, a brass hub, and a motor box beside it | Drum 0.45 m in radius and 1.4 long, flanges 0.62, 32 sides |
| Counterweights | Three slabs side by side in a cradle under the end of the back arm | Together no larger than today's block, 2.2 by 1.8 by 2.2 m |
| Trolley | A low frame with four wheels on the jib's lower chords, and two sheaves | 1.5 by 0.35 by 1.3 m, over the hook |
| Rope and hook block | Two falls side by side, thin. Two mustard cheek plates with a sheave between them, and below them an iron plate that the four slings hang from | Falls 0.05 m, 0.4 apart. The plate's underside is at the hook's seat, as now, 0.4 m under the hook's middle |

The painted sign comes off the house. The lifting bar already says `menagerie`, larger than anything else on the level.

**It is one machine in one paint.** Oxide for the structure, iron for what turns or bears, mustard for the hook block alone.

## The cabins on the rack

**Bare today:** thirteen extrusions in seven paints, with lit squares laid on them.

**They are thirteen of the same thing**, as containers in a yard are. The check that pieces differ by shape is for pieces that are different things, so it does not ask these to differ. They tell themselves apart as containers do: by paint, which stays as it is, and by their shutters.

One body, used thirteen times:

- the corrugated skin as now, between a sill and a head frame, with a casting at each of the eight corners, as the container on the hook has;
- six windows where they are, each in a dark frame that stands 5 cm out. **Every window stays lit.** On each cabin one or two have a shutter of three slats pulled a third of the way down, and which ones differs from cabin to cabin;
- at the door end, a door in a frame, the lit pane beside it, and two lock bars from sill to head;
- the balcony with a floor that can be seen through, five bars and a gap between them, and a rail with one bar at half height;
- three flat seams across the roof.

About 740 triangles each. The two figures on the balconies are the finished ones that piece 05 makes. Until then they stay as they are.

**Piece 06 finishes one of them:** the teal one on the lower floor, on the hook's side, third in the file's list. At the cabins stop it is the one nearest the camera with nothing in front of it.

## The rack and the deck

| Part | Bare today | The body it gets |
|---|---|---|
| **Cabin rack** | Dark posts and beams that pass through each other, and stairs of floating slabs | The same posts and beams, with a foot plate and four bolts under each post and a plate where a beam meets a post on the two outer rows of posts. A pair of crossed rods in the end bay of each floor, on the side away from the crane. The stairs get two stringers and a handrail. The stairs' slabs become treads with a dark nosing. No other change: it is a frame for what stands in it |
| **Overlay deck** | One flat bone plate and a rail of two bars | The plate in panels: flat seams 3 m apart one way and 4.4 the other, so that a panel lies under each cabin. Two lift-out covers with ring handles on the open part of the deck, toward the prow. An iron edge strip all round. The rail's posts get a foot and a cap, and its top bar is rounded, 8 sides |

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

The scene is not cut to the picture before it is drawn, so what a part costs there is more than what is seen of it. Even so, the picture says where to look first. The cabins are two thirds of what this level's unfinished parts put into it. At their allowance they would put in about 5,700.

**If the reading after the samples, or after the finished scene, asks for less, take it in this order.** Stop as soon as the reading holds:

1. The cabins' shutters, lock bars and roof seams, on the cabins that stand behind the container.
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
| Crane, jib | `fairlead-in` and `fairlead-out` | The registry line, a tenth and a little over a third of the way along the jib from the back arm's end |
| Crane, hook | `hook`, and `sling0` to `sling3` | The four slings, on the underside of the block's plate |
| Cabins | `roof-1` to `roof-13`, and their `-lead` points | The lantern lines end on the roofs, 3.46 m above each cabin's sill. The roof's frame stays at that height there |
| Cabins | `balcony` | A figure stands on the first cabin's balcony, 0.16 m above its sill |

**Names the checks use.** Crane: `plinth`, `shelf`, `bracket`, `tower`, the four posts, `outboard-left`, `inboard-left`, `outboard-right` and `inboard-right`, and the slings. Wyrwood: `trunk`. Cabins: `foot-1-outer` to `foot-13-aisle`. Deck: `deck` and `rail`.

**Clearances that are tight.** The trunk stands 0.1 m or more from the rack and the cabins, and has about that much to spare and no more at the two middle floors: this is why it is 0.9 of today's radius there. The tower stands 0.2 m from the rack, the cabins and the bench deck. The lantern lines pass the crown closely, and more closely as the levels draw apart in the manifest: `src/scene/levels/rigging/canopy.test.mjs` holds that.

**New cases to declare:** the roots bear on the vault's ball and stand clear of its four supports; each collar bears on its deck; the trolley bears on the jib.

## What piece 06 builds, in order

1. The trunk and the collars. Look at the cabins stop, where the container stands in front.
2. The crown's largest mass alone, in Wyrwood's own view on a phone. This is the shape everything turns on. Do not make eight until one is right.
3. The other seven, the limbs, the lamps, then the leaves last.
4. The roots. No accepted picture shows them with the vault in paint but the credentials wire's. Look there.
5. The one cabin.
