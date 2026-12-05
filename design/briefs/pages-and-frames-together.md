# Brief: pages and frames together

You are joining two halves of a website that were proven apart, and finding out whether the design holds where they meet. The result comes back to the design lead, who reviews it. Do the work yourself; do not hand parts of it to other agents.

## The goal

Answer the five questions in `docs/spikes/pages-and-frames-together.yml` with something that runs and a suite that drives it, and write what you found into that document.

The site, rig.wyrd.team, shows how a company develops as one 3D machine, the Rig. Every thing on it has an address and a real page of words. One spike built the pages and the navigator that moves between them, with a stand-in where the Rig's picture should be. Another built the pictures: frames rendered ahead of time from the 3D scene, with a record of where each part is, and a stage that shows them. Each passed on its own. An independent reviewer then found three places where they do not yet agree, all at the join: when a destination's words and picture are committed, which frame an address gets, and what a visit costs. The design documents have been rewritten for all three. This slice builds the join and tests it. It is a slice, not the build: the live 3D scene on a desktop is not part of it.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/technical-designs/content-and-pages.yml`: `navigation`, `pages`, `build-and-deploy`, `the-check` | What commits together, focus, Close, steps, the build and what it may contain. |
| `docs/technical-designs/frames.yml`: `a-frame-for-every-address`, `the-record`, `the-frames-stage`, `budgets`, `stills-for-pages` | `shotFor`, the one decoder, the veil and the failed state, the three journeys. |
| `docs/technical-designs/the-scene.yml`: `the-stage`, `where-a-part-is`, `the-host` | The interface, the fit, what replaces a stage. |
| `src/rig/`, `src/content.config.ts`, `src/pages/spike/`, `tests/` | The navigation spike's code, which is kept: collections, routes, navigator, host, suite. |
| `src/proof/frames-stage.js`, `frame-fit.js`, `shots.js`, `scripts/frames.mjs`, `public/frames/` | The frames spike's code and its output. `node scripts/frames.mjs` renders the pictures, about two minutes. |
| `src/content/relations.yml` | What carries each part. |
| `docs/spikes/navigation-end-to-end.yml`, `docs/spikes/frames-on-a-phone.yml` | What each spike found. |

If your harness has the skills `standards` (Interface) and `web-craft`, the work is held to them.

## What is fixed

- **The designs.** Where building shows one wrong, make the smallest change that works, build on it, and report it as a proposed change with its reason.
- **The frames stage at every width.** A phone gets the phone set. A wider window gets the desk set, as a desktop without WebGL would. The live scene is not mounted.
- **The proof and the navigation spike keep working** at `/proof/` and `/spike/`, with their suites passing. Take copies of the frame helpers into `src/rig/`; do not move them out of the proof.
- **The copy is not edited.** The collections are generated from it.
- **The local dev server** stays running. Do not restart it.

## What is yours to decide

How the veil looks, within `DESIGN.md`. How the suite counts bytes. The structure of the build script. The form of a better answer where the design's does not work.

## What to build

In this order. Items 1 to 3 are the reviewer's three findings and are the point of the slice.

1. **A destination's words and picture.** The navigator with the real frames stage behind the stage interface. On a selection the words commit and the stage veils its picture at once; the new picture and its record swap in together when decoded; a picture that fails or has not come in eight seconds leaves the stage veiled, settled and failed, with the failed message and a link in the status line. Focus goes to the heading, and to a control that needs the picture only once the stage settles.
2. **A frame for every address.** `shotFor` as the design states it: candidates from the parts list and `relations.yml`, the choice from the records, marks as names, the visitor, the horizon lights, repeated parts. Run it over all 185 addresses and all 33 steps in both sets. The proof's scene names 82 of the 173 parts, so many will not resolve: report how many do, and list the rest by reason. Each page carries its picture and its marks with script off; a wire's page shows every step's marker; the cabin's steps carry their own pictures.
3. **What a visit costs.** In the suite, at 390 by 844 with an empty cache, against the production build served compressed: a cold entry on the ground until it can be used, each further stop of the climb, and the whole climb, counted from the browser's network protocol and held to the limits in `frames.yml`.
4. **The site's own routes and its build.** The addresses at the root: the ground, levels, landings, parts, wires, the manifest as a list of links, the notes with `README.md` at `/notes/`, and the 404 page. `pnpm build` runs a Node script: the content check, the frames present, `astro build`, then a check of `dist` for links, anchors, byte limits and paths. The proof's and the spike's routes are built only when asked for, and the check fails a `dist` that holds them.
5. **One decoder, one marker.** `fixFrom` as the only reader of a record's entry. A test that holds one marker on its part through a sheet pulled up, a window cropped narrower, and a stage replaced.
6. **Links out,** if time allows: the list of outside addresses with whether each is public, and a page that renders only the public ones as links.

## What to measure

- The suite: every row passing or failing, in Chromium at least, and in Firefox and WebKit if you can run them.
- `shotFor`: resolved and unresolved, by set and by reason.
- The three journeys, in bytes, with what each is made of.
- `dist`: its page count, its size, and anything in it that is not on the address list.

## What to deliver

- **The site,** running at the root on the development address. Say what the addresses are.
- **Findings** in `docs/spikes/pages-and-frames-together.yml`: add `findings` with one entry for each question, keyed `words-and-picture`, `a-frame-for-every-address`, `visit-cost`, `build` and `one-marker`, each with `notes` and a `verdict` with `measurements`; then `conclusion` and `next-steps`.
- **The suite** and its last run's output.
- **Your reply,** in this shape: the addresses; which of items 1 to 6 are built; one line for each finding; the journeys' bytes; what you did not check; each change you propose to the technical designs, with its reason.

Write only under `src/rig/`, `src/pages/` outside `proof/` and `spike/`, `src/content/`, `src/content.config.ts`, `scripts/`, `tests/`, `public/_headers` and `docs/spikes/pages-and-frames-together.yml`, plus the package manifest and lockfile. Commit only if whoever dispatched you says to.

## What it is checked against

- The three technical designs, section by section.
- The suite, run by the design lead, with a picture blocked, a record blocked and a picture delayed.
- The journeys' numbers against `frames.yml`.
- `dist`, read by the design lead: nothing from the proof or the spike in it.
- The proof's and the navigation spike's own suites still passing.

## When something will not work

Nothing in this brief stops the whole of it. Each rule below ends one item, or part of one, and the rest goes on. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| The frames stage cannot be made to sit behind the navigator's stage interface as it stands (item 1) | Nothing | Change the interface by the least that works, build on it, and report the change. |
| `shotFor` cannot resolve a kind of address by any reading of the design (item 2) | That kind | Every other kind, and report the kind with an example. |
| Bytes cannot be counted reliably from the browser (item 3) | The automated limit | Measure once by hand, report how, and go on. |
| A design document is wrong | Nothing | Make the smallest change that works, build on it, and report it as a proposed change. |

Come back before finishing only if the work cannot go on at all.
