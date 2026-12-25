# Draft issue: the live Rig in the site's pages

To be raised on `wyrd-company/rig.wyrd.team` when the epic starts.

## What is wanted, and why

The Rig is a machine you climb and look round. On the site it is a set of still pictures. The live scene runs only on the inspection page, a tool for the people who build it, with a list of views to pick from. When the operator accepted the first milestone they had expected to find the live Rig on the site.

A visitor on a desktop should open any address of the site and meet the live Rig: it paints at once as a picture, comes to life without a jump, and is climbed by scrolling, turned by dragging, and opened by choosing a part. Every address stays a real page that reads in full without any of that.

## The points this answers

**The live scene is not where the visitors are**

- The site shows frames at every width. A desktop browser that can draw the scene should be given it.
- What makes the Rig live, its flights, the drag to turn, the container's steps, the pulse on a wire, belongs to the inspection page's script and not to the site.

**The way round the Rig is designed and not built into the site**

- Scrolling does not climb. The proof shows it, and no one has yet tried it by hand on a trackpad: `docs/risks/interaction-is-unproven.yml`.
- The altimeter, the three modes, the wire legend and the level's names, which `DESIGN.md` places round the edge of the view, are not on the site's pages.
- The arrival, the night walk and the control that stands it still are not there.

**What each view does is not written down for every view**

- Six feature documents exist. The ground and the climb, the stops at the legs, the cabins and the mast, a part up close, a leg or a rack, the manifest, and what a visitor sees while the Rig loads or cannot load have none.

## What must stay true

- Every address reads in full with script off, and the words are the same words with script on.
- The page paints its picture and its words first. Nothing waits for the Rig.
- A phone keeps the Rig from frames, and nothing it downloads grows. Its scroll climb is the next stage.
- A desktop that cannot draw the scene, or loses it part way, gets the frames with the same parts named and selectable.
- The browser's own scrolling, Back, Forward, find in page and links behave as they do on any page.
- Everything that can be done with a pointer can be done with a keyboard, and reduced motion is honoured.
- Nothing flashes three times in a second.
- The live scene shows what the frames show: one drawing code for both.

## Done when

1. On a desktop with WebGL 2, every Rig address of the strict build opens on the live Rig, and every scenario of the feature documents passes there.
2. The operator has climbed it by hand, on a trackpad and with a wheel, and accepts how it moves.
3. The budgets hold on the production build: 150 kB for the page, its style and its picture, 55 kB for the fonts, which do not delay it, 1 MB before the Rig can be used, of which 450 kB is script, and the frame time on the Radeon 610M.
4. With script off, with WebGL refused, with the context lost part way, with reduced motion, and at phone width, the site does what it does today or better.

## One scenario, from a visitor's side

A visitor follows a link to the site's front page on a laptop. The Rig is there at once, standing on the plain. A moment later its windows are lit and it takes its last step; nothing jumped. They scroll, and rise past the legs to the cabins, where the page holds for a moment and names what they see. They drag, and the view turns a little. They choose the container on the crane's hook, and it opens and is put together while the steps beside it say what each one is. They press Back and are at the cabins again, where they left. They choose the credentials wire from the legend, the Rig goes to blueprint, and a pulse runs the wire at a pace they can follow. They copy the address and send it to a colleague, who opens it on a phone and sees the same step as a picture, with the same words.

## Not part of this

The finish of the parts, which is the plan beside this one. The phone's climb by scroll. The look of the written pages: the reading page, the notes, a part's page below the Rig. Publishing.
