# Brief: seven missing texts

> This brief is done. Its item 7, the cabin's five steps, no longer holds: the workspace container has twelve, whose words are in `design/copy/workspace-container.yml` and whose behaviour is in `docs/features/the-workspace-opens.yml`. Do not write the five again.

You are adding a small set of words to a website's copy, to a voice and a pattern that are already set. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

`design/copy/copy.yml` holds every piece of text the pages and the Rig show, and `design/copy/check.mjs` reports no errors.

The file holds 173 plates and was accepted. A first build of the site's pages from it found seven places where a page or the Rig needs words the file does not have. The builder wrote stand-ins to keep going; yours replace them.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `design/copy/voice.md` and `design/copy/copy.yml` | The voice, the patterns and the words so far. They hold. |
| `docs/technical-designs/content-and-pages.yml`, `navigation` and `pages` | What happens when a page does not arrive, and what a page links on to. |
| `docs/technical-designs/the-scene.yml`, `the-host` | When the Rig is shown from pictures in place of the live scene. |
| `docs/concepts/cabins.yml`, `new-cabin`, `start-order` and `feature-modules` | The five steps of a cabin's opening and what is seen at each. |
| `docs/foundation/workspaces.md` and `docs/foundation/devcontainers.md` | How a workspace starts. The only source of facts for the five steps. |
| `http://127.0.0.1:4321/spike/levels/cabins/`, `/spike/wires/events/`, `/spike/parts/nats/` | The pages as first built, with the stand-ins in place. |

## What is fixed

Everything under "What is fixed" in `design/briefs/copy-plates.md`, the limits the check enforces, and every entry already in the file.

## What to add

Each entry carries its `source`, as every entry in the file does. Where the source is a design document and not a foundation note, name it as the interface's entries already do.

1. **A page did not arrive.** `states.failed`: the status line when a selected page could not be fetched. The visitor stays where they were, and the line is followed by a link to the page. One sentence.
2. **Shown from pictures.** `states.from_pictures`: the status line when the browser stops drawing the live Rig part-way through a visit and the Rig carries on from pictures. It differs from `cannot_draw`, which is for a browser that never could. One sentence, and it should not alarm: everything still works.
3. **The page that is not there.** `page_not_found`: a title, one sentence, and the label of its one link, which goes to the ground.
4. **The ground as a place.** `ground`: the same fields a level has (`rig_name`, `altitude`, `sentence`, `sentence_short`, `source`), so the ground can stand in the altimeter and at the foot of the climb like the four levels. `arrive` stays as it is; the ground's sentence may be `arrive`'s or a shorter one.
5. **The events wire's table.** `wires.events.table_headings`: a heading for each of its two columns, and a caption for the table.
6. **Links onward.** `controls`: the text of the links at the foot of a page that are not a part's own name: to the part that carries this one (the stand-in is "Carried by Leg 04"), to the stop above on the climb and the stop below (the stand-ins are "Up the climb" and "Down the climb"), and to the level a part is on (the stand-in joins its two names: "Cabins · Workspaces"). Give each as a pattern with the name's place marked.
7. **The cabin's five steps.** `plates.new-cabin.steps`: for Define, Provision, Build, Configure and Serve, a `title`, a `line` of at most 16 words saying what happens at that step in a real workspace, and a `source`. These are shown one at a time as the cabin opens, in the same form as a wire's steps.

## What is yours to decide

The wording, and the key names where the ones above read badly beside the file's existing keys.

## What to deliver

`design/copy/copy.yml` changed as above, and `design/copy/notes.md` with a short section added for anything the notes could not support. Your reply: the output of `yq -o=json design/copy/copy.yml | node design/copy/check.mjs`, each new text, and any item you left out.

Write only under `design/copy/`. The collection files under `src/content/rig/` are generated from the copy; leave them. Commit only if whoever dispatched you says to.

## What it is checked against

The check's output, each new text read beside its source and beside `voice.md`, and the five steps read beside the foundation notes.

## When something will not work

Nothing in this brief stops the whole of it. An item that cannot be written truthfully from its source is left, with a line saying which and why, and the rest is finished.
