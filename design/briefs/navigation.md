# Brief: one navigation path, end to end

You are proving the part of a website's design that nobody has built: pages generated from content, and one object that owns moving between them without reloading. The result comes back to the design lead, who reviews it. Do the work yourself; do not hand parts of it to other agents.

## The goal

Answer the five questions in `docs/spikes/navigation-end-to-end.yml` with something that runs and a test suite that drives it, and write what you found into that document.

The site, rig.wyrd.team, shows how a company develops as one 3D machine, the Rig, that a visitor climbs and opens. Every thing on it has its own address and a real page of words, and the Rig moves between those pages itself so its scene is not rebuilt. The 3D scene is proven separately and is not your concern: you work with a stand-in for it. A technical design says how content, pages and navigation work. An independent reviewer found that its first version could not deliver its own promises about failure and about Back and Forward. It has been rewritten. This spike finds out whether the rewrite holds, on five addresses, before 192 are generated.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/technical-designs/content-and-pages.yml` | What you are building: the collections, the addresses, the page, the navigator, the checks. |
| `docs/technical-designs/the-scene.yml`: `state`, `the-stage`, `the-host` | The state the navigator feeds, the interface your stand-in implements, and what replaces a stage. |
| `design/copy/copy.yml` | The words. Its shape is what the collections must carry whole. |
| `docs/foundation/` | The seven notes, which link to each other as files. |
| `DESIGN.md`, Components and Layout | The plate, the route panel and the Read surface. |
| `src/proof/tour.js` | How the proof handles history, focus and scroll for its one part's page. Read it for what it learned; do not extend it. |

If your harness has the skills `standards` (Interface) and `web-craft`, the work is held to them.

## What is fixed

- **The design.** Where building shows it wrong, say so and propose the change; do not quietly build something else.
- **The copy is not edited by hand.** A script generates the collection files from `design/copy/copy.yml`.
- **No 3D.** The stand-in stage shows the page's own picture and answers `where()` from a small table.
- **A route of its own.** Nothing under `src/proof/` or `src/pages/proof/` changes; other work is under way there.
- **The local dev server** stays running. Do not restart it.

## What is yours to decide

The structure of the navigator's code. How the stand-in stage is made. The test runner. Where a design choice turns out to have a better form, the form, with your reason.

## What to build

1. **The collections.** `src/content.config.ts` with the four schemas as the design gives them, and a script that writes the four files from `design/copy/copy.yml`. Every field the copy has arrives: callout labels and captions, the telemetry wire's gap, Xolotl's longer page, the `visitor` step, the interface as one entry. `on` and `speaks_to` do not exist in the copy: fill them for the parts your five addresses touch, leave them optional for the rest, and say how many are missing.
2. **Five kinds of page,** generated: a level (`/levels/cabins/`), a landing (`/landings/review/`), an ordinary part with no view of its own (`/parts/nats/`), a wire with its steps (`/wires/events/`), and a note (`/notes/homelab/`), with the 404 page. Put them under one prefix so they sit apart from the proof, and write every link through one routes module. Relative links between notes are rewritten.
3. **The stand-in stage and the host.** A stage behind the interface in `the-scene.yml` that holds a real WebGL 2 context and draws nothing but a flat colour over the page's picture, and a second that is only the picture. The host chooses between them and the reading layout by the design's table, and replaces one with another when the context is lost or the window crosses a threshold.
4. **The navigator,** as the design describes: links are links; one owner of history; numbered requests; the three conditions for accepting a page; the two outcomes for one that cannot be shown; Back and Forward restoring place, scroll and focus; Close; steps as fragments.
5. **The suite.** Automated, in a real browser, covering every row of the table below, and run again with script disabled for the rows where that means something.

| Case | Expected |
|---|---|
| A direct link to each of the five kinds, and to `/wires/events/#step-3` | The page, its words, the right place; with script off, the same words and the step marked |
| Select a part from a level, then Close | The plate opens with focus on its heading; Close returns to the level with scroll and focus where they were |
| Level, part, wire, step, then Back four times and Forward four times | Each entry restores its address, words, scroll position and focused control |
| Reload on a part, then Back | The part's page; Back leaves the site or returns to the earlier entry, as the browser would for a plain page |
| Select three parts faster than their pages arrive | Only the last is shown; one history entry is added |
| Select with the network off | Nothing pushed; the visitor stays; the failed state's message with the link |
| Select an address that is not there | A full load of the site's 404 page, with a 404 status |
| Select when the fetched page comes from another build | A full load of the address |
| A modified click, a middle click, a link to a note, a link out | Left to the browser |
| WebGL refused at load | The picture-only stage; everything else unchanged |
| WebGL context lost with a plate open | The picture-only stage takes over; address, plate, focus and scroll unchanged |
| Window narrowed past 700 CSS pixels, and widened again, with a plate open | The stage is replaced each time; nothing else changes |
| Landscape, at most 500 CSS pixels tall | The reading layout |
| Keyboard only | Every case above that a pointer can do |

## What to measure

- Which rows pass, in which browsers. Chromium at least; Firefox and WebKit if you can run them, and say if you could not.
- Whether Astro's content layer loaded each collection as designed, with its version.
- The bytes of one generated page and of the navigator's script.

## What to deliver

- **The pages,** running. Say what the addresses are.
- **Findings** in `docs/spikes/navigation-end-to-end.yml`: add `findings` with one entry for each question, keyed `collections`, `navigator`, `failures`, `stage-replacement` and `script-off`, each with `notes` and a `verdict` with `measurements`; then `conclusion` and `next-steps`.
- **The suite** and its last run's output.
- **Your reply,** in this shape: the addresses; the table above with pass or fail for each row and browser; one line for each finding; what you did not check; each change you propose to the technical designs, with its reason.

Write only under `src/content/`, `src/content.config.ts`, `src/rig/`, `src/pages/spike/`, `scripts/`, `tests/` and `docs/spikes/navigation-end-to-end.yml`, plus the package manifest and lockfile. Commit only if whoever dispatched you says to.

## What it is checked against

- `docs/technical-designs/content-and-pages.yml`, section by section.
- The suite, run by the design lead.
- The generated collection files against `design/copy/copy.yml`: nothing dropped.
- The interface standard: focus is never lost, every control is a link or a button with a name, nothing depends on a pointer.

## When something will not work

Nothing in this brief stops the whole of it.

- A schema cannot hold something the copy has. Widen the type by the least that carries it, record what you changed and why as a finding, and go on.
- A row of the table cannot be made to pass by any implementation of the design as written. Leave that row, say what the design would have to change, and go on.

Come back before finishing only if the work cannot go on at all.
