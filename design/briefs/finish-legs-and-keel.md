---
level: legs-and-keel
allowances:
  leg-01-infra: 4400
  leg-02-worker: 4600
  leg-03-postgres: 4400
  leg-04-menagerie: 4400
  leg-05-workstation: 4400
  feet: 4500
  keel: 2400
  nats-trunk: 7200
  openbao-vault: 6600
  owner-marks: 300
  xolotl: 26148
  swarm-manager: 900
  caddy-gate: 900
  pocket-id: 900
  wyrwood-controller: 1000
  actions-runner: 1100
  nats: 1700
  trowel-pod: 1200
  deck-pod: 1200
  seek-pod: 1200
  clickhouse: 1600
  otel-gateway: 1000
  grafana: 800
  arcane-agent: 1200
  docker-socket-proxy: 300
  postgresql: 1600
  wyrwood-agent: 1500
  menagerie-pod: 1000
  docker-agent-project: 900
---

# Finish brief: legs and keel

You are finishing level 01: the five legs with their feet, the eighteen pods, the keel, the NATS trunk, the OpenBao vault and the owner marks. `design/briefs/finish-rules.md` says what finished means. This says what each part becomes. Xolotl is finished and is not touched.

Piece 03 builds leg 03, its tank, the host agent and the foot. Piece 09 builds the rest, after the operator has seen piece 03's.

Two drawings go with this. They fix the outlines and what stands where, and not the finished detail:

- [Leg 03 from the side, with the girder, the bevel and the foot](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-leg-03.png)
- [The eighteen pods, by outline](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-pods.png)

## What the level is for

Five legs, five kinds of host. A visitor meets the legs first and from below, and should see at once that this machine could walk. Then they open a leg and find what runs there. So the leg is quiet, large and mechanical, and the pods are where the detail is. If a leg draws the eye more than its pods do, take something off the leg.

## Where each part is seen

Measured on the scene at `b23a6c6`. A size is the side of a square with the area of the box round the part, in pixels.

| Part | Nearest painted view, desk | Nearest view of any kind, desk | Painted on a phone, at most |
|---|---|---|---|
| Legs 01 to 05 | Its own view: 970, 1,290, 1,162, 1,138, 1,142 | The same | 309 |
| Feet | Leg 03's view, 285 | The same | 72 |
| Pods on leg 02 | Leg 02's view: Grafana 408, Deck 394, Seek 390, Arcane agent 390, ClickHouse 387, Trowel 340, NATS 333, OpenTelemetry gateway 301, the proxy 87 | The same | 149, the Trowel pod on the events wire |
| PostgreSQL | Leg 03's view, 378 | The same | 54 |
| Pods on leg 01 | Leg 01's view: Swarm manager 252, Wyrwood controller 210, Caddy gate 205, Actions runner 193, Pocket ID 189 | The same | 62 |
| Pods on leg 05 | Leg 05's view: Menagerie 283, Docker agent project 257 | The same | None |
| Wyrwood agent | Leg 03's view, 132 | The same | 84 |
| Keel | The legs stop, 292 | The telemetry wire, 882, in line | 233 |
| NATS trunk | The events wire, 575 | The telemetry wire, 843, in line | 408 |
| OpenBao vault | The credentials wire, 205 | The telemetry wire, 317, in line | 122 |
| Owner marks | The legs stop, 35 | The cabins stop, 80, in line | 25 |

Three things follow:

- **The legs are the only large painted parts here.** The check on bare faces can fail on them alone, and on the trunk.
- **The keel is never large in paint.** It fills the telemetry wire's picture, but in line drawing. It needs clean edges and very little on it.
- **A phone never shows this level large in paint.** Finish it for the desk.

## The leg

The same function builds all five, with the role's paint and its device. Piece 03 writes it and turns it on for leg 03. The other four go on calling the proof's until piece 09.

Lengths, angles, joints and the way it walks stay as they are: 14.5 m from hip to knee, 27 m from knee to ankle, drums 2.5 m in radius. Leg 05 is the same leg at 0.78 across.

**Bare today:** the girder's side is one flat face of 14.5 by 2.7 m, with one stripe. The knee is a flat disc on a flat disc. The hip stub is a box that ends in the air in the leg's own view. The shin is four flat faces.

