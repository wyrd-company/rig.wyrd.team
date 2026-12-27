---
level: legs-and-keel
allowances:
  leg-01-infra: 3250
  leg-02-worker: 3500
  leg-03-postgres: 3300
  leg-04-menagerie: 3950
  leg-05-workstation: 4500
  feet: 5500
  keel: 1600
  nats-trunk: 12600
  openbao-vault: 4000
  owner-marks: 150
  xolotl: 26148
  swarm-manager: 450
  caddy-gate: 200
  pocket-id: 700
  wyrwood-controller: 1050
  actions-runner: 800
  nats: 1400
  trowel-pod: 1100
  deck-pod: 1150
  seek-pod: 700
  clickhouse: 1500
  otel-gateway: 700
  grafana: 300
  arcane-agent: 1200
  docker-socket-proxy: 300
  postgresql: 2500
  wyrwood-agent: 2550
  menagerie-pod: 350
  docker-agent-project: 400
---

# Finish brief: legs and keel

You are finishing level 01: the five legs with their feet, the eighteen pods, the keel, the NATS trunk, the OpenBao vault and the owner marks. `design/briefs/finish-rules.md` says what finished means. This says what each part becomes. Xolotl is finished and is not touched.

Piece 03 builds leg 03, its tank, the host agent and the foot. Piece 09 builds the rest, after the operator has seen piece 03's.

Two drawings go with this. They fix the outlines and what stands where, and not the finished detail:

