# Brief: the Rig's voice and words

You are writing the voice of a website and the words for a defined set of its surfaces. The site is a tour of how Wyrd Company develops software, shown as one machine called the Rig. The result comes back to the design lead, who reviews it and combines it with two other pieces of work. Do the work yourself; do not hand parts of it to other agents.

## The goal

Settle how the site speaks, by writing it: a short voice guide, and the finished words for the surfaces listed below. They are the pattern the rest of the site's text is then written to, so each kind of surface needs to be right once.

A storyboard of the Rig exists with working text written by its designer. The operator chose the storyboard and has not approved its words.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/foundation/README.md` and the six notes beside it | The stack. This is the only source of facts. |
| `docs/concepts/the-rig.yml`, then the five other files in `docs/concepts/` | What the Rig is and the name of every part. Each part of the stack has one place on the Rig; these say where. |
| `DESIGN.md`, "Voice & Content Strategy" and "Components" | What is already fixed about the voice, and the shape of a callout, a plate and a route panel. |
| `public/storyboards/i/` (not committed; also served by the local development server at `/storyboards/i/`) | The storyboard: the stills in `stills/` show where words sit and how much room they have. |
| `design/rig-storyboard-source/stage.js` | Every string in the storyboard, in one file: level titles and sentences, callouts, wire panels and one plate. This is the text you are replacing. |

If your harness has the skill `standards`, read its Interface reference, sections "Names and navigation" and "Forms, errors and copy": the words are held to them.

## What is fixed

- **Facts come from the foundation notes and nowhere else.** Every sentence you write is traceable to a passage there, and each entry you deliver names that passage. Where the notes are silent, the site is silent.
- **Names come from the concepts.** One name for each thing, the same everywhere. A level carries both its names, the Rig's and the stack's. When you think a name is wrong, say so in your notes and keep using it.
- **The Rig is literal.** The site says "leg 02 carries seven pods". It never says the leg represents a host, and never explains the machine as a metaphor.
- **The reader** is an engineer, inside the company or outside it, who wants to know what Wyrd has assembled and how it fits together.
- **The form:** British spelling, as in the foundation notes; sentence case; a control is a verb and its object in three words at most; no exclamation marks.
- **A gap is stated as a gap.** The workspace telemetry collector exports to nowhere, and the site says so.

## What is yours to decide

The tone inside "plain, exact and dry": how dry, how much wit, and where the strangeness of the names is allowed to show. Whether the site addresses the visitor as "you". Sentence rhythm. How a wire's question is asked. How a landing on the mast speaks about who acts there. The pattern of a plate. What the arrival says in its one sentence. What the site says when it cannot draw the Rig.

## What to deliver

Three files under `design/copy/`.

**`voice.md`**, one page: the voice as three to five rules, each with a pair of lines from this site's own material showing the rule kept and broken; the pattern of a plate, of a wire's step and of a level's sentence; and a short list of words the site uses and words it avoids.

**`copy.yml`**, the words, keyed by the slugs in `docs/concepts/`. Every entry carries a `source` naming the foundation note and heading it rests on. Write these surfaces, within these lengths:

| Surface | What to write | Limit |
|---|---|---|
| Arrival | A kicker, the one sentence under the title "The Rig", and the hint line | Sentence: 28 words |
| Page title and description | For the home page | Description: 155 characters |
| Four levels | Both names, and one sentence | 32 words |
| Level callouts | For each level, the seven callouts that name its main parts: the name, and at most one line | Line: 9 words |
| Five landings | The name, who acts there, one sentence, and what they leave behind | 28 words; 8 words |
| Six wires | The question as a title, one sentence, and each step in `docs/concepts/wires.yml` as a title and a line | Title: 8 words. Sentence: 24. Step title: 4. Step line: 14 |
| Events wire | The lines of the table: which repository's push leads to which action | 10 words a line |
| Telemetry wire | The callout on its loose end | 12 words |
| Sixteen plates | Xolotl, Wyrwood, the Menagerie crane, the vault, the NATS trunk, the Trowel pod, Dagu, T3 Code, Boat, Beholder, `kanban-md`, the plumb line, the review lantern, the GitHub light, leg 02, the crates. Each: one sentence on what it is, what carries it, what it is wired to | Sentence: 26 words. Each row: 16 |
| Manifest | Title, one sentence, the search field's label, and the message when nothing matches | Sentence: 24 words |
| Controls | The three modes, close, stand still, copy link, and any other a view needs | 3 words |
| States | Drawing the Rig; cannot draw the Rig; reduced motion in effect; the survey date line shown on every plate | 16 words each |
| One reading page | Xolotl's own page as it reads without the Rig: a heading, the plate's rows as prose, and links to its neighbours | 150 words |

**`notes.md`**: names you would change and why; facts a surface needed that the notes do not hold, each left out of the copy and listed here; and questions for the design lead.

**Your reply,** in this shape: the three paths; the voice in two sentences; the names you would change; the facts you could not source; your questions.

Write only under `design/copy/`. Commit only if whoever dispatched you says to.

## What it is checked against

- Each sentence is read beside the passage its `source` names, and says no more than the passage does.
- Each surface is inside its limit.
- One name per thing, across all surfaces.
- The six wires read as one family and so do the sixteen plates: the same pattern, the same order, the same weight.
- Each sentence tells a new engineer something true and specific. A sentence that could sit on another company's site unchanged is cut.
- The words pass the copy rules of the Interface standard, and read well aloud.

## When to stop and come back

- A surface cannot be written truthfully from the foundation notes. Leave it out, list it in `notes.md`, and continue.
- Two concepts give one thing two names, or a concept places a part where the notes contradict it. Use the name in `docs/concepts/the-rig.yml`, record the conflict in `notes.md`, and continue.