| Item | Body | Figures |
|---|---|---|
| Hip stub | A cast bracket from the hip drum into the hull, with a flange at its end. In the leg's own view the hull is only line and the end shows through it, so it has to look like an end and not like a cut | As long and as high as now, 4.6 by 2 m, because the hull is above it and the trunk below. Flange 3.0 by 2.0 by 0.3 m, with eight bolts on its far face. The body narrows from 2.8 m wide at the flange to 2.3 at the drum. Two ribs along each side |
| Girder | Two flange plates with a web set back between them. Six ribs on each side make seven bays. **The bays are the role's paint and the flanges and ribs are bone.** One row of bolts on each flange, seen from the side | Outside 2.3 by 2.7 m, as now. Flanges 0.37 m thick. Web 0.4 m in from the flanges' edges. Ribs 0.2 m thick, 1.8 m apart. Bolts 0.11 m, one every 1.3 m |
| Ram | A barrel, a thinner rod with a collar where it enters, and a clevis with its pin at each end, made fast to the girder's lower flange | Barrel 0.31 m in radius and 5.4 m long, rod 0.16 m, clevises 0.6 by 1.1 m. 24 sides |
| Hip and knee | Turned drums, 64 sides. From the rim inward: a bevelled edge, one groove, eight bolts, the role's cap standing proud with a step in it, and a brass hub | Bolts on a circle of 1.9 m, 0.26 m across. Cap 1.5 m in radius with its face at 1.8 m from the middle, as now. Hub 0.5 m. The hip has no cap: its ends are iron with the bolts and the hub |
| Shin | An eight-sided tube, broad on four sides and narrow on the corners. Two splice collars below the plate. One pipe under a cover, on the side away from the plate | Broad faces as wide as now, 1.5 m at the ankle and 3.1 m at the knee across flats; corners cut by a sixth. Collars 0.36 m long at 17.2 and 21.2 m from the knee |
| Shin plate | The bone plate with the number and the role, bevelled, standing off the shin on five straps, and the block in the role's paint below it as a clamp with two bolts | Plate 2.9 by 10 m and 0.5 m thick, as now. The two painted words keep their size and place. They read at the legs stop, where the role's capitals are about 14 pixels tall |

**The device that tells one leg from the next.** Each is part of the girder or the knee, says something about the role, and joins nothing else:

| Leg | Role | Device |
|---|---|---|
| 01 | Core | The heaviest girder: its ribs stand in pairs, and a second plate 0.12 m thick runs under the lower flange between the ram's clevises, with its own bolts |
| 02 | Shared | The side panel it has now, with its rivets, in plain paint. The raised bracket rail for its two rows of pods, with a strut under each |
| 03 | Data | The tank's cradle: a saddle across the top flange and two straps round the girder |
| 04 | Provision | A pair of lifting eyes on the knee, 1.1 m across, and a jacking pad on the shin above the ankle |
| 05 | Workstation | A lighter girder: a round hole 0.9 m across in each of the five middle bays, lined and rimmed, with sky through it |

## The foot and the host agent

Both are one body on all five legs, so both change on all five when piece 03 merges.

**Foot.** *Bare today:* a seven-sided slab, a ball with visible facets, three plain blocks for toes, and a word bent over a corner. It becomes a round casting, 48 sides: a base 3.9 m in radius that steps in to 3.0 at a height of 1 m, a ring in the role's paint on it, and a ribbed gaiter of three steps up to the ankle in place of the ball. Twelve bolts round the base. Each toe is a block on a brass pin with three tread bars across its top. Leg 05's is at 0.78, as now. **The words `ANSIBLE` and `MENAGERIE` go.** They are cut by the slab's edges and never read.

**Wyrwood agent.** *Bare today:* the plain default pod. It becomes a bone cabinet, 2.3 m square as now and 1.7 high under an iron lid, with two round sockets side by side on its front, one leaf green and one lit. They are the two things it gives a cabin: the Vault socket and the SSH agent's. Two roots leave a low collar in the middle of the lid, go over its edge and grip the cabinet's sides. The credentials wire ends on the collar.

## The pods

A housing on a bracket is the same everywhere: a dark plinth set in, a body with bevelled corners, a lid that overhangs. On the body: a `hatch`, a `louvre`, and the lit windows where they are today, each in a dark frame. **What stands on the housing, or is cut from it, is the service.** `docs/concepts/legs-and-keel.yml` gives the shapes for five kinds and "a plain housing otherwise". These keep to that: the plain ones are still housings, and each has one thing of its own.

**No pod carries its painted name.** Leg 02's have one today, and `OpenTelemetry gateway` cannot be read at any size. The callouts name them. The small brass tabs and the loose hose on leg 02's pods go as well: they are on every pod and mean nothing on any.

Heights are above the bracket, in metres, after each pod's own scale.

