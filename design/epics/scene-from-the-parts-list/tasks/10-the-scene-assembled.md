# 10 · Checkpoint: the scene assembled

| | |
|---|---|
| Executor | GPT-6.2 Astra, `xhigh` |
| Complexity | high |
| Risk | high |
| Depends on | 02 to 09 |
| May write | `src/scene/**` for repairs, `src/proof/**` for the benchmark, `frames.unresolved.json`, `frames.standins.json`, `scripts/check-rig.mjs` |

## Goal

Serves the issue drafted in `design/epics/scene-from-the-parts-list/issue.md`. This piece is a checkpoint. It delivers the pieces before it running together on the epic branch.

## Definition of Done

- `node scripts/check-rig.mjs --strict` passes: the scene's registry and the parts list are the same, and every wire's route binds to its words. Strict becomes the default.
- `node scripts/frames.mjs` renders 40 desk and 30 phone shots from the assembled scene, and two cold runs agree.
- The draft build passes with `frames.unresolved.json` and `frames.standins.json` rewritten once, on purpose, from the assembled scene's result. The reply gives the counts before and after, by reason.
- The benchmark's fixed run completes on the new scene, with and without the part index, and reports what each pass submits. The reply sets the registry's count beside the proof's 334,266 at arrival.
- The proof's interaction suite, the site's suite and the navigation spike's suite pass.
- A production build of the assembled scene can be reached by the operator: the reply gives the address at which the scene can be climbed by hand through its ten stops and `?bench=matrix&index=1` run. The orchestrator then asks him for two things: what he makes of the layout, the views and how the climb moves, and that one run on his machine with the Radeon 610M.
- The benchmark reports the peak of triangles submitted by frames that draw the part index and by frames that do not, each on its own, so that both planning figures, 1,450,000 and 1,000,000, can be checked in one run with the index. Today it reports one peak for the phase, and taking the index pass's peak from it does not give the other frames' peak.
- The benchmark on the new scene reads the scene at its own load, with nothing added. Where a load above that is drawn, the page says on screen, for as long as it is drawn, that the extra bodies are copies added for measurement and are not parts. On the proof the operator took the copies of Xolotl's head for parts.
- Judged by the design lead, from the 70 pictures: the Rig is whole, and the opened cabin's five steps and Xolotl are not worse than the pictures in `design/proof/accepted/`.

## Constraints

- This piece joins and repairs. It adds no part and moves no camera for coverage; that is piece 11.
- The look in `DESIGN.md` and what the Rig is in `docs/concepts/` are not changed. Where the work shows a design document wrong, make the smallest change that works, build on it, and report it as a proposed change.
- The proof at `/proof/` keeps working: its interaction suite passes under the contour line and `/proof/?bench=1` gives its thirty-second headline.
- A local development server may be running. Do not restart it.
- A frame time or a render time measured on a software renderer is a number to report. It is never a reason to stop.

## Artifact Impact

`frames.unresolved.json` and `frames.standins.json`, rewritten here and only here and in piece 11.

## Context

Read first:

- `docs/technical-designs/the-scene.yml`, `the-first-milestone`: the seven conditions this and the next piece reach.
- `scripts/check-frames.mjs`: the draft build's two lists and how they are rewritten.
- `src/proof/benchmark.js` and `src/proof/tour.js`: the benchmark and how it drives a scene.

Background:

- The replies of pieces 01 to 09, for what each left.

## Coordination

After pieces 02 to 09 are merged. Alone.

## Review

GPT-6.2 Sol at `xhigh`, and the design lead on the pictures and the counts. Merged into the epic branch on acceptance.

## When something will not work

Nothing here stops the whole of this piece. Whatever you leave, say what, why, and what it would take.

| If | Leave | Carry on with |
|---|---|---|
| Two pieces disagree at their join | Nothing | Make the smallest repair in the piece that is wrong, and report it |
| The benchmark cannot drive the new scene | The benchmark on the new scene | Everything else; report what it needs, with the triangle counts read another way |
| The assembled scene cannot be climbed by hand at an address | The hand climb | Everything else; say what serving it needs. The operator is then asked on the 70 pictures alone |

Come back before finishing only if the work cannot go on at all.
