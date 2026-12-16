# 13 · Tag names in the copy

| | |
|---|---|
| Executor | Gemini 4 Neon, `medium` |
| Complexity | low |
| Risk | low |
| Depends on | 12, only if it asks |
| May write | `design/copy/copy.yml`, and the collections `scripts/copy-to-collections.mjs` generates from it |

Conditional. It runs only if the design lead's read at piece 12 finds a tag whose name has to change.

## Goal

Serves the issue drafted in `design/epics/the-rig-holds-together/issue.md`, "What must stay true". This piece gives a phone's tag a shorter name where its full name does not fit beside its part, as the bench's racks and the five legs already have.

## Definition of Done

- Each callout the design lead names has a short name for a phone's tag, in `design/copy/copy.yml`.
- Each short name is the part's own name shortened, by the rules in `design/copy/voice.md`. It names nothing the notes do not.
- The full name is unchanged wherever it is read: the desk's callout, the plate and the reading lists.
- The collections are generated again, and the copy's validation passes with no new error and no dropped value.
- Judged by the design lead: each short name still says which part it is, to a visitor who has not seen the full name.

## Constraints

- No caption, sentence or plate is changed.
- A part has one name. A short name is only ever a tag.
- British spelling, sentence case, and the part's own spelling and case.

## Artifact Impact

The generated collections under `src/content/rig/`.

## Context

Read first:

- `design/copy/voice.md`: the voice and its rules.
- `docs/technical-designs/content-and-pages.yml`, where it describes a callout's short name.
- `design/copy/copy.yml`: the racks' and the legs' short names, as the pattern.

## Coordination

After piece 12. Alone.

## Review

The design lead reads each name. GPT-6.2 Sol at `high` checks the generated collections. Merged into the epic branch on acceptance.

## When something will not work

| If | Leave | Carry on with |
|---|---|---|
| A name cannot be shortened without losing which part it is | That name in full, with why | The others |
