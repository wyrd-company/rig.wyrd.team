# Brief: a plate for every part

> This brief is done. Its names for what a cabin carries, Caddy door and Trowel dish among them, no longer hold: the workspace container's parts and names are in `design/copy/workspace-container.yml` and `docs/concepts/cabins.yml`.

You are writing the words for every part of a website's central object, a machine called the Rig, to a voice and a pattern that are already set. The site is a tour of how Wyrd Company develops software. The result comes back to the design lead, who checks it. Do the work yourself; do not hand parts of it to other agents.

## The goal

`design/copy/copy.yml` holds a plate for every part of the Rig, under the names the design now uses, each sentence resting on a named passage of the foundation notes. From that file the site's part pages and the scene's labels are generated, so it becomes the site's list of parts.

The first round of copy set the voice and wrote one of each kind of surface, including sixteen plates. It was accepted. Its notes found name collisions in the design, which are now decided, and claims the foundation notes do not support, which are now removed from the design.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `design/copy/voice.md` | The voice and the patterns. They hold. |
| `design/copy/copy.yml` | The words so far, and the shape of each entry. |
| `docs/concepts/the-rig.yml`, `naming` and `plate` | How a part is named, and what a plate holds. |
| The five other files in `docs/concepts/` | Every part and where it sits. |
| `docs/foundation/README.md` and the six notes beside it | The only source of facts. |
| `DESIGN.md`, "Voice & Content Strategy" and "Layout" | The rules the voice guide became, and what a phone shows. |
| `design/README.md`, "Answers to the specialists" | The design lead's answers to the first round's six questions. |

## What is fixed

- **The voice and the patterns** in `design/copy/voice.md`, and every rule under "What is fixed" in `design/briefs/copy.md`.
- **The names.** These changed, and every surface uses the new form:

  | Was | Is |
  |---|---|
  | The deck | Overlay deck |
  | Rack (level 02) | Cabin rack |
  | Rack (level 03) | Tool rack |
  | The vault | OpenBao vault |
  | Edge gate | Caddy gate |
  | Cabin door | Caddy door |
  | Trowel (leg 02) | Trowel pod |
  | Trowel (cabin), Workspace Trowel | Trowel dish |
  | Deck service, Seek service | Deck pod, Seek pod |
  | `deck` horn, `seek` light | Deck horn, Seek light |
  | Menagerie (leg 05) | Menagerie pod |

  The concept slugs changed with them: `openbao-vault`, `caddy-gate`, `caddy-door`, `overlay-deck`, `cabin-rack`, `tool-rack`.
- **The answers** to the first round's questions. Level 01's seven callouts are the five legs, the OpenBao vault and Xolotl. Level 03's are the five tool racks, Boat and Beholder. A plate's Source row is the repository at its short revision and the foundation note, with the survey date on one line beneath. The lede and the "What it is" row keep the jobs you gave them. Review's actor is "Independent reviewer". Merge's actor is "Whoever holds merge authority". The night walk has no caption.
- **The telemetry wire starts at the OpenTelemetry gateway.** It has three steps: the gateway, ClickHouse, the loose end.

## What is yours to decide

The slug of each part not yet in `copy.yml`, in kebab-case from its name. How a plate reads for a part the notes say little about. Where a group of small parts, such as the Features in one group, is better served by one plate each or by one plate for the group; say which you chose and why.

## What to deliver

**`design/copy/copy.yml`, extended and renamed.** Keep its shape.

1. Apply the names above to every existing entry.
2. Rewrite the telemetry wire to three steps.
3. Add a plate for every part named in the four level concepts and for the four horizon lights. Where a concept names several things in one property, each is a part: every pod on a leg, every Feature in a cabin, every crate, every key, every hoist, every tool on a rack, every `gh` extension, every landing, every lantern for a skill the notes name, every pennant. Each plate has `kicker`, `name`, `sentence`, `what_it_is`, `carried_by`, `wired_to` and `source`, within the first round's limits.
4. Add `sentence_short` to each of the four levels and five landings: the same statement in 16 words at most, for a phone.
5. Add `level` and `kind` to every plate, where `kind` is one of `leg`, `pod`, `landmark`, `structure`, `module`, `crate`, `key`, `hoist`, `rack`, `tool`, `extension`, `landing`, `lantern`, `pennant`, `light`.

**`design/copy/notes.md`, replaced:** the parts you found and their count by level; the parts the notes say too little about to fill a row, with the row left out and the part listed; any fact in the concepts the notes do not support; and questions.

**Your reply,** in this shape: the count of plates by level; the parts with a row left out; the facts in the concepts you could not source; your questions.

Write only under `design/copy/`. Commit only if whoever dispatched you says to.

## What it is checked against

- Every part in the concepts has a plate, and no plate names a part the concepts do not.
- A script reads every `source` and confirms the note and heading exist, and every limit is counted.
- A sample of one plate in five is read beside its source passage, and says no more than the passage does.
- One name per thing across the whole file, in the forms above.
- Plates of one kind read as one family.

## When to stop and come back

- A part cannot be given a truthful "What it is" from the notes. Leave the row out, list the part, and continue.
- The concepts and the notes disagree about where a thing runs or what it connects to. Follow the notes, record the conflict in `notes.md`, and continue.
