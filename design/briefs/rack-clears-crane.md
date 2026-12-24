# Brief: the cabin rack clears the crane

You are making room for the Menagerie crane's tower. It stands inside the end of the cabin rack: its posts pass through the rack's beams, two cabins, the bench deck above them and a lantern line. The crane stays where it is, and what stands round it gives way. What must be true when you are done is in `docs/features/joints-and-fittings.yml`, "The crane's tower stands clear of what is round it". The cases a check holds are rows C13 to C19 in `docs/technical-designs/the-scene.yml`. This brief says how it was worked out, the measures that meet it, and which pictures change. The result comes back to the design lead, who judges it from those pictures.

It is built after the container, the crane's feet, the landings and the cables have merged, since it moves what they stand on or end at. The bench layout, piece 04, is built after this one, so that its racks and landmarks are laid out on the deck's final plate and rail.

## Why the rack is cut back and not moved

The first idea was to slide the whole rack away from the tower. It does not work:

- **Wyrwood is in the way.** The tree's trunk rises through the aisle between the two rows of cabins and stands 0.3 m from the nearest one. The cabins meet the trunk when the rack slides a little over 0.3 m. They are clear of the tower only when it slides about 2 m.
- **The bench stands on the rack.** The bench deck, the mast, the landings and everything on them would slide too, and every accepted picture above the cabins would change.

Moving the crane was ruled out before that. The container hangs from its jib, and the operator approved the container's place and its pictures.

So the rack keeps its place and loses its corner. The deck below it is already cut across at that corner, and the tower stands in the space.

## The measures

They were tried on a scratch copy of the scene and measured there: [the cabins stop on the desk and on a phone, and the bench stop on the desk, before and after](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/rack-clears-crane-before-after.jpg). The pictures were made before the beams' heights and widths were settled, so they show those as built. The measures are a starting point that is known to work. Any measure may change if the rule still holds. Positions are the Rig's own, in metres: `x` along the hull, `z` across it.

| Piece | Before | After |
|---|---|---|
| The rack's corner post beside the tower | `x` -12.70, `z` -6.40 | `x` -11.60, `z` -6.40 |
| The four long beams on that side of the rack | Start at `x` -12.90 | Start at `x` -11.75, at the post's outer face |
| The four cross beams at that end | Run from `z` -6.40 to 6.40 | Start at the next post, `z` -2.20. At each height a beam, `x` -11.75 to -11.40, runs from the moved corner post back to `z` -2.20, and a short beam joins it to that next post |
| The two cabins in that corner, on the lower and middle floors | Their middles at `x` -9.00 and -8.82 | Both at `x` -8.20, so their end walls stand at -11.80 |
| Those two cabins' landings | 3.2 m wide, `z` -6.00 to -2.80 | 1.6 m wide, `z` -4.40 to -2.80, with a rail to match |
| The bench deck's corner above | Square | Cut back to `x` -11.55 and `z` -4.15 for the top plate, with the lower plate 0.2 m outside it as it is all round. The rail follows the cut |
| The lower flight of stairs in the aisle | `x` -4.00, first tread at `z` -5.40 | `x` -3.70, first tread at `z` -5.75 |
| The upper flight | First tread at `z` 5.40 | First tread at `z` 5.65 |
| The height of the three lower tiers of beams | Their tops at `y` 22.49, 26.26 and 30.16 | 22.44, 26.34 and 30.24, which are the undersides of the cabins on the three floors. The top tier, under the bench, stays |
| The width of the cross beams, which the cabins stand on | 0.22 m, centred on the posts | Wide enough to reach under every cabin's end: `x` -12.80 to -12.30, -5.75 to -5.20, -2.80 to -2.15 and 4.15 to 4.80. On the two lowest tiers the second of these stops at -5.44, clear of the trunk |
| The lantern line to the middle cabin of that corner | Turns down beyond the bench deck's edge at `z` -5.20, and passes through the tower on the way | Turns down at `z` -6.85, and passes outside the tower |
| Where the lantern lines turn in to those two cabins | 6.4 m from each cabin's middle | 7.2 m for the lower cabin and 7.0 m for the middle one, so the lower line does not catch the upper one's block when the levels separate |

The landing keeps its door. Each of those cabins has its door on the half of its end wall away from the tower, and the half of the landing that stays is the one in front of it.

### What each cabin stands on

As built no cabin is held at both ends. The middle and upper floors float 0.08 m above their beams, the lower floor is sunk 0.05 m into them, and the cabins are staggered by up to 0.3 m, so most of them miss a beam altogether at one end or both. The new heights and widths above seat all thirteen. Each cabin rests on a cross beam by two feet, on these lines, in the middle of the cabin's width. A foot is a plate 0.10 m along the hull and 0.60 m across it, let into the sill so that its underside is flush with the sill's. It is part of the cabin and in the sill's paint.

| Cabins | The outer foot | The aisle foot |
|---|---|---|
| The two in the tower's corner | `x` -11.60 | `x` -5.64 |
| The other four on that side of the aisle | `x` -12.36 | `x` -5.64 |
| The seven on the other side | `x` 4.22 | `x` -2.22 |