- [Leg 03 from the side, with the girder and the foot, drawn before the shin's corners were made sharp](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-leg-03-r4.png)
- [The eighteen pods, by outline](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-pods.png)

## What the level is for

Five legs, five kinds of host. A visitor meets the legs first and from below, and should see at once that this machine could walk. Then they open a leg and find what runs there. So the leg is quiet, large and mechanical, and the pods are where the detail is. If a leg draws the eye more than its pods do, take something off the leg.

## Where each part is seen

Measured on the scene at `b23a6c6`. Each cell names the view, by the scene's own name for it, and the part's size there: the side of a square with the area of the box round the part, in pixels.

| Part | Desk, in paint | Desk, any | Phone, in paint | Phone, any |
|---|---|---|---|---|
| `leg-01-infra` | `leg01` 970 | the same | `wire-ingress` 309 | `wire-model-exchanges` 764 |
| `leg-02-worker` | `leg02` 1,290 | the same | `legs` 275 | `part-xolotl` 852 |
| `leg-03-postgres` | `leg03` 1,162 | the same | `manifest` 271 | `part-toha` 707 |
| `leg-04-menagerie` | `leg04` 1,138 | the same | `legs` 272 | `container-step-7` 913 |
| `leg-05-workstation` | `leg05` 1,142 | the same | `legs` 166 | `part-boat` 314 |
| `feet` | `leg03` 285 | the same | `legs` 72 | `wire-ingress` 204 |
| `swarm-manager` | `leg01` 252 | the same | `legs` 39 | `wire-model-exchanges` 144 |
| `caddy-gate` | `leg01` 205 | `part-xolotl` 413 | `wire-ingress` 62 | `Own` 206 |
| `pocket-id` | `leg01` 189 | `part-xolotl` 251 | `wire-ingress` 50 | `Own` 146 |
| `wyrwood-controller` | `leg01` 210 | the same | `legs` 37 | `wire-model-exchanges` 137 |
| `actions-runner` | `leg01` 193 | the same | `manifest` 37 | `Own` 175 |
| `nats` | `leg02` 333 | `wire-model-exchanges` 438 | `legs` 49 | `part-xolotl` 212 |
| `trowel-pod` | `leg02` 340 | `wire-model-exchanges` 488 | `wire-events` 149 | `part-beholder` 256 |
| `deck-pod` | `leg02` 394 | the same | `legs` 46 | `part-beholder` 220 |
| `seek-pod` | `leg02` 390 | `wire-model-exchanges` 749 | `legs` 50 | `wire-model-exchanges` 232 |
| `clickhouse` | `leg02` 387 | the same | `wire-telemetry` 147 | `part-xolotl` 226 |
| `otel-gateway` | `leg02` 301 | `wire-model-exchanges` 340 | `wire-telemetry` 112 | `part-beholder` 220 |
| `grafana` | `leg02` 408 | the same | `ground` 41 | `part-beholder` 170 |
| `postgresql` | `leg03` 378 | `container-step-1` 409 | `legs` 54 | `container-step-7` 520 |
| `arcane-agent` | `leg02` 390 | `wire-model-exchanges` 644 | `legs` 46 | `container-step-7` 243 |
| `docker-socket-proxy` | `leg02` 87 | the same | `legs` 8 | `container-step-7` 48 |
| `wyrwood-agent` | `leg03` 132 | the same | `wire-credentials` 84 | `wire-ingress` 105 |
| `menagerie-pod` | `leg05` 283 | the same | none | `part-boat` 235 |
| `docker-agent-project` | `leg05` 257 | the same | none | `part-boat` 248 |
| `keel` | `legs` 292 | `leg05` 1,076 | `manifest` 233 | `Frame` 751 |
| `nats-trunk` | `wire-events` 575 | `leg05` 1,125 | `wire-events` 408 | `Frame` 745 |
| `openbao-vault` | `wire-credentials` 205 | `leg03` 326 | `wire-credentials` 122 | `part-boat` 287 |
| `owner-marks` | `legs` 35 | `leg03` 136 | `legs` 25 | `part-crane` 116 |
| `xolotl` | `part-xolotl` 1,010 | the same | `part-xolotl` 745 | the same |

Three things follow:

- **The legs, Xolotl and the trunk are the only parts ever large in paint.** The check on bare faces can fail on them alone.
- **The keel is large only in line.** It fills most of several pictures that way, the telemetry wire's and leg 05's among them, and is never painted above 292 pixels, so it is held as a part that is always small.
- **A phone never shows this level large in paint.** Finish it for the desk.

## The leg

The same function builds all five, with the role's paint and its device. Piece 03 writes it and turns it on for leg 03. The other four go on calling the proof's until piece 09.

**Every shin is wide at the knee.** The proof's leg meant it so and has its wide end at the ankle. The plate, the gaiter and the host agent's cabinet below are all sized for a narrow ankle. Piece 03 turns leg 03's shin and piece 09 the other four's, the same way. Until then leg 03 tapers down and the others up, and on those four the ankle covers the new foot's gaiter and runs into the cabinet, as it does into the pod today.

Lengths, angles and joints stay as they are: 14.5 m from hip to knee and 27 m from knee to ankle. So does the way it walks, but for two things. **A planted foot stays where it is on the ground while the hull goes on over it.** Seen from the hull it goes from 7.06 m behind its place to 6.52 m in front. **Every foot lifts 2.4 m in its step, where it lifted 4.2.** At 4.2 m leg 03's knee goes into the container on the crane's hook, and at 3.0 it still does. At 2.4 it stays 0.2 m clear, and no leg comes within 0.1 m of anything else through the stride, the hull and the deck apart, which each leg is that close to while it stands. It is the same on all five legs: leg 03 is one of the two nearest the camera at the ground stop, the feet lift one after another, and one that rose to little more than half the height of the rest would read as a limp. The tallest stone on the plain is 1.1 m, so a foot still goes over it. Leg 05 is the same leg at 0.78 across. Edges are sharp throughout.

**Bare today:** the girder's side is one flat face of 14.5 by 2.7 m, with one stripe. The knee is a flat disc on a flat disc. The hip stub is a box that ends in the air in the leg's own view. The shin is four flat faces.

| Item | Body | Figures |
|---|---|---|
| Hip stub | A cast bracket from the hip drum into the hull, with a flange at its end. In the leg's own view the hull is only line and the end shows through it, so it has to look like an end and not like a cut | As high as now, 2 m, because the hull is above it and the trunk below. The flange's far face is where today's box ends in the hull. The body ends 0.13 m inside the drum's rim, in line with the drum and already at its width there. What today's box has further in is left out, since nobody can see it, and a body still narrowing in there comes out through the drum's flat end on leg 03. **The drum is not as far from the flange on every leg**, so the whole is 2.50 m long on leg 03, 2.52 on 05, 3.00 on 01 and 02, and 3.53 on 04. Piece 09 gives the other four theirs as it turns them on. Flange 3.0 by 2.0 by 0.3 m, with eight bolts on its far face. The body narrows from 2.8 m wide at the flange to 2.3 at the drum. Two ribs along each side |
| Girder | Two flange plates with a web set back between them. Six ribs on each side make seven bays. **The bays are the role's paint and the flanges and ribs are bone.** One row of flat bolts along the outer edge of each flange, on its side | Outside 2.3 by 2.7 m, as now. Flanges 0.37 m thick. Web 0.4 m in from the flanges' edges. Ribs 0.2 m thick, 1.8 m apart. Bolts 0.11 m, one every 1.3 m |
| Ram | A barrel, a thinner rod with a collar where it enters, and a clevis with its pin at each end, made fast to the girder's lower flange | Barrel 0.31 m in radius and 5.4 m long, rod 0.16 m, clevises 0.6 by 1.1 m. 24 sides |
| Knee | A turned drum. On each end, from the rim inward: eight bolts, the role's cap standing proud with one step in it, and a brass hub | 2.5 m in radius and 3.3 m wide, as now. 44 sides, and 60 on leg 02. Bolts 0.22 m across on a circle of 2.0 m. Cap 1.5 m in radius with its face at 1.8 m from the middle, as now, stepped at 1.2 m. Hub 0.45 m |
| Hip | The same drum, smaller, with no cap: iron, eight bolts and a hub on each end | 2.1 m in radius and 2.8 m wide, as now. Bolts on a circle of 1.7 m. Hub 0.45 m |
| Shin | A tapered box of four sides with sharp corners. Two splice collars below the plate. One pipe under a cover, on the side away from the plate | 2.19 m across at the knee and 1.06 m at the ankle. **Today it is the other way round, and it is turned.** Collars 0.36 m long at 17.2 and 21.2 m from the knee. The casing ends at the gaiter, 0.75 m short of the ankle's middle, and an iron neck goes on to the ankle |
| Shin plate | The bone plate with the number and the role, standing on five straps, and the block in the role's paint below it as a clamp with two bolts | Plate 2.9 by 10 m, from 1.0 to 1.5 m out from the shin's middle, as now. It touches the shin at its upper end and stands 0.17 m off it at its lower, and the straps close that gap. The two painted words keep their size and place. They read at the legs stop, where the role's capitals are about 14 pixels tall |

**The device that tells one leg from the next.** Each is part of the girder or the knee, says something about the role, and joins nothing else:

| Leg | Role | Device |
|---|---|---|
| 01 | Core | The heaviest girder: its ribs stand in pairs, and a second plate 0.18 m thick runs under the lower flange between the ram's clevises, with its own bolts. Each pair is one casting 0.56 m wide with a dark groove laid along it: four lines of ink to a pair fill the bays from far off |
| 02 | Shared | The side panel it has now, with its rivets, in plain paint. The raised bracket rail for its two rows of pods, with a strut under each |
| 03 | Data | The two straps round the girder that hold the tank's cradle, 0.3 m wide and 0.06 thick, one 1.9 m up the slope from the cradle's middle and one 1.9 m down. They are counted on the leg |
| 04 | Provision | A pair of lifting eyes on the knee, 1.1 m across, and a jacking pad on the shin above the ankle |
| 05 | Workstation | A lighter girder: a round hole 0.9 m across in each of the five middle bays, lined and rimmed, with sky through it |

## The foot and the host agent

Both are one body on all five legs, so both change on all five when piece 03 merges.

**Foot.** *Bare today:* a seven-sided slab, a ball with visible facets, three plain blocks for toes, and a word bent over a corner. It becomes a round casting of 44 sides:

| Item | Radius | Height above the ground |
|---|---|---|
| Base | 3.9 m, straight for 0.35 m, then sloping in to 3.0 | 0 to 1.0 m, with twelve flat bolts on the slope |
| Ring in the role's paint | 2.2 m | 1.0 to 1.5 m |
| Gaiter, in iron, three steps round the ankle | 0.80, 0.68 and 0.56 m | 1.5 to 2.3 m, 0.27 m a step |
| Toes, three | Each 2.2 by 1.3 m, on the places they have now | 0 to 0.7 m, each on a brass pin at the base's edge, with two tread bars across its top |

Leg 05's is at 0.78 across and the same heights. **The words `ANSIBLE` and `MENAGERIE` go.** They are cut by the slab's edges and never read.

**Wyrwood agent.** *Bare today:* the plain default pod. On legs 02, 03 and 04 it stands where it does now, its middle 2 m from the ankle and its underside at 1.5 m. That is the top of the foot's ring. **On legs 01 and 05 its middle is 2.8 m from the ankle**, on the same line and at the same height. There the hull is on the cabinet's side of the foot, so the shin leans over it, and at 2 m the shin cuts through its lid. The gap to the shin is 0.1 m or more on every leg, standing and through the whole stride: at 2.7 m the lid of leg 01's comes within 2 cm as the Rig walks. It is not turned round the foot, because its light has to face the ground stop. The ring carries its inner half and an iron shelf the outer, 2.3 by 1.9 m, so that it reaches the smaller ring of leg 05, and 0.12 thick with its top at 1.5 m, on two brackets from the base. On legs 01 and 05 the shelf is longer by as much as the cabinet is further out, so it still runs in over the ring, and its brackets still stand on the base. On the other three the cabinet's inner face is 0.85 m from the ankle's middle, which is why the gaiter is no wider than 0.80. It becomes a bone cabinet, 2.3 m square as now and 1.7 high under an iron lid, with two round sockets on its front, one above the other, 0.55 m to one side of the middle, at 0.46 and 1.22 m up. Each is a bone boss, 0.36 m in radius and 0.14 proud, 16 sides round, with a disc of 0.30 laid on its face 1 cm proud, as paint with no ink of its own. The lower is leaf green and the upper is lit. The upper is the light that the cabinet's window gives today, so nothing dark goes round it: an iron rim takes it away from the ground. At the ground stop each foot keeps at least a third of its lit pixels, on a desk and on a phone. They are the two things it gives a cabin: the Vault socket and the SSH agent's. **They never stand side by side**: under the roots they are then a face with two eyes, on every foot. On the other half of the front is a `hatch`, 0.8 by 1.2 m, in bone. Two roots leave a low collar in the middle of the lid, go over its edge and grip the cabinet's sides. The credentials wire ends on the collar.

## The pods

A housing on a bracket is the same everywhere: a dark plinth set in, a body, a lid that overhangs. On the body: a `hatch`, a `louvre`, and the lit windows where they are today, each in a dark frame. **What stands on the housing, or is cut from it, is the service.** `docs/concepts/legs-and-keel.yml` gives the shapes for five kinds and "a plain housing otherwise". These keep to that: the plain ones are still housings, and each has one thing of its own.

**No pod carries its painted name.** Leg 02's have one today, and `OpenTelemetry gateway` cannot be read at any size. The callouts name them. The small brass tabs and the loose hose on leg 02's pods go as well: they are on every pod and mean nothing on any.

**What is small on a pod has no ink**: doors, vents, window frames, the Swarm manager's small housings, ClickHouse's bars, the gate's leaves, feet and heads. By the letter of the rule on hard edges they are short of a line. On a phone a line is about as wide as a door here, and with it the pods went black. So a door is painted a shade apart from its wall, and shows by that.

**Every pod stands on its plate**, and nothing on it hangs clear of the rest. `src/scene/levels/legs-and-keel/whole.test.mjs` holds each to being in one piece, and lets off only the light that fills the gate.

Heights are above the bracket, in metres, after each pod's own scale.

| Pod | Bare or wrong today | The body it gets |
|---|---|---|
| **Swarm manager** | A plain box | Six small housings in two rows on the lid, 0.55 m each, alike. One stands on a step above the rest, in mustard with a lit window: the manager |
| **Caddy gate** | Two posts and a beam | A gate that stands open. Posts with a foot and a head, a lintel under a sloped hood, a lamp on it, and two leaves slid back outside the posts. The opening stays as large and as lit as it is, because the ingress wire goes through it |
| **Pocket ID** | A plain box | A padlock. A shackle 0.95 m high stands along the lid's back edge, clear of its middle, and a round keyway is on the front in place of one window |
| **Wyrwood controller** | A plain box | Four roots leave a collar in the middle of the lid, thicken over its corners and grip the housing down to the plinth. The host agents have two, this has four |
| **Actions runner** | A plain box | An engine. A flywheel with five spokes, 0.82 m in radius, on the side away from the leg, and an exhaust stack with a cap at the back of the lid, 1.7 m high |
| **NATS** | A drum with three bands, smooth and bare | The same drum in a cradle, with a round manhole in the outer end. The ends are cones, as in the approved outline drawing. The two end bands stand 1.16 m from the middle, over the seam where drum and cone meet, because the seam's line comes out in dashes. The bands meet at a brass lug on top with a bolt. A short nozzle where the events wire leaves |
| **Trowel pod** | A twelve-sided cone for a dish, drawn over with vents | A real dish: a shell with depth, a rolled rim, 37 sides. Three struts hold a brass feed horn before it. A yoke on a post, turned as it is now |
| **Deck pod** | A dish, like the Trowel pod's beside it | Not a dish: the concept gives that shape to the Trowel pod alone. Two trumpets on a post, back to back along the leg, 0.75 m in radius at the mouth and about 1 m long. They stand 0.42 m toward the knee. Longer, one covers the point ClickHouse is marked by on a phone. It carries what is said in both directions |
| **Seek pod** | A ten-sided lamp | A searchlight: a drum of 32 sides in a yoke on a turntable, a lens with a rim and three bars, a small vent on top. The yoke's arms grip the drum, each with the brass head of its pivot. **The heads are laid flat, and that is an exception.** They are about 19 pixels across in leg 02's own view, and by the finish rules a bolt is laid flat only under 8. They are seen nearly face on, where a raised head shows little more, and two raised ones would take the pod past its 700 triangles |
| **ClickHouse** | Three discs with vents drawn on | The three discs, with a narrow neck between them and a step on the rim of the top one. The model exchanges picture paints them so large that the sides they need leave no triangles for the other two steps. A cap 0.2 m in radius, because a wider one hides where that wire ends. Round the outside stand twenty upright bars of five heights, bone and brass by turns: a store that keeps its columns apart. The top face stays clear |
| **OpenTelemetry gateway** | A box with a name that cannot be read | Three funnels on three corners of the lid, 0.42 m in radius at the mouth: traces, logs and metrics come in. The fourth corner and the middle stay clear, because the telemetry wire is held and leaves there |
| **Grafana** | A blank lit screen | The screen under a hood, in a deep frame, with a rising line in oxide and five bars in teal on both faces. The housing's front slopes like a desk and has three brass knobs |
| **Arcane agent** | A plain box | Three shallow trays, one on another, each its own project, with a brass `handwheel` on the front that works all three, 0.30 m in radius. At 0.50 m its 20 sides show. The lid stays level and bare on the side where the proxy stands |
| **Docker socket proxy** | A box with a knob | One round socket behind a thick rim, with a flap beside it that opens one way. Nothing else: it is 87 pixels at most |
| **PostgreSQL** | Three discs and a cap | Below |
| **Menagerie pod** | A plain box | A small crane on the lid: a post, a jib 2.2 m long with its counterweight, and a hook that holds a crate of 0.5 m. It is the crane on the deck, at work in small |
| **Docker agent project** | A plain box | An open frame of four posts with a roof, and in it an Arcane agent and a socket proxy, smaller, side by side under one strap. That is what the project is |

**PostgreSQL**, on leg 03, in 44 sides. It should look as if it holds more than anything else on the Rig, and never moves.

**The tank stands level and the girder slopes at 24.9 degrees**, so at today's height its uphill edge is 0.7 m inside the beam. The solid girder hid that. An open one does not. It cannot simply be raised either. The container on the crane's hook hangs over it, 1.6 m clear while the Rig stands. When the Rig walks, leg 03's swing lifts the tank toward it, and today's tank goes into it by 7 cm for a moment. So **the discs are shallower and the tank gets lower**: its top disc's upper face comes down from 4.16 m to 4.02, and the top of the whole from 4.90 to 4.30. That left about 7 cm in the swing when a foot lifted 4.2 m, and leaves 0.2 m or more at 2.4. It stands on a cradle that takes up the slope. This is an exception to what a body keeps.

Heights are above the pod's own origin, as today.

| Item | Figures |
|---|---|
| Cradle | Two iron cheeks, 0.2 m thick, standing on the girder's top flange 0.8 m to each side of its middle and running 1.8 m up and down the slope. Their tops are level at 1.05 m, so they are wedges: about 0.3 m high at the uphill end and 1.9 at the other |
| Plate | Round, iron, 2.25 m in radius, from 1.05 to 1.25 m. It clears the girder by 6 cm at its uphill edge |
| Three discs, teal, bone and teal | 2.0 m in radius and 0.82 high, their middles at 1.66, 2.635 and 3.61 m. Round the top and bottom of each a lip, 0.08 m high and standing out 0.03, that slopes back to the wall. A ledge there draws a second line 2 pixels from the first |
| Two iron necks between them | 1.75 m in radius, 0.155 high |
| Four iron tie rods | 0.07 m in radius, 2.12 m from the middle, at the four corners between up-slope and across it, from the plate up to 3.96 m, where each goes through a lug on the top disc's lip, 0.2 m wide and 0.06 thick. A nut on each, 0.12 m across and 0.04 high, so its top is at 4.06 and nothing at the rim is higher |
| Ladder, across the slope, on the side leg 03's own camera stands on, which is `+x` in the pod's frame | Two rails 0.55 m apart from the plate to the top, seven rungs. It stands between two of the rods, on the 0.22 m of plate outside the lips |
| Cover on the top disc | 0.6 m in radius and 0.28 high, 24 sides, eight flat bolts. It is the top of the tank, as the cap is now |
| Relief valve, brass, beside the cover | 0.28 m high, no higher than the cover |

How ClickHouse and PostgreSQL differ matters, since both are stacked discs: one has bars all round it and a clear top, the other rods, a ladder and a valve.

## The rest

| Part | Bare today | The body it gets |
|---|---|---|
| **Keel** | Plain courses and boxes with eight-sided pipes | The same shapes. A row of flat bolts along the oxide course, one every 2.2 m. Two hatches on each long side of the box, clear of `WYRD`. The two pipes under it get 16 sides, three clips each and capped ends. No more: see the line drawing of it on the telemetry wire. The keel, the trunk and the vault each have a simple shadow |
| **NATS trunk** | A pipe of 12 sides, one paint, no joints | 16 sides, and the 240 lengths it has. Five flanged joints, one between each two legs, each two rings of 18 sides with six flat bolts. The saddles' straps get 18 sides, and a lug with a bolt on each side. The run of the pipe does not move at all, and no joint or lug comes within 0.3 m of a point in the table below |
| **OpenBao vault** | A brass ball with a knob | The ball at 44 by 30, with four thin seams from pole to pole and a plate round the lower pole. The plug at the front becomes a vault door: a ring with eight bolts, three spokes and a hub, 1.2 m in radius. The credentials wire leaves from the hub's middle. The ring round the ball gets a bolt over each support |
| **Owner marks** | A strip with three words, 35 pixels wide in paint, that cannot be read | The words go. Three stencilled signs in bone on an iron board, 9 by 1.2 m, on the face of the lower hull where the strip is: a ring for Ansible, a triangle for Arcane and a square for Menagerie. Each is 0.8 m, which is 15 pixels at the legs stop. They are plain shapes and nobody's logo |

**The owner marks' words change with them.** The plate has to say which sign is which, and two of its lines no longer fit one board. They are in `design/copy/copy.yml`, under `plates`, `owner-marks`, and `scripts/copy-to-collections.mjs` writes `src/content/rig/parts.yml` from it. That file is generated and not edited. They are:

| Line | Words |
|---|---|
| `sentence` | "Three stencilled signs for who owns what runs: a ring for Ansible, a triangle for Arcane, a square for Menagerie." |
| `carried_by` | "Stencilled on a board under the keel." |

The words and the signs changed in one pull request, piece 09's, so that neither was wrong in between.

**Three parts are darker from far off than they were, and that is meant.** The owner marks are three signs on iron where there was a bone strip, leg 04's girder has painted bays where it was bare bone, and the Deck pod has trumpets where it had a pale dish. None of them carried a light that is gone.

## What must not move

Besides what `finish-rules.md` keeps for every part:

**Where a cable or its bracket touches this level.** Each point is in the body's own frame, or the named joint's. The surface there stays where it is.

| Body | Point | What is there |
|---|---|---|
| Leg 01, joint `knee` | (1.8, 1.5, 0) | The ingress wire's bracket, on the rim of the cap's face |
| Leg 01, joint `knee` | (-1.8, 1.208, -0.886) | The credentials wire's bracket, on the rim of the other cap's face |
| Leg 01, joint `foot` | (3.928, 0.7, 2.662) | The ingress wire's bracket, on the top of a toe at its outer corner. So the toes keep their size, place and height, 0.7 m, and no tread bar is at that corner on leg 01 |
| Caddy gate | (0, 2.2, 0) and (-0.838, 2.5, -0.35) | The ingress wire in the opening, and its bracket on the lintel's front |
| Pocket ID | (0, 1.87, 0) | The end of the ingress wire's lead, over the middle of the lid |
| Wyrwood controller, Wyrwood agent | (0, 1.98, 0) and (0, 2.075, 0) | The credentials wire. The collar's top is there |
| Trowel pod | (0, 2.2, 0) and (1.35, 0.105, -0.458) | The events wire on the post, and its bracket on the edge of the pod's own bracket |
| NATS | (0.6, 2.1, -0.4) | The events wire at the nozzle |
| ClickHouse | (0.375, 3.05, -0.375), and brackets at (0.33, 3.052, -1.448), (-1.196, 3.052, -0.877) and (0.934, 3.052, 1.154) | Two wires and three brackets, all on the top face. So its cap stays within 0.44 m of the middle |
| OpenTelemetry gateway | (0, 1.87, 0.15) and (-0.84, 1.783, 1.063) | The telemetry wire, and its bracket at a corner of the lid |
| NATS trunk | (4, 0.1, -8.8), (17.27, 0.12, -2.53) and (17.03, 0.173, -2.919) | Two wires' ends in the pipe's wall, and a bracket of the model exchanges wire on it. With 16 sides in place of 12 the pipe's flats move by a few millimetres, so turn the pipe's section until the bracket's point is on its surface |
| OpenBao vault | (0, 0, 3.5) | The credentials wire at the hub |

**Names the checks use.** Leg: `hip`, `thigh`, `knee`, `foot`, `shin-plate`. Keel: `underside`, and the ledges. Vault: `sphere`, `ring`, `support-1` to `support-4`, `seat-1` to `seat-4`. Trunk: `trunk`, and every `saddle-`.

**The trunk stays 0.2 m clear of every leg.** The hip stub, the ram and the lower flange are the closest. Where one comes nearer, it gives way and the pipe does not.

**The proxy sits on the Arcane agent's lid**, 0.6 m from the middle. The lid's top stays at its height.

## The two stand-ins on a phone stay

`frames.standins.json` lists the Menagerie pod and the Docker agent project. On a phone each is shown by its leg's marker. Their bodies cannot change that. At the phone's legs stop the cabins on the rack and the bench deck stand between the camera and both pods, at every height up to 8 m above their brackets. Those are drawn as lines there, so the eye sees the pods through them, but a line-drawn part still covers what is behind it, by the scene's own rule. It would take another camera or another rule, and this epic changes neither. The list stays as it is, with this as its reason.

## Order of building, in piece 03

It starts when `src/scene/shapes.js` has merged.

1. The leg's function, on leg 03, with the drums and the girder first. Look at leg 03's own view before going on.
2. The tank and its cradle.
3. The foot, on all five legs, and the host agent on it.

## What would make this wrong

- A leg that is busier than its pods.
- Bolts everywhere. They stand where two things are joined, and nowhere else.
- Two pods on one leg that could be taken for each other in black.
- A line on the telemetry wire's picture that was not there and means nothing.
