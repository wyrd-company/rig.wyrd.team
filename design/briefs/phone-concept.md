# Brief: the Rig on a phone

You are designing what a website's central object, a 3D machine called the Rig, is on a phone. You deliver a storyboard: frames and a short video that show it, and notes that say what you decided. The result comes back to the design lead, who reviews it and combines it with two other pieces of work. Do the work yourself; do not hand parts of it to other agents.

## The goal

One committed concept for the Rig on an upright phone, shown clearly enough that the design lead can settle the phone layout. The operator has decided that a desktop is the primary viewport and that a phone may have an abbreviated experience, drawn from frames made ahead of time. Your concept says what that abbreviated Rig is: which views it keeps, which it cuts, and why.

The Rig was designed and storyboarded for a wide screen with a pointer. Nothing has been designed for a phone. The risk this work answers is `docs/risks/the-phone-cannot-carry-the-live-rig.yml`.

## Read first

All paths are relative to the repository root.

| Read | For |
|---|---|
| `docs/concepts/the-rig.yml`, then the five other files in `docs/concepts/` | What the Rig is: its levels, parts, wires and views, and every name. The `features` of `the-rig` are the views you must answer. |
| `DESIGN.md` | The look: palette, type, components, motion, and what the page furniture is on a desktop. |
| `docs/concepts/the-rig.yml`, `viewports` and `reading-layer` | What is decided about a phone: an abbreviated Rig from authored frames, with every reading page in full. |
| `public/storyboards/i/` (not committed; also served by the local development server at `/storyboards/i/`) | The desktop storyboard the operator chose: fifteen stills in `stills/` and `the-rig.mp4`. |
| `design/rig-storyboard-source/` | The sketch model those frames were rendered from, in three.js. `stage.js` holds the camera and callouts for each view. You may copy it into your own folder and re-aim it at an upright frame to make your pictures. It draws a fixed 1920 by 1080 stage. |
| `design/README.md`, "Where the storyboard and the design differ" | What the storyboard shows that the design has since changed. The design documents win. |

If your harness has the skill `standards`, read its Interface reference (Platforms, Accessibility) and its Marketing UX reference (Budgets, fallbacks and restraint) before you design: the concept is held to them.

## What is fixed

- **The Rig:** its four levels and the ground, its parts and their names, its six wires and their routes, its five landings on the mast. A phone may abbreviate how the machine is shown: fewer views, fewer parts called out. It keeps all four levels and all six wires recognisable, and it cuts no words: every level, landing, wire and part still reads in full at its address.
- **The look:** the palette, the three typefaces, the ink line and flat colour, the paper callout and plate, the line-drawing and blueprint focus treatments, all from `DESIGN.md`.
- **Open country.** The visitor is outside the Rig with sky in view. No view encloses them.
- **Words are HTML at addresses.** Every level, landing, wire and part has its own page carrying its words, as `the-rig` says under `addresses`.
- **The floor a phone layout keeps:** structure changes and scale does not, so this is its own layout and not the desktop stage shrunk; the page scrolls with the browser's own physics; nothing depends on hover; a touch target is at least 44 by 44 CSS pixels; body text is at least 16 px and no text is under 14 px; text keeps a 4.5:1 contrast over whatever is behind it; every gesture has a visible control that does the same thing; reduced motion has its own path.

## What is yours to decide

How each view is laid out upright. What the altimeter becomes. Where a plate lives and how it is dismissed. How a part is named when two columns of callouts do not fit. How a wire is chosen, and how its steps are read while the route is in view. How the mast's five landings read. How the manifest works with a thumb. What landscape does. What is dropped from a view, moved to a plate or split into two views. Which gestures exist.

Also yours: which views the phone keeps and which it cuts, and whether each kept view is frames rendered ahead of time and scrubbed by scroll, or a still. Design it to work from authored frames. Say for each view you cut what the visitor reads instead.

Commit to one concept. Do not deliver a menu.

## What to deliver

**A storyboard** at `public/storyboards/phone/`: a self-contained static page, `index.html`, with its images and video beside it. It is served by the local development server at `/storyboards/phone/`; open it there and check that it renders.

Frames are 390 by 844 CSS pixels, rendered at three times that. Each shows the screen as a visitor would have it, with real names and words taken from the concepts. Deliver a frame for each of these that your concept keeps, and for each one it cuts, a frame of what the visitor gets in its place:

1. The arrival.
2. The climb at each of the four levels, with the level in focus.
3. A part selected, with its plate.
4. The cabin opened.
5. A wire traced, with its steps readable.
6. A landing on the mast.
7. The manifest.
8. A part's page read without the Rig.
9. The Rig being drawn, and the Rig unable to be drawn.
10. Reduced motion.
11. Landscape, once.

**A video** of at most sixty seconds showing the motions and gestures that matter, with the touch point visible.

**Notes** at `design/phone/notes.md`, one page:

- each decision in a line, with its reason;
- for each desktop view: kept as authored frames, kept as a still, or cut, and for a cut view what the visitor reads instead;
- what the concept asks of the 3D work: the set of views to render, the camera for each, anything the model must do differently upright;
- what you could not show;
- questions for the design lead.

Look at every frame at its real size, 390 pixels wide, before you deliver it, and redo any whose text you cannot read or whose control you could not hit with a thumb.

**Your reply,** in this shape: the URL; the concept in three sentences; the decisions that differ most from the desktop; what you could not show; your questions.

Write only under `public/storyboards/phone/` and `design/phone/`. Commit only if whoever dispatched you says to. Do not put your model's or provider's name on the page.

## What it is checked against

- Every feature of `the-rig` is either shown in a frame or named in the notes as cut, with what replaces it.
- The floor above: each frame is measured for target size, text size and contrast, and no control sits where a thumb cannot reach it while the phone is held in one hand.
- `DESIGN.md`: the tokens, the faces and the components are the same family as the desktop's.
- The names: every name on a frame is a part's name from the concepts.
- The Rig still reads as one tall machine in open country, at a glance, at phone size.
- The notes say plainly what the phone gives up against the desktop, if anything.

## When to stop and come back

- The abbreviated Rig cannot work without changing what the Rig is: dropping a level, merging wires, or putting the visitor inside. Stop and say which, with what you would change.
- The sketch model cannot produce a picture you need. Draw or compose the frame another way and say so in the notes; do not spend the work on the model.