The two that move reach 1 m past their aisle foot. That is the longest overhang, and it is on the aisle's side.

### Names the solids cases need

- **The bench deck** registers its top plate as the joint `deck` and its rail as the joint `rail`, the names the overlay deck uses. The plate is no longer a plain box, so the selectors in `src/scene/levels/workbench/bench.solids.js` that look for one stop finding it. This piece changes them: B5's plate becomes `bench-deck.deck` and B3's rail becomes `bench-deck.rail`. B5's seat stays where it is, on the plate's outer face at `x` 5.50, which the notch does not touch.
- **Wyrwood** registers its trunk as the joint `trunk`: the trunk itself and its extension down to the vault, without the limbs and the crown.
- **The crane** already has the joint `tower` from its feet's piece.
- **The cabins** register their feet as `foot-1-outer`, `foot-1-aisle` and so on to 13, in the order of the lantern lines' roofs. C19 holds each with `Bears on`, not `Meets`: `Meets` lets a sill sink into its beam as long as it does not come out below, and `Bears on` allows 1 cm either way. The whole foot has to lie on the beam, which is why the case is on a foot and not on the sill. Keep a test beside the case that puts a cabin's sill 5 cm into its beam and shows that C19 fails.

### The cable the post holds

One cable is held by the post that moves. The Credentials cable's branch from Wyrwood to the crane is guided by a clamp on that corner post, the front post. In `src/scene/wires/credentials.scene.js` the clamp has two values relative to `cabin-rack.mount`: `offset`, where it holds the cable, and `foot`, where it is fixed to the post. The foot moves with the post, to `[-11.45, 9.819, -6.55]`. The offset becomes `[-11.2, 9.819, -6.78]`, a little further out than the post's own move, so that the cable passes clear of the trunk on its way to the crane. No other cable's guide moves.

## What was measured

| Against the tower | Before | After |
|---|---|---|
| The rack | Passes through | 0.30 m |
| The cabins | Passes through | 0.22 m |
| The bench deck | Passes through | 0.30 m |
| The lantern lines | One passes through | 0.12 m |

| Against Wyrwood's trunk | Before | After |
|---|---|---|
| The rack, with its stairs | Two beams and both flights touch it | 0.14 m |
| The cabins | 0.30 m | 0.30 m |

- **The container.** At rest its gap to the cabins stays 2.55 m, to the rack 2.35 m and to the bench deck 1.15 m. The least allowed is 1 m. The container's build holds the bench deck to that in row C4, with its plates and rail, at all twelve steps. Those cases, and the ones for the rack and the cabins, must still pass with the new shapes, and so must the continuous sweep, which covers the container's own motion.
- **The cables.** The check of cables and spans at its set poses found nothing crossing, with the new beams and the clamp's new foot and offset, on the cables as they stood on their own branch with the container of the day. The continuous sweep has not been run, and neither has any check on the four pieces merged together.
- **The seats.** C19 passes for all 26 feet on the new beams. With the new corner and the beams at their old heights all 26 fail: the lower floor's because they are sunk 5 cm, and the others because they float 8 cm.
- **Nothing new touches.** Comparing every pair of bodies that involves the rack, the cabins, the bench deck, the lantern lines, the crane or the tree, no pair meets that did not meet before.
- **The landings.** With the landings piece's lanes for the lantern lines, moving that one line leaves the Task ownership and Review lanterns where they are in the landings', the mast's and the bench's pictures, and covers no more of any landing.

## Which accepted pictures change

What is moved is painted in these. They are looked at one by one, beside the picture before:

| Picture | What to look for |
|---|---|
| The cabins stop, both sets | The tower stands beside the rack, with no dark post inside the red lattice. Its posts are whole from the deck up. From this angle the next post back fills the gap, so do not expect to see light through it. The two cabins at that end still read as the end of their row, and the wider beams do not make the rack look heavier |
| The bench stop, both sets | The deck's corner is cut back and its rail follows the cut. No tool rack stands there today |
| The close views of Beholder, the Deck horn and the Seek light, both sets | The bench deck carries them in a quarter of its paint, and its corner may show |
| The Credentials wire, both sets | Its clamp stands on the moved post, and the turn by the crane is no worse |

In the rest it is line drawing in the background, and the change should not draw the eye. By projection, some of it is in sight in:

- the ground and the legs, both sets;
- the mast, both sets, where the moved lantern line shifts by a few pixels;
- Frame and Prove in both sets, Own on the desk and Review on a phone;
- the container's twelve steps, but for step 10 on the desk;
- the crane's own view, the views of the tree's crown, Boat and the Toha template, and the tool racks' close views, both sets, and Xolotl's on a phone;
- the close views of Leg 01, Leg 03, Leg 04 and Leg 05, on the desk;
- the other five wires and the manifest, both sets.

The projection was made on the container branch with the landings' cameras, before the four pieces were merged, so it is a guide and not the test. The test is a comparison of every picture in both sets with the one before it. A picture that changed and is not named here goes to the design lead with the others.
