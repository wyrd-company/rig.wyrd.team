# Brief: five small fixes to the proof

You are making five small corrections to a working 3D proof of a website's central object, a machine called the Rig. The result comes back to the design lead. Do the work yourself; do not hand parts of it to other agents.

## The goal

The five findings below are closed, each with a picture, and `design/proof/interactions.mjs` still passes under both ink lines.

The proof's fourteen earlier findings were reviewed and accepted. Two of the fixes had side effects, one request was specified badly by the design lead, and the meter misled its first reader.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `DESIGN.md`, Layout and Components | Where a callout stands, and what a tool tag is. |
| `docs/concepts/workbench.yml`, `tool` | A tool's name in the rack view. |
| `design/proof/findings/README.md` | The state the proof is in. |
| `src/proof/tour.js` | The callout layout, the meter and the fixed run. |

## What is fixed

The look, the Rig, the cabin's machines, and everything the proof already does. The local dev server stays running; do not restart it.

## The findings

1. **Leaders run the width of the legs view.** At `/proof/?view=legs` the callout for leg 03 stands on the left and its leader crosses the frame and leg 02 to reach the right; leg 02's does the reverse. `DESIGN.md`, Layout: a callout stands on the side of the frame its part is on, and a leader does not cross a part in focus. When a callout must move to keep clear of the altimeter, it moves up or down its own column.
2. **The rack's tool callouts tangle.** At `/proof/?view=rack` seven leaders cross each other and the tools to reach names that are already painted beneath each tool, and six more wait behind a paging control. `DESIGN.md`, Components, Tool tag: in the rack's view each tool's name is an HTML label set at the tool, on a paper tag, with no leader, and all thirteen show at once. Each is a button that opens the tool's plate. The paging control goes.
3. **The meter does not say what it is showing.** Its first reader copied a five-second live window believing it was the fixed run. The meter's text names which it is, "Live, last 5 s" or "Fixed run, 30 s", names the ink line, and while a fixed run is under way shows the seconds elapsed in place of numbers. "Copy readings" copies the same text.
4. **The level's name stands on the machine.** At `/proof/?view=legs` the words "Legs and keel" lie over leg 02's shin and foot. `DESIGN.md`: the machine is never under the words. Move the camera's aim, not the words.
5. **A leader crosses the bench.** At `/proof/?view=cabin` the Docker callout's leader passes over the Local build bench's hook on its way to the engine.

## What is yours to decide

How each is done.

## What to deliver

- **The proof, updated,** at the same addresses.
- **Evidence** under `design/proof/small-fixes/`: one picture at 1440 by 900 for each finding, and the meter's text copied in each of its three states.
- **Your reply:** each finding by number, closed or not, with its picture; what you did not check.

Write only under `src/proof/` and `design/proof/small-fixes/`. Commit only if whoever dispatched you says to.

## What it is checked against

Each finding against its picture and the running proof, and the interaction suite passing under both ink lines.

## When to stop and come back

Closing a finding would need a change to `DESIGN.md` or a concept. Leave it, say what the change is, and finish the rest.

A frame time measured on a software renderer is a number to report. It is never a reason to stop.