| Pod | Bare or wrong today | The body it gets |
|---|---|---|
| **Swarm manager** | A plain box | Six small housings in two rows on the lid, 0.55 m each, alike. One stands on a step above the rest, in mustard with a lit window: the manager |
| **Caddy gate** | Two posts and a beam | A gate that stands open. Posts with a foot and a head, a lintel under a sloped hood, a lamp on it, and two leaves slid back outside the posts. The opening stays as large and as lit as it is, because the ingress wire goes through it |
| **Pocket ID** | A plain box | A padlock. A shackle 0.95 m high stands along the lid's back edge, clear of its middle, and a round keyway is on the front in place of one window |
| **Wyrwood controller** | A plain box | Four roots leave a collar in the middle of the lid, thicken over its corners and grip the housing down to the plinth. The host agents have two, this has four |
| **Actions runner** | A plain box | An engine. A flywheel with five spokes, 0.82 m in radius, on the side away from the leg, and an exhaust stack with a cap at the back of the lid, 1.7 m high |
| **NATS** | A drum with three bands, smooth and bare | The same drum in a cradle, with dished ends and a round manhole in the outer one. The bands meet at a brass lug on top with a bolt. A short nozzle where the events wire leaves |
| **Trowel pod** | A twelve-sided cone for a dish, drawn over with vents | A real dish: a shell with depth, a rolled rim, 40 sides. Three struts hold a brass feed horn before it. A yoke on a post, turned as it is now |
| **Deck pod** | A dish, like the Trowel pod's beside it | Not a dish: the concept gives that shape to the Trowel pod alone. Two trumpets on a post, back to back along the leg, 0.75 m in radius at the mouth. It carries what is said in both directions |
| **Seek pod** | A ten-sided lamp | A searchlight: a drum of 40 sides in a yoke on a turntable, a lens with a rim and three bars, a small vent on top |
| **ClickHouse** | Three discs with vents drawn on | The three discs, with a step on each rim and a narrow neck between them. Round the outside stand twenty upright bars of five heights, bone and brass by turns: a store that keeps its columns apart. The top face stays clear |
| **OpenTelemetry gateway** | A box with a name that cannot be read | Three funnels on three corners of the lid, 0.42 m in radius at the mouth: traces, logs and metrics come in. The fourth corner and the middle stay clear, because the telemetry wire is held and leaves there |
| **Grafana** | A blank lit screen | The screen under a hood, in a deep frame, with a rising line in oxide and five bars in teal on both faces. The housing's front slopes like a desk and has three brass knobs |
| **Arcane agent** | A plain box | Three shallow trays, one on another, each its own project, with a brass handwheel on the front that works all three. The lid stays level and bare on the side where the proxy stands |
| **Docker socket proxy** | A box with a knob | One round socket behind a thick rim, with a flap beside it that opens one way. Nothing else: it is 87 pixels at most |
| **PostgreSQL** | Three discs and a cap | Below |
| **Menagerie pod** | A plain box | A small crane on the lid: a post, a jib 2.2 m long with its counterweight, and a hook that holds a crate of 0.5 m. It is the crane on the deck, at work in small |
| **Docker agent project** | A plain box | An open frame of four posts with a roof, and in it an Arcane agent and a socket proxy, smaller, side by side under one strap. That is what the project is |

**PostgreSQL**, on leg 03. Three discs in teal, bone and teal, 2.0 m in radius and 56 sides. Each has a step 0.08 m deep round its top and bottom rim, and between them is an iron neck 1.75 m in radius and 0.25 high. Four iron tie rods run from the cradle to the top disc, evenly round it, each with a nut on top. A ladder goes up the side that faces the knee: two rails and nine rungs. On top, a bolted cover 0.6 m in radius with eight bolts, and beside it a brass relief valve 0.6 m high. It should look as if it holds more than anything else on the Rig, and never moves.

How ClickHouse and PostgreSQL differ matters, since both are stacked discs: one has bars all round it and a clear top, the other rods, a ladder and a valve.

## The rest

| Part | Bare today | The body it gets |
|---|---|---|
| **Keel** | Plain courses and boxes with eight-sided pipes | The same shapes, with bevelled edges on the hull's top course and the hanging box. A row of bolts along the oxide course, one every 2.2 m. Two hatches on each long side of the box, clear of `WYRD`. The two pipes under it get 16 sides, three clips each and capped ends. No more: see the line drawing of it on the telemetry wire |
| **NATS trunk** | A pipe of 12 sides, one paint, no joints | 16 sides and 160 lengths. Eight flanged joints, one between each two hips or saddles, each two rings with bolts. The saddles' straps get a lug and a bolt on each side. The run of the pipe does not move at all |
| **OpenBao vault** | A brass ball with a knob | The ball at 56 by 36, with four thin seams from pole to pole and a plate round the lower pole. The plug at the front becomes a vault door: a ring with eight bolts, three spokes and a hub, 1.2 m in radius. The credentials wire leaves from the hub's middle. The ring round the ball gets a bolt over each support |
| **Owner marks** | A strip with three words, 35 pixels wide in paint, that cannot be read | The words go. Three stencilled signs in bone on an iron board, 9 by 1.2 m, on the face of the lower hull where the strip is: a ring for Ansible, a triangle for Arcane and a square for Menagerie. Each is 0.8 m, which is 15 pixels at the legs stop. They are plain shapes and nobody's logo |

