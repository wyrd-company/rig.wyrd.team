# 01 · The briefs

| | |
|---|---|
| Executor | Fable 5.2, the design lead |
| Complexity | high |
| Risk | normal |
| Depends on | none |
| May write | `docs/features/**`, `DESIGN.md`, `docs/technical-designs/the-scene.yml`, `docs/spikes/frame-time-on-the-laptop.yml`, `docs/risks/the-look-does-not-hold-in-real-time.yml`, `design/README.md` |

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`. This piece writes or revises the document each later piece is judged against, so that no later task carries design.

## Definition of Done

- `docs/features/the-landing-stops.yml` says what makes a landing a place a person could stand: how the rail and its posts follow the edge, where the rail opens, how a ladder comes through the floor, where the board stands, and what may not cross the space a person stands in. It says how a phone's tags stand beside the landing, and what the mast stop shows.
- `docs/features/the-bench-stop.yml` says which way the racks face, that no rack touches the trunk, where the Beholder stands and what its eye's ring is, and what the stop's camera shows. Its earlier acceptance of the trunk passing through a rack is withdrawn.
- `docs/features/joints-and-fittings.yml` is new. It says how the keel's supports and pipe meet what they hold, and where the closed cabin's plate, plugs, dish and gear are and why.
- `docs/features/a-traced-wire.yml` is new. It says what makes a traced wire read as a cable: how it hangs in open air, how it ends, what it passes behind, and its width with distance. It carries or points to a picture of what is wanted and of what is not.
- `docs/features/moving-between-places.yml` is new. It says how a flight's time follows its distance, between a shortest time of 0.9 s and a longest of 1.8 s as starting values that the operator then sets, and what happens when a move is interrupted or retraced. It also says how a drag turns the view on the desk: round what, through what arc, and what it does at the arc's end.
- `DESIGN.md` says that what carries a focused thing is drawn one step stronger than the rest of the unfocused Rig, and that an unfocused body's shadow is unfocused too. Its motion section points to the feature document for a flight's time. Its marker rule says a part's edge marker takes the dot's paint, where it now says solid.
- `docs/technical-designs/the-scene.yml` says, as outcomes and not as code, what a level can declare: two bodies that must not touch, two that must meet, a named piece of one body against another piece of the same body, and a space that nothing may enter. It gives the tolerance for separation and for contact at a joint, and names the poses the check runs at: the assembled Rig at rest and each of the cabin's five steps.
- The same section holds the inventory: every physical point of the critique in `issue.md`, each marked as checked or as judged by eye. A checked case names what is held against what, down to the piece or the space: a landing's posts against its floor's edge, a ladder against a floor apart from its opening, both ladders' arrivals at Own against the board, the space a person stands in at Review, a rack against the trunk, the Beholder's base against the rail, the vault's supports against its ring, the pipe against the leg's joint, the dish against the gear at every step. A point judged by eye says who judges it and from which picture: where a rail's gap is, which way a post faces, whether the plate and the plugs tell why they are there.
- The technical design's 250 draw-call planning figure is replaced by the reading on the built scene.
- The Radeon 610M's reading on the built scene is recorded in `docs/spikes/frame-time-on-the-laptop.yml`, and the risk in `docs/risks/the-look-does-not-hold-in-real-time.yml` is rated again from it.
- Every rule says what it guarantees and what happens where it cannot be met.
- Judged by GPT-6.2 Sol: an executor could build each later piece from its document without asking what was meant.
- Judged by the design lead before it merges: each sentence that describes the normal case has been read beside what is built today, and changes nothing it does not mean to.

## Constraints

- No new part. A hatch, a platform or a flange belongs to the part it is on.
- What the Rig is, in `docs/concepts/`, is not changed.
- The operator's reference photographs are not committed. Each document says in words what its photograph shows.
- Documents only: no code and no tests.
- The site is public: no internal address, path or name of a person in any document.

## Artifact Impact

Three new feature documents, two revised, and the design and technical design in the places named above. `design/README.md` points to this epic.

## Context

Read first:

- `design/epics/the-rig-holds-together/issue.md`: the operator's critique, point by point.
- `docs/features/the-landing-stops.yml` and `docs/features/the-bench-stop.yml`: the two feature documents that exist, and their form.
- `DESIGN.md`, "Motion & Micro-interaction", and the marker rule under "Components", which is the model for a rule that says what happens where it cannot be met.

Background:

- The pull requests of the first epic's wires piece and its fix piece for tags and markers: what each review round turned on.

## Coordination

Alone, first. Every other piece waits for it, directly or through another.

## Review

GPT-6.2 Sol at `xhigh`, as a design review. The operator is shown the three choices that are theirs, each with the design lead's recommendation: the racks all facing one side, the cabin's open wall kept with its clipping fixed, and the arc a drag may turn through. Each answer is recorded in its feature document, which is what pieces 04, 05b and 09 wait for: none of them starts on a recommendation.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A choice is the operator's and has no answer yet | That choice, written as the recommendation and marked as waiting. This piece can merge so; the piece that needs the answer does not start until a later change records it | Every other document |
| A rule cannot be written without building something to see it | The rule, with what would have to be tried | The rest; name the piece that should try it |
