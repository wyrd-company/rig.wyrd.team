# Draft issue: the Rig holds together

To be raised on `wyrd-company/rig.wyrd.team` when the epic starts.

## What is wanted, and why

The first milestone assembled the Rig from the parts list: 173 parts, six wires, ten stops up the climb. The operator climbed it and said: "I think overall it works, it just needs polish." It works because it shows what the company has built, "something impressive, but also a bit rube-goldberg". What spoils it is where the machine could not have been built as drawn: a ladder that passes through a floor, a rail with its gap in the wrong place, a support that stops short of what it holds, a cable that defies gravity. Seen close, each one makes the Rig look "slapped together", and a visitor stops believing the machine.

The Rig should read as a machine someone could have built, and the camera should move round it at a pace a visitor can follow.

## The operator's critique, point by point

Each point is closed when the operator sees it closed on a live build.

**Cabins**

- The plate beside the cabin floats, and attaches only when the cabin opens.
- Two cables hang in the air against gravity, and it is not clear why they are there.
- The satellite dish and the gear on the side wall pass through each other.
- It is not clear the open wall on that side helps.

All four are closed by replacing the thing they are about. The operator approved a workspace container in its place on 2026-12-23, put together in twelve steps: `docs/features/the-workspace-opens.yml` says what it does and `design/briefs/cabin.md` how it is built. It has no plate, no dish and no open wall, and nothing hangs loose on it but the telemetry lead, which hangs by its own weight from its socket and says what it is.

**Legs and keel**

- The four supports do not reach the ring round the sphere.
- The pipe does not meet the leg's joint in a way that could work.

**Workbench**

- A rack's middle rung passes through Wyrwood's trunk.
- The Beholder's base passes through the handrail.
- The ring on the front of the Beholder's eye is flat, where it should look made.
- The racks' name plates point away from the visitor.
- The stop's angle looks away from what it is there to show.

**The landings**

- At Own the ladder passes through the floor of the platform.
- The handrail's posts pass through the platform's edge and all face one way.
- At Own the board blocks the way from both ladders.
- At Prove, Review and Merge the handrail has its gap where a person would least want one.
- At Review a yard passes through the space a person would stand in.

**Motion**

- Two moves are too fast: workbench to rigging, and legs to cabins.
- Going up the rigging, the camera ends too close.
- Interrupting a move sometimes snaps very fast.
- The operator asked for controls to try the pace.
- The operator asked how a visitor looks round, and was offered a bounded drag to turn on the desk.

**The wires**

- The Credentials cable's turn by the crane is awkward, and the wires look "like lines drawn over the image", not like something that connects things.

## What must stay true

- The look in `DESIGN.md`, and what the Rig is, as `docs/concepts/` describes it.
- The seven conditions of the first milestone, `docs/technical-designs/the-scene.yml`, `the-first-milestone`.
- Nothing the proof brought to the finish bar gets worse. For Xolotl that is measured against its accepted pictures. For the opened cabin it is not, since the container replaces it: the container is measured against its approved drawings, which `design/briefs/cabin.md` links.
- The scene draws nothing the parts list and the concepts do not hold. A platform for the Beholder or a hatch in a landing's floor belongs to its part, and is not a new part.
- No part is finished beyond what it has. This is not the finishing milestone.

## Done when

1. Each point above is closed, and the operator has seen it, in a view the inspection page reaches on a served build.
2. A check holds the Rig's solids apart and its joints together, with no declaration waiting.
3. The first milestone's seven conditions pass on the merged branch.
4. Xolotl is no worse than its accepted pictures, and the container's twelve steps are no worse than their approved drawings, in both frame sets.

## One scenario, from a visitor's side

A visitor on a desktop climbs the live Rig from the ground to the masthead. Until the live scene is mounted in the site's pages, this is the inspection page, which lists every view by name. Each move takes long enough to follow, and a long move takes longer than a short one. At the bench every rack faces them. At Own they can see how a person would climb onto the platform, where they would stand, and what would stop them falling. They drag to look round the platform, and the view turns a little and stops. They choose the credentials wire from the page's list, and a cable hangs from one fitting to the next, passing behind the crane where the crane is in front. Nothing on the way passes through anything else.

## Not part of this

Finishing any part, the live scene mounted in the site's pages, the phone's scroll-driven climb, the look of the pages, and publishing. Each is named in the plan with where it goes.