The owner marks' plate then has to say which sign is which. That is a change to its sentence in `src/content/rig/parts.yml`, which no piece here writes. Proposed, for the orchestrator to place: "Three signs stencilled on the hull for its owners: a ring for Ansible, a triangle for Arcane, a square for Menagerie." Piece 09 does not merge the signs before the sentence has.

## What must not move

Besides what `finish-rules.md` keeps for every part:

**Where a cable or its bracket touches this level.** Each point is in the body's own frame, or the named joint's. The surface there stays where it is.

| Body | Point | What is there |
|---|---|---|
| Leg 01, joint `knee` | (1.8, 1.5, 0) | The ingress wire's bracket, on the rim of the cap's face |
| Leg 01, joint `knee` | (-1.8, 1.208, -0.886) | The credentials wire's bracket, on the rim of the other cap's face |
| Leg 01, joint `foot` | (3.928, 0.7, 2.662) | The ingress wire's bracket, on the top of a toe at its outer corner. So the toes keep their size, place and height, 0.7 m, and no tread bar or bevel is at that corner on leg 01 |
| Caddy gate | (0, 2.2, 0) and (-0.838, 2.5, -0.35) | The ingress wire in the opening, and its bracket on the lintel's front |
| Pocket ID | (0, 1.87, 0) | The end of the ingress wire's lead, over the middle of the lid |
| Wyrwood controller, Wyrwood agent | (0, 1.98, 0) and (0, 2.075, 0) | The credentials wire. The collar's top is there |
| Trowel pod | (0, 2.2, 0) and (1.35, 0.105, -0.458) | The events wire on the post, and its bracket on the edge of the pod's own bracket |
| NATS | (0.6, 2.1, -0.4) | The events wire at the nozzle |
| ClickHouse | (0.375, 3.05, -0.375), and brackets at (0.33, 3.052, -1.448), (-1.196, 3.052, -0.877) and (0.934, 3.052, 1.154) | Two wires and three brackets, all on the top face. So its cap stays within 0.44 m of the middle |
| OpenTelemetry gateway | (0, 1.87, 0.15) and (-0.84, 1.783, 1.063) | The telemetry wire, and its bracket at a corner of the lid |
| NATS trunk | (4, 0.1, -8.8) and (17.27, 0.12, -2.53) | Two wires' ends in the pipe's wall |
| OpenBao vault | (0, 0, 3.5) | The credentials wire at the hub |

**Names the checks use.** Leg: `hip`, `thigh`, `knee`, `foot`, `shin-plate`. Keel: `underside`, and the ledges. Vault: `sphere`, `ring`, `support-1` to `support-4`, `seat-1` to `seat-4`. Trunk: `trunk`, and every `saddle-`.

**The trunk stays 0.2 m clear of every leg.** The hip stub, the ram and the lower flange are the closest. Where one comes nearer, it gives way and the pipe does not.

**The proxy sits on the Arcane agent's lid**, 0.6 m from the middle. The lid's top stays at its height.

## The two stand-ins on a phone stay

`frames.standins.json` lists the Menagerie pod and the Docker agent project. On a phone each is shown by its leg's marker. Their bodies cannot change that. At the phone's legs stop the cabins on the rack and the bench deck stand between the camera and both pods, at every height up to 8 m above their brackets. Those are drawn as lines there, so the eye sees the pods through them, but a line-drawn part still covers what is behind it, by the scene's own rule. It would take another camera or another rule, and this epic changes neither. The list stays as it is, with this as its reason.

## Order of building, in piece 03

1. `src/scene/shapes.js`, on its own.
2. The leg's function, on leg 03, with the drums and the girder first. Look at leg 03's own view before going on.
3. The foot, on all five legs.
4. The tank and its cradle.
5. The host agent.

## What would make this wrong

- A leg that is busier than its pods.
- Bolts everywhere. They stand where two things are joined, and nowhere else.
- Two pods on one leg that could be taken for each other in black.
- A line on the telemetry wire's picture that was not there and means nothing.
