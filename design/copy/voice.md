# Voice guide: the Rig

`rig.wyrd.team` speaks like an engineer's field manual for a real machine: plain, exact and dry. The reader is an engineer, inside Wyrd Company or outside it, who wants to know what has been assembled and how it fits together.

## Five rules

1. **Speak literally inside the Rig.** State what the machine carries and where its wires run. Never explain the Rig as a metaphor, and never narrate the interface inside stack copy.
   - *Kept:* "Leg 02 carries 7 named service pods, plus the Arcane agent and read-only Docker socket proxy."
   - *Broken:* "Leg 02 represents the shared services role where seven services live. Pick a wire and the Rig goes dark around it."

2. **Say no more than the survey holds.** Every claim rests on a named passage in `docs/foundation/`. Gaps stay visible as gaps; nothing is rounded up or smoothed over.
   - *Kept:* "The checked-in workspace collector has a local receiver and a `nop` exporter."
   - *Broken:* "Nothing to steal: the container holds no token. Workspaces run for months."

3. **Put the machine first, not the visitor.** Use third-person active sentences with concrete stack subjects across all descriptive surfaces. Save imperatives for controls and short hints, and drop "you".
   - *Kept:* "Edge Caddy reads workspace Docker labels across hosts and crosses the shared overlay into each cabin."
   - *Broken:* "Here you can see how your browser reaches the workspace you want to open."

4. **Let concrete nouns carry the dryness.** Avoid marketing adjectives, jokes and exclamation marks. A dog-headed gateway or a tree rooted in a brass vault is strange enough stated flatly.
   - *Kept:* "A brass sphere slung under the keel; OpenBao holds key-value secrets, issues certificates and signs via Transit."
   - *Broken:* "Our powerful, seamless secrets vault keeps your modern developer platform secure!"

5. **One name, one form, British spelling.** Every part keeps its single concept name across callouts, plates, wires and the manifest. Use sentence case, British spelling, no Oxford comma, device-neutral verbs and three-word controls at most.
   - *Kept:* "Select any part." / "The Dagu route requires a Pocket ID login and an edge authorisation policy."
   - *Broken:* "Click any part." / "The Dagu route requires a Pocket ID login and an edge authorization policy."

## Surface patterns

### Level sentence (32 words max)

Lead with both names on screen — the Rig's and the stack's (`01 Legs and keel · Hosts by role`) — then write one declarative sentence stating what the level holds, what builds or stocks it, and what connects it to the rest of the Rig.

> Core services run on hosts by role, joined by a keel carrying the NATS trunk, with OpenBao slung beneath for secrets, certificates and signing.

### Plate (sentence 26 words max; rows 16 words max)

Every plate uses the same skeleton and order so plates read as one family:

- **Kicker:** `<Level or kind> · <role on the Rig>` (`Level 01 · Figurehead`).
- **Name:** The part's one canonical name (`Xolotl`).
- **Sentence:** One Rig-literal sentence pairing the part's body with what it does in the stack.
- **What it is:** Pure stack specification, without Rig terms.
- **Carried by:** Where it sits on the Rig and which host, owner or installer puts it there.
- **Wired to:** Live connections, wires or downstream and upstream parts — or `No shared service; ...` when local.
- **Source:** The `docs/foundation/` note and heading, plus the survey date line.

### Wire and wire step (title 8 words; sentence 24; step title 4; step line 14)

- **Wire title:** A direct `How`, `What` or `Where` question in sentence case with no question mark (`How a browser reaches a workspace`).
- **Wire sentence:** One concrete sentence naming the mechanism or constraint along the route.
- **Step title:** The named part at that stop (`Caddy gate`, `Trowel pod`, `Loose end`).
- **Step line:** One tight clause naming the single action that happens at that stop.

## Words

| Use | Avoid |
| --- | --- |
| `select`, `open`, `close`, `filter` | `click`, `tap`, `explore`, `discover` |
| `carries`, `binds`, `publishes`, `queues` | `represents`, `symbolises`, `powers`, `enables` |
| `operator`, `agent`, `harness` | `user`, `AI assistant`, `bot` |
| `workspace`, `cabin`, `part`, `wire` | `environment`, `platform`, `ecosystem`, `solution` |
| `organisation`, `authorisation`, `catalogue`, `metres`, `look round` | `organization`, `authorization`, `catalog`, `meters`, `look around` |
| `not connected`, `nop exporter`, `outside the survey` | `coming soon`, `seamless`, `powerful`, `modern`, `unified`, `robust` |
| `2026-12-01`, `34 m`, numerals for counts | `Dec 1st`, `34m`, exclamation marks (`!`) |
