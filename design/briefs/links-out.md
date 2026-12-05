# Brief: links out of the site

You are adding one rule to a website's pages: which links to the outside are shown as links. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

No page of the built site holds the address of a source that has not been marked public, and a check proves it on every build.

The site, rig.wyrd.team, will be public. Its pages cite the repositories the company's stack is defined in: 248 links in seven foundation notes, and a source row on each of 173 plates, all to seven repositories. Whether each may be linked from a public site is the operator's to say, and nothing yet records his answer. Today every one of those addresses is written into the pages as a link, whatever it points at, and a later survey could add a source nobody has looked at. This has to be closed before anything is published, and it is the one piece of the last slice that was not reached.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/technical-designs/content-and-pages.yml`, `links-out` and `the-check` | The rule and what the check must fail on. |
| `docs/risks/private-material-reaches-a-public-site.yml` | Why. |
| `src/content.config.ts` | The notes' loader, which already rewrites links between notes. |
| `src/rig/Words.astro` | Where a plate's source row and its `docs` link are rendered. |
| `scripts/check-rig.mjs`, `scripts/check-dist.mjs`, `scripts/build.mjs` | The two checks and the build they run in. |
| `tests/site/` | The site's suite. |

## What is fixed

- **The list is kept by hand, and the default is to show nothing.** A source not in `src/content/rig/links.yml`, or in it and not marked public, has none of its addresses in any page.
- **Nothing asks the network.** No script requests an outside address to find out whether it is public.
- **You do not decide what is public.** Create the file with all seven repositories listed and none marked public. The operator marks them.
- **The words stay.** A link that is not shown as a link keeps its text. A plate's source row keeps the repository's name and revision.
- **The proof, the navigation spike and the copy are not changed,** and the site's suite and the spike's suite still pass.
- **The dev server,** if one is running, is left alone.

## What to build

1. **The file.** `src/content/rig/links.yml`, with a schema: for each source an address prefix, a name, `public`, and `confirmed` (who and when), the last two empty for now.
2. **The rule in the pages.** The notes' loader and `Words.astro` render an outside link only where its address is under a public source, and otherwise its text alone, with the address nowhere in the page, not in an attribute and not in a comment.
3. **The checks.** `check-rig` lists every outside address by source with a count, names any source not in the file, and fails on a `docs` address not under a public source. `check-dist` fails if any built page holds an address under a source not marked public.
4. **Tests,** in the site's suite: with no source public, no page holds a repository's address and the notes read whole; with one source marked public in a fixture, its links are links and the others are not.

## What to deliver

- The file, the rule and the checks, with the suite passing.
- **Your reply:** the count of outside addresses by source; how many are links and how many are text with nothing marked public; the output of `pnpm build` and of the suite; what you did not check.

Write only under `src/content/`, `src/content.config.ts`, `src/rig/`, `scripts/`, `tests/` and `tests/results/`. Commit only if whoever dispatched you says to.

## What it is checked against

- A search of the built site for each repository's address, by the design lead.
- `docs/technical-designs/content-and-pages.yml`, `links-out`.
- Both suites.

## When something will not work

Nothing in this brief stops the whole of it. If a kind of link cannot be rewritten where it is rendered, leave that kind, say where it is rendered and why, and make sure `check-dist` still fails on it, so the gap cannot be published.
