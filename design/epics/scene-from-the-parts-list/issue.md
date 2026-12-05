# Draft issue: the Rig's scene is made from the parts list

To be raised on `wyrd-company/rig.wyrd.team` when the plan is approved.

## What is wanted, and why

rig.wyrd.team shows how Wyrd Company develops as one 3D machine, the Rig, and every one of its 173 parts has an address and a page. Today the 3D scene is a proof whose parts are typed into its scripts. It names 82 of the 173, so a page for any of the other 91 can show only what carries its part, and no wire's page can show its steps. When the stack changes, the scene has to be edited by hand.

The scene should be made from the parts list: every part in it, in its place, on its wires, drawn in the look the proof settled, so that a change to the stack is a change to one list. Both sets of frames, for a desktop without WebGL and for a phone, should be rendered from that scene.

## What must stay true

- The look in `DESIGN.md`, and what the Rig is, as `docs/concepts/` describes it.
- Nothing the proof brought to the finish bar gets worse: the opened cabin's five steps, and Xolotl.
- The proof at `/proof/` keeps working, with its benchmark and its interaction suite.
- The scene draws nothing the parts list and the concepts do not hold.

## Done when

The seven conditions of `docs/technical-designs/the-scene.yml`, `the-first-milestone`, hold on the merged branch.

## One scenario, from a visitor's side

A visitor on a phone opens the address of a tool they have never heard of, `rumdl`. The page shows the Rig's workbench with that tool marked on it, and its plate. They follow the events wire from the cabin, and each of its five steps is marked where its cable ends, the first at the picture's edge, toward GitHub. Nothing on the way shows a picture with no mark, or a mark on the wrong thing.

## Not part of this

Finishing any part, the phone's scroll-driven climb, the look of the pages, the live scene in the site's pages, and publishing. Each is named in the plan with where it goes.
