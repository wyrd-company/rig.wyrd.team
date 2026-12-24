# Brief: seven more plates and five corrections

> This brief is done. The six plates it asked for, one for each machine in a cabin, no longer hold: the workspace container has a connection strip and six racks, whose plates are in `design/copy/workspace-container.yml`.

You are making a small set of additions and corrections to the words of a website, to a voice and a pattern that are already set. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

`design/copy/copy.yml` matches the design as it now stands, and `design/copy/check.mjs` reports no errors.

The file holds 166 plates and was accepted. Reviewing it settled the questions in its notes, and those answers change a few entries and add a few parts.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `design/copy/voice.md` and `design/copy/copy.yml` | The voice, the patterns and the words so far. They hold. |
| `design/README.md`, "Answers to the second round" | The decisions these changes follow from. |
| `docs/concepts/cabins.yml`, `feature-modules` and `registry-line` | The six machines and where the registry's line ends. |
| `docs/concepts/the-rig.yml`, `horizon-lights` | The five lights. |
| `docs/concepts/rigging.yml`, `lantern` and `landing-prove` | Where lanterns hang. |
| `docs/concepts/wires.yml`, `step`, `model-exchanges` and `skills` | Where each step is. |
| `docs/foundation/` | The only source of facts. |

## What is fixed

Everything under "What is fixed" in `design/briefs/copy-plates.md`, and the limits the check enforces.

## What to change

1. **Six plates, kind `group`, level `02`:** one for each machine in a cabin: Setup and access, Agent sessions, Workflows and events, Toolchains, Docker, Local build. Slugs `group-setup-access`, `group-agent-sessions`, `group-workflows-events`, `group-toolchains`, `group-docker`, `group-local-build`.
2. **One plate, kind `light`:** `horizon-r2`, Cloudflare R2, from what `docs/foundation/tools.md` says of the asset and archive buckets.
3. **Wire steps.** The model exchanges wire's first step is at `group-agent-sessions`. The skills wire's fourth step is at `skills-sync` and its fifth at `group-agent-sessions`. Rewrite those three steps' titles and lines to suit.
4. **The registry line** runs from the container registry light to the new cabin. Correct `registry-line` and `horizon-registry`.
5. **Lanterns.** The reporting lantern hangs behind Prove. The contact and upstream lanterns hang on the lines between landings and behind no landing. Correct their `carried_by` rows and Prove's lanterns.
6. **`source_repo` is a list.** Where a part is defined in more than one surveyed repository, list each, the main one first.
7. **Level 04's callout `landing`** becomes `landing-frame`, named "The landings", with a line saying the climb starts there.

## What to deliver

`design/copy/copy.yml` changed as above, and `design/copy/notes.md` with a short section added for anything the notes could not support. Your reply: the output of `yq -o=json design/copy/copy.yml | node design/copy/check.mjs`, and any row you left out.

Write only under `design/copy/`. Commit only if whoever dispatched you says to.

## What it is checked against

The check's output, and each new or changed entry read beside its source.

## When to stop and come back

A change above cannot be written truthfully from the notes. Leave it, say which, and finish the rest.
