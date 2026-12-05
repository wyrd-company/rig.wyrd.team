# Brief: the benchmark with the part index drawn

You are adding one switch to the benchmark of a working 3D proof of a website's central object, a machine called the Rig. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

The proof's fixed run can be taken with the part index drawn at the rate the live Rig will draw it, and its report says what that pass submitted, so one more sitting on the operator's laptop tells what the index costs.

The benchmark you built sets the Rig's frame budgets from a laptop's readings. It switches cover sampling off while it runs, so it never draws the part index. An independent reviewer pointed out that a frame which draws the index submits the paint geometry once more, about a third again, and that the budgets cannot be set without it. Nobody has read that cost on a graphics card.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/technical-designs/the-scene.yml`, `where-a-part-is` and `budgets` | When the index is drawn, and the limit it counts against. |
| `src/proof/tour.js`, `sampleCover` and the line `if (!bench) sampleCover(now)` | Where the benchmark skips it today. |
| `src/proof/part-index.js` | The pass itself. |
| `src/proof/benchmark.js` | The report. |

## What is fixed

- **Without the new switch nothing changes:** `?bench=1` and `?bench=matrix` give what they give now, index skipped, so readings already taken stay comparable.
- **The local dev server** stays running. Do not restart it. The frozen copy is rebuilt by whoever dispatched you.

## What to build

1. **`?index=1`,** with `?bench=1` or `?bench=matrix`: during the run the index is drawn and read ten times a second in every phase, for seven points, whether or not the view has callouts. Use the same pass and the same readback the live callouts use.
2. **The report gains a pass.** Beside paint, shadow, ink and wires, an `index` column: the peak triangles and draw calls the index pass submitted in the phase, and how many times it was drawn. The total for a frame that drew the index includes it.
3. **The report says which it was:** a line naming whether the index was drawn, and at what rate.

## What to deliver

- **The proof, updated,** and a line in the benchmark section of `design/proof/README.md`.
- **One software run of `?bench=1&index=1`,** to show it completes, with its report. Its frame times mean nothing.
- **Your reply:** the address; the index pass's triangle count in each phase at load 1 and load 4; what you did not check.

Write only under `src/proof/` and `design/proof/`. Commit only if whoever dispatched you says to.

## What it is checked against

- `/proof/?bench=1` giving the same counts as before, and the interaction suite passing under both ink lines.
- The index column present, and its triangles close to the paint pass's.

## When something will not work

Nothing in this brief stops the whole of it. If the readback cannot be forced at a steady rate, draw the pass without reading it, report that, and deliver the rest.

A frame time measured on a software renderer is a number to report, never a reason to stop.
