---
version: alpha
name: The Rig
description: The visual language of rig.wyrd.team. A flat-colour, ink-outlined machine under a dusk sky, with quiet page furniture over it.
colors:
  primary: "#1c1a30"
  on-primary: "#f6ecd4"
  surface: "#f6ecd4"
  on-surface: "#1c1a30"
  on-surface-muted: "#59555e"
  accent: "#c7482e"
  accent-text: "#93301f"
  blueprint:
    surface: "#141a33"
    on-surface: "#eef0ff"
    on-surface-muted: "#a7abc6"
    fill: "#1b2247"
    ground: "#171d3c"
    line: "#5f78d0"
    window: "#33427f"
  rig:
    bone: "#efe3c8"
    bone-shade: "#d8caab"
    oxide: "#c7482e"
    oxide-deep: "#93301f"
    mustard: "#e3a62b"
    brass: "#cf9a3c"
    teal: "#23746f"
    teal-deep: "#174f52"
    slate: "#4b5870"
    iron: "#272c40"
    obsidian: "#23213a"
    wood: "#4b3344"
    leaf: "#2f7f66"
    leaf-light: "#63ad7c"
    window: "#ffe9a6"
  sky:
    dusk-top: "#24456b"
    dusk-mid: "#7fa1a6"
    dusk-low: "#f2bd8d"
    dusk-horizon: "#ffdcae"
    dusk-ground: "#daa377"
    dusk-haze: "#f7cf9f"
    night-top: "#0d1030"
    night-mid: "#1d2552"
    night-low: "#4a3a6e"
    night-horizon: "#b0607a"
    night-ground: "#4a4468"
    night-haze: "#6a4a72"
  wire:
    ingress: "#22d6ee"
    credentials: "#4fe08a"
    events: "#ff3f86"
    model-exchanges: "#b79aff"
    telemetry: "#ffb41f"
    skills: "#fff0a0"
  focus:
    line-drawing: "#e6c39c"
  mark:
    claude: "#D97757"
    codex-top: "#8FA0FF"
    codex: "#6F86FF"
    codex-foot: "#4F60FF"
    antigravity-1: "#E3B02F"
    antigravity-2: "#F0863A"
    antigravity-3: "#FB4C3F"
    antigravity-4: "#8DC255"
    antigravity-5: "#49A9A6"
    antigravity-6: "#C8697C"
    antigravity-7: "#4A90F0"
    antigravity-8: "#7F87D6"
    antigravity-9: "#3B92F5"
    antigravity: "#4288FF"
    pi: "#F6F6F6"
    dim: "#4d566b"
typography:
  display-hero:
    fontFamily: Syne
    fontSize: 120px
    fontWeight: 800
    lineHeight: 0.84
    letterSpacing: -0.035em
  display-level:
    fontFamily: Syne
    fontSize: 36px
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: -0.025em
  headline-panel:
    fontFamily: Syne
    fontSize: 40px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: -0.02em
  headline-read:
    fontFamily: Syne
    fontSize: 28px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Instrument Sans
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.42
  body-md:
    fontFamily: Instrument Sans
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1.5
  body-sm:
    fontFamily: Instrument Sans
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
  label-name:
    fontFamily: Martian Mono
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.07em
  label-meta:
    fontFamily: Martian Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0.04em
  code:
    fontFamily: Martian Mono
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
  display-hero-sm:
    fontFamily: Syne
    fontSize: 72px
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: -0.03em
  display-level-sm:
    fontFamily: Syne
    fontSize: 36px
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: -0.02em
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  margin: 56px
  margin-view: 40px
  section: 96px
  measure: 34em
rounded:
  none: 0px
  full: 9999px
motion:
  control:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  plate-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  plate-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  callout-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  focus-change:
    duration: 600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.65, 0, 0.35, 1)
  flight:
    duration: 1350ms
    delay: 0ms
    timingFunction: cubic-bezier(0.65, 0, 0.35, 1)
components:
  callout:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-name}"
    rounded: "{rounded.none}"
    padding: 12px
  callout-blueprint:
    backgroundColor: "{colors.blueprint.surface}"
    textColor: "{colors.blueprint.on-surface}"
    typography: "{typography.label-name}"
    rounded: "{rounded.none}"
    padding: 12px
  plate:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 28px
    width: 430px
  plate-blueprint:
    backgroundColor: "{colors.blueprint.surface}"
    textColor: "{colors.blueprint.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.none}"
    padding: 28px
    width: 430px
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-name}"
    rounded: "{rounded.none}"
    padding: 12px
    height: 44px
  button-quiet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-name}"
    rounded: "{rounded.none}"
    padding: 12px
    height: 44px
  step-marker:
    backgroundColor: "{colors.blueprint.on-surface}"
    textColor: "{colors.blueprint.surface}"
    typography: "{typography.label-name}"
    rounded: "{rounded.full}"
    size: 30px
---

# The Rig

## Overview

rig.wyrd.team shows one object: the Rig, a five-legged walking machine that carries Wyrd Company's development stack. `docs/concepts/the-rig.yml` says what it is made of. This document says how it looks.

The Rig is a Show surface. The machine leads and the page furniture recedes: a wordmark, an altimeter, six wire controls, a few callouts and one plate. A part's own page, read without the Rig, is a Read surface that uses the same palette and type at a comfortable measure.

The feeling is a hand-inked colour plate of a real machine, seen at dusk in open country: weird, exact and inhabited. Colour is flat. Edges are drawn in ink. Light comes from one low sun. The machine is weathered and lettered like something in use, and every part is drawn with the care of a part someone built.

The finish the Rig is held to is that of a specimen plate: at the nearest distance any view brings the camera, every surface in frame shows authored detail, and nothing reads as a bare box or cylinder. The reference for that finish is the Signal Moth storyboard, whose frames are in `design/references/signal-moth/`: one object, rendered with care, with few and quiet labels. The Rig takes its finish and its restraint from that reference, and keeps its own colour, line and subject.

## Colors

The palette has four families.

- **Ink and paper.** Ink (`primary`, #1c1a30) is a blue-black used for every outline on the Rig and all text on light ground. Paper (`surface`, #f6ecd4) is a warm bone used for callouts, plates and reading pages. `on-surface-muted` is for secondary text on paper. `accent` (oxide) marks the current place and the numbered steps. `accent-text` is the darker oxide used wherever the accent is text.
- **The Rig's paint** (`rig.*`). Bone hull plates, oxide and mustard for marked parts, teal for cabins and the keel, slate and iron for structure, brass for the vault and fittings, obsidian for Xolotl, wood and leaf for Wyrwood, and a warm window light. The six racks in the workspace container each take one of these: T3 Code bone, Automation mustard, Setup oxide, Toolchain teal, Projects slate and Repos brass. A part keeps its paint in every view where it is in focus.
- **The sky and ground** (`sky.*`). Dusk runs from a deep teal-blue overhead through a dusty mid tone to peach at the horizon, over a sand-coloured plain. Night is the same sky in indigo and plum. The sky is painted in soft bands, not a smooth gradient.
- **The wires** (`wire.*`). Six saturated signal colours, one per wire, used only for that wire: its cable, its legend control, its pulse, its panel marker and the lamp of the socket or unit where it meets a workspace. No other element uses a wire colour. Two sockets on the workspace's connection strip, SSH and T3 Code, belong to no wire, and their lamps are window light.

**Other makers' marks.** Four agents in the T3 Code rack are shown by their makers' marks, and those four marks are the only things on the Rig drawn in colours that are not its own. A mark is flat, in facets where its maker blends one colour into another, and is lit on a dark screen with a thin edge of its main colour. No maker's colour may come close to a wire's: Codex has its blues and not its lilac, which is the model exchanges wire's. Before the rack has power a mark is bone or iron on its unit's own paint, and when its screen is dark it is slate. The colours are the `mark` tokens at the head of this document, and `design/briefs/cabin.md` says where in each mark they stand. Every other mark on the Rig, Kiroshi's and NATS's among them, is in the Rig's paint. Whether each maker allows its mark to be used this way has not been checked.

Two focus treatments replace paint on parts that are out of focus. `focus.line-drawing` is the tint of the pale line drawing used in the level, part and workspace views: an unfocused face takes 8% of it over what is behind, and its ink is a hairline at 32% strength, half the width of a focused line. `blueprint.*` is the dark blueprint of the wire view: a flat navy fill, a slightly darker ground, pale blue line, and dim blue windows.

**What carries the subject.** In a part's view, at a landing stop and in the workspace container's steps, the focused thing stands or hangs on something, and that thing is not left as faint as the rest. What carries it is the body it is fixed to in the scene, with the lines it hangs by. A body's declaration in the scene may name that body by its part's slug, in the optional field `fixedTo`. Where it names none, what carries a part is the part the parts list says it is on. `fixedTo` chooses three things and nothing else, which are the body whose ink takes the step, the body whose faces take the quarter of their own paint, mixed as the `unfocused-line` section of `docs/technical-designs/the-scene.yml` says, and the body whose shadow is drawn at a half. It does not change the parts list, the words, or where a body is placed. The parts list follows the notes, and the notes say which role runs a thing or which set it belongs to, which is not always the body that holds it. Leg 01's role runs Xolotl and the hull holds it at the prow, so Xolotl's body declares `fixedTo: "keel"`, and the piece that draws the carrier has to write that declaration for its picture to be right. The table under this paragraph lists every body that declares one. It is drawn one step stronger than the rest of the unfocused Rig and weaker than the subject: its ink at 60% strength and three quarters of a focused line's width, its faces taking a quarter of their own paint over the colour already behind them. A line the subject hangs by, such as a sling, is one stroke along the line at the same 60% strength. It is at least 2 CSS pixels wide at the window its frame set is made for, which is 5 pixels of the frame in the desk set and in the phone set, and 2 CSS pixels in the live scene. Where a sling crosses in front of the subject, that length is drawn as unfocused ink is, a 0.75 CSS pixel stroke at 32% strength. On a canvas without a stencil it takes no step: its stroke is not drawn, and what remains is the rope itself in the opaque line-drawing fill of every unfocused part, with no contour, as the `unfocused-line` section of `docs/technical-designs/the-scene.yml` says. At three quarters of a line's width a sling was under half a pixel on the page, and the opened cabin read as hanging from the registry's feed beside it. That step needs the canvas's stencil attachment: where the canvas has none, the carrier's ink and faces are drawn as every unfocused part's, with the hairline contour and the opaque line-drawing fill, and only its shadow at a half sets it apart. The carrier's faces take their own paint and not a share of `focus.line-drawing`, because that tint is close to the sand's colour: on sand a carrier with plain faces, the hull under Xolotl or the deck under a rack, could not be told from the rest of the line drawing. A quarter is enough to see a pale deck on sand and little enough that a dark mast stays behind its landing. So a landing stands on a mast that is seen, the container's lifting bar hangs from four slings that are seen, and Xolotl's neck rises from the point of the hull's deck, which is seen. Only the carrier takes the step, not what carries the carrier. A part drawn on several carriers takes the carrier of the copy the view shows. A Workbench landmark is one part drawn twice, as a cut plate on its rack and as hardware on the deck, and its view frames the hardware, so what carries it is what the hardware stands on. Where the carrier stands in front of the subject it stays at the unfocused strength there, so it never competes with what it carries. A level's view and a wire's view have no carrier: a level is the subject whole, and a wire's route is.

Each row was decided from a render of the part with each candidate drawn in focus beside it, apart from the container's three, which were read off its approved drawings. The last column is the piece of work that writes the declaration. A part that is not in the table declares none, and the parts list is right for it.

| Part | The parts list puts it on | `fixedTo` | What the render shows | Piece |
|---|---|---|---|---|
| Xolotl | Leg 01, whose role runs it | `keel` | The neck stands on the point of the hull's deck. Leg 01's hip is metres to one side | 07 |
| Menagerie crane | Leg 04, whose role runs it | `overlay-deck` | The tower stands on the deck's corner. Leg 04's shoulder is beside its base and not under it | 05b |
| Beholder, Boat, Deck horn, Seek light | The rack that carries its plate | `bench-deck` | The stalk, the davits and the two stands rise from the deck. The rack is at the frame's edge or out of it | 04 |
| Devcontainer frame, connection strip | Cabin, which is the bank on the rack | `new-cabin` | What a cabin carries is drawn once, in the container on the hook. The bank is a different body at the frame's edge | The container |
| The six racks | Cabin | `devcontainer-frame` | Each stands in a bay of the frame | The container |
| Wyrwood roots, identity keypad, loose end | Cabin | `group-connection-strip` | All three are on the strip | The container |

Text over the scene always sits on paper or on the blueprint surface, or carries a paper halo wide enough to hold a 4.5:1 contrast against the brightest and darkest pixels behind it. A wire's colour is never the only thing that names it: the legend, the panel and the callouts carry the wire's name.

The interface has no status colours. A loading, unavailable or failed state is written in words on paper with an icon.

## Typography

Three faces, each with one job.

- **Syne, weight 800,** for the title, level names and plate headings. It is wide and heavy with odd joins, which suits a weird machine, and it is set tight and large. The wordmark is the word WYRD set in this face, and it is the only company mark on the site.
- **Instrument Sans, weight 500,** for every sentence: blurbs, plate text, panel steps and reading pages.
- **Martian Mono** for names and measures: part names in callouts, the altimeter, the wire legend, altitudes, file paths and commands. Part names are set in capitals with open tracking; paths and commands keep their case.

`display-hero` is the arrival title and `display-level` is the name of a level or a landing. On a desktop the Rig fills the window and the words stand on the picture, in the room it leaves, so each has a set size and is not fluid: 120px and 36px, and in a window narrower than 1280px 96px and 28px. The title takes its `-sm` size, 72px, in a window lower than 640px as well. On a phone they take their `-sm` sizes. `docs/features/the-climb.yml` has how the words are laid out. Body text is never smaller than `body-sm`, and names never smaller than `label-name`. Reading pages set `body-md` at the `measure` width.

Lettering painted on the Rig itself (leg numbers, host roles, workspace names, the stencil, WYRD on the keel) uses Syne for numerals and the wordmark and Martian Mono for names, in ink on bone or bone on a painted panel.

## Layout

The Rig is designed for a desktop viewport, which it fills edge to edge in every view. Page furniture sits on a 4px spacing scale. Round the view on a desktop it stands `margin-view`, 40px, from the sides and 24px from the top and the foot, and in a window narrower than 1280px 24px and 16px. In one lower than 640px it is 16px from the top and the foot at any width. That is what the pictures leave: at Prove the words have 328px beside the lifeboats. A reading page on a desktop has a `margin` of 56px, and a phone has 16px everywhere.

- **Top left:** the wordmark. **Top right:** the three modes, Climb, Wires and Manifest.
- **Left edge:** the altimeter.
- **Bottom left:** the level's two names and one sentence, above the wire legend.
- **Right side:** the plate, or a wire's route panel. One at a time.
- **Callouts** stand in two columns either side of the Rig, joined to their parts by a hairline leader with a dot at the part. A view shows seven callouts at most; what does not fit belongs in a plate.

The Rig is composed off-centre in level views, toward the side away from the text, so words sit over sky and ground and the machine is not covered. Callouts keep clear of the altimeter, the level's names and each other: a callout that would cross one of them moves to the other column. A callout stands on the side of the frame its part is on, so no leader runs the width of the view. A leader does not cross a part that is in focus. In a part's view and the workspace container's, the subject stands against sky or open ground: the camera is placed so that no leg, shadow or scaffold of the line-drawn Rig lies behind it.

A phone shows an abbreviated Rig from authored frames in its own upright layout, and every reading page in full.

- **Bottom:** a dock with the three modes, in reach of a thumb. The Wires mode shows the six wire colours.
- **Right edge, mid height:** the altimeter as five numbered chips, 44px square. On the mast they become the five landings.
- **Top:** the level's two names and one sentence, over sky. Nothing at the top is a control.
- **Callouts** are one-line name tags in `label-name`, five a view at most, standing on open ground or sky beside the part. A control names how many more parts the view holds.
- **A plate, a route panel and the workspace container's steps** are a sheet that rises from the bottom with the thing still in view above it. Pulled up, the sheet is the page at the thing's address.
- **On its side,** a phone shows the reading layout: the view as a still beside its words.

The first phone view can be used within 350 KB. Each further view loads when the visitor reaches it and is under 160 KB, and a visitor who climbs the whole Rig has loaded under 1.8 MB. Held views are sharp stills, and the climb cross-fades from one to the next. The phone's pictures are 780 pixels wide. `docs/technical-designs/frames.yml` derives these limits, and the first rendering of the phone's frames from the scene came in well inside each.

## Elevation & Depth

The scene carries all the depth. The page furniture is flat: paper tags with a 1.5px ink border, no shadows, no blur, no translucency apart from the route panel's ground.

In the scene, depth is drawn five ways.

- **Three flat tones.** A surface is lit, half-lit or shaded according to its angle to the sun, at 100%, 70% and 41% of its paint, with no gradient within a tone. The hemisphere light tints the shaded tone toward the sky's violet.
- **Ink outline.** A line in ink is drawn wherever depth or surface direction changes sharply: silhouettes, creases and the joins between parts. Its weight is 1.5 CSS pixels at any distance and at every device pixel ratio, it is antialiased, and it fades out toward the horizon. The silhouette of a painted part against sky, ground or a line-drawn part always carries it. A crease inside a part carries it only where the crease is at least 12 CSS pixels long in the view, so detail that is small or far away does not clog into black. Lettering, windows and engraving are paint and carry no outline of their own. Cables, lights and the sky carry no outline.
- **One cast shadow.** The low sun throws one long, flat shadow of the whole Rig across the plain. A shadow is as strong as the focus of what casts it, piece by piece: whole for what is in focus, a half for what carries the subject, and a quarter for the rest of the Rig that a view puts out of focus, so no dark shape lies on the sand without a body to cast it. It is still one flat shadow: where shadows of different strengths fall on the same ground, the ground takes the strongest of them and never their sum, so no place is darker than the whole Rig's shadow was. The piece is the slot that takes the focus, as `docs/technical-designs/the-scene.yml`, `focus`, defines it. That is mostly a whole mounted part, and where a stop names one joint of a part it is that joint, so at Prove Boat's lifeboats cast a whole shadow and its plate on the rack a quarter. When the focus changes, each slot's shadow eases to its new strength with `focus-change`, as its paint does.
- **Haze.** Distant ground, mesas and the horizon lights fade into the horizon colour.
- **Light.** Windows, lanterns, Xolotl's eyes and mouth, Beholder's iris, Wyrwood's fruit and the wires are unlit pure colour with a soft halo. At night they are the picture.

## Shapes

Corners are square: callouts, plates, panels, buttons and the altimeter's ticks. The only round elements are the step markers on a traced wire and the short rounded swatch of a wire's legend control.

The Rig is built from engineered forms: box beams, drums, tanks, plates and lattice. Each landmark is recognisable from its black silhouette alone.

A part is finished when, at the nearest view any part of the site gives of it:

- **No facet shows on a curve.** A drum, tank, dish or sphere has a smooth silhouette and smooth tone steps.
- **No large face is bare.** No unbroken flat face covers more than a tenth of the frame without a seam, a fixing, a vent, lettering or wear drawn on it.
- **Hard edges carry the line.** Edges are bevelled enough that the ink line along them is continuous.
- **Its pieces differ by shape.** Where a part is a group of pieces, as the units in a workspace's rack are, each piece is its own machine with its own silhouette. Boxes that differ only in colour are not finished.
- **Painted lettering is readable or absent.** Lettering on the Rig is drawn only at a size that reads in that view. Names are the callouts' job. The workspace container is the exception, by the operator's choice: its side, its lifting bar, its frame, its racks and their units and its connection strip carry painted names, in the display and the label faces, and `docs/features/joints-and-fittings.yml` says where each has to read.
- **Edges are clean.** Geometry and ink are antialiased; nothing stair-steps or shimmers when the camera moves.

## Motion & Micro-interaction

The Rig moves the way a machine and a camera move. The page furniture barely moves at all.

- **The climb** has no duration of its own. The camera's place on its path is a function of the scroll position, eased toward it, so the page scrolls with the browser's own physics.
- **Flights** between places the visitor chooses (a part, a wire, the manifest, a level picked on the altimeter) move on `flight`'s curve. A flight's time follows how far the picture travels, between a shortest and a longest time, and `flight`'s duration is the time halfway between the two: 1350ms while they are 0.9 and 1.8 seconds. A new choice made mid-flight redirects it from where the camera is. No move the scene animates, a flight, a redirect, a retrace or the return from a turn, takes less than 0.4 seconds; a drag follows the visitor's hand and has no least time. `docs/features/moving-between-places.yml` gives the measure, the two times and what happens when a move is interrupted.
- **A turn.** On the desk a drag turns the live view round its subject, through a set arc each way and no further, and one action brings the authored view back. It is the only freedom the camera gives: there is no tilt, zoom or pan, and every place keeps its one authored view. The same feature document gives the arc.
- **Focus changes** (paint to line drawing, dusk to blueprint) cross-fade with `focus-change`.
- **The walk** is a five-legged gait with planted feet: a foot on the ground does not slide. Arriving, the Rig is in view from the first paint and takes one last step, in which each foot lifts once and settles in turn. Left alone at the ground it walks on into the night with no caption, and a visible control stands it still.
- **The workspace is put together** in twelve steps. A thing that arrives is drawn as an outline in window light, fills with paint from the bottom up, and then rolls straight into its place; the side turns once on its hinge. It never starts by itself, one press plays it and any press pauses it. `docs/features/the-workspace-opens.yml` has the steps.
- **Nothing flashes** three times or more in any one second, at any spot on the picture. The same document says how it is counted. A light that comes on to say that something happened comes on once and stays.
- **The pulse** travels each run of a wire's cable at one constant speed across the picture, seven tenths of the picture's width in a second, so a long run takes longer than a short one. It takes at least 0.6 seconds on a run, so a short one is still seen, and it does not wait for cable that is outside the picture. When the view turns or the window changes size it goes on from where it is, at the new picture's pace, and never starts again.
- **Callouts** enter with `callout-enter`, staggered by 120ms and capped so the last arrives within a second. **The plate** uses `plate-enter` and `plate-exit`. **Controls** respond with `control`.

Under `prefers-reduced-motion: reduce` the camera cuts between places with a cross-fade, the Rig stands still, a wire's route appears lit from end to end without a travelling pulse, and the workspace container shows the still of the step that is chosen, with all four agents lit and nothing to play. Every piece of content is reachable in that state.

## Voice & Content Strategy

The site reads like an engineer's field manual for a real machine. `design/copy/voice.md` shows each rule kept and broken in this site's own material.

- **Tone of voice:** plain, exact and dry. Concrete nouns carry it: a dog-headed gateway or a tree rooted in a brass vault is strange enough stated flatly. No marketing adjectives, no jokes, no exclamation marks.
- **Literal:** the Rig's vocabulary is used literally. "Leg 02 carries seven pods", never "leg 02 represents a host". Copy about the stack never narrates the interface.
- **The machine first:** descriptive text is in the third person, active, with a part of the stack as its subject. Imperatives are for controls and the one hint line. The site does not say "you".
- **Truth:** every statement rests on a named passage of the foundation survey in `docs/foundation/`, and every sentence in the copy carries that source. Nothing is rounded up, and a gap in the stack is stated as a gap.
- **Capitalisation:** sentence case in headings, controls and plates. Part names in callouts are set in capitals by the type style, not typed in capitals.
- **Terminology:** one name per thing, by the `naming` rule in `docs/concepts/the-rig.yml`. A level carries both its names, the Rig's and the stack's: "Cabins · Workspaces". Product and tool names keep their own spelling and case: Xolotl, Wyrwood, T3 Code, `kanban-md`.
- **Spelling:** British, as in most of the foundation notes, with no comma before "and" in a list.
- **Control labels:** a verb and its object in three words at most, in words that fit any input: "Select" and not "click" or "tap". "Trace events", "Play the steps", "Stand still".
- **A wire's title** is its question, asked with "How", "What" or "Where", in sentence case, with no question mark: "How a browser reaches a workspace". A step's title is the name of the part it is at.
- **Empty, loading and failed states:** say what is happening and what the visitor can do: "Drawing the Rig", "This browser cannot draw the Rig. Every level, wire and plate is here to read."
- **Numbers and units:** altitudes in metres with a space ("34 m"); counts as numerals; dates as `2026-12-01`.

## Components

- **Callout:** a part's name in `label-name`, with at most one line in `body-sm` beneath, on a paper tag with a 1.5px ink border, joined to its part by a 1.5px ink leader ending in a 4px dot. At the five landings and the mast on a phone, 1.5px of paper runs along each side of the leader and rings the dot so the line can be followed among the ropes. In the wire view it uses the blueprint pair.
- **Plate:** a paper panel 430px wide: a kicker in `label-meta`, the part's name in `headline-read`, where a word too long for the plate is broken with a hyphen, one sentence in `body-md` that pairs the part's body on the Rig with what it does, then labelled rows separated by hairlines, and a close control on the kicker's line. The rows' labels are in `label-meta` as well. The rows are What it is, the plain statement with no Rig words; Carried by; Wired to; and Source, each repository the part is defined in, linked at its short revision, and the foundation note. A last line gives the survey date.
- **Route panel:** a plate in the blueprint pair holding a wire's question, one sentence, and its numbered steps. A step is a button.
- **Altimeter:** a vertical ink rule with a tick, a name and an altitude for the ground and each level. The current level's tick is longer and heavier and its name is set in full ink; the others are muted.
- **Wire control:** a swatch in the wire's colour and the wire's name in `label-name`. The chosen wire's swatch lengthens and its name goes to full weight; the others dim.
- **Step marker:** a 30px disc with a numeral, placed on a traced wire at each step.
- **Marker and its name:** a marker shows where a thing is in a picture, and a name beside it says what the thing is. Names on a picture are few, because the plate or the step list beside the picture already carries every name. Placing them is a fixed rule with four places to try, never a search.
  - **Which markers carry a name.** A part's marker does. On a wire, a step's disc carries its numeral and no name. A step's name stands beside its disc only when the step is the chosen one, or when its marker is an edge marker. A wire shown with no step chosen names only its edge markers.
  - **An edge marker shows its direction on itself.** The sign that a thing lies off the picture is part of the marker and never part of its name, so it needs no room of its own and is shown whether or not the name is. A step's edge marker is its disc with a solid arrowhead 6px long inside the disc, against the rim on the side toward the thing, in the numeral's colour; the numeral keeps its place. A part's edge marker is an arrowhead of the dot's size, in the dot's paint of paper with an ink outline, pointing toward the thing, in place of the dot. It shows on a light ground and on a dark one, as the dot does. No edge marker is ever drawn as a plain disc or a plain dot.
  - **Where a name stands.** It takes the first of four places that fits, in this order: right of its marker, left of it, above it, below it. Each is 4px from the marker. Right and left are level with the marker's middle. Above and below are centred on the marker and then moved sideways as far as it takes to stay inside. A place fits when the whole name is inside the clear area, which is the part of the picture nothing covers and so, on a phone, the part above the risen sheet, and when it keeps 2px from every marker and from every name already placed. The chosen step's name is placed first, then the edge markers' names in step order.
  - **Where no place fits.** The name is left out and the marker stands alone. An edge marker still shows its direction, since that is on the marker. A picture with a name left out is a correct picture, since the step list names every step and the plate names the part.
  - **Markers keep apart.** No two markers touch: there is at least 8px between any two, and where two things are closer than that in the picture the later one's marker stands aside, joined to its place by a 1.5px leader ending in a 4px dot, as a callout is.
  - **When a name moves.** Names are placed when the picture is shown, when the chosen step changes, when the window changes size and when the sheet comes to rest. While the sheet is being moved a name keeps the place it has for as long as that place still fits, and takes the next place that fits only when it stops fitting, so a name does not change sides back and forth under a thumb.
- **Tool tag:** a tool's name beneath it on its rack, in Martian Mono. In the rack's own view it is an HTML label set at the tool, on a paper tag with no leader, and all of a rack's tags show at once. From farther off it is lettering painted on the Rig.
- **Button:** ink on paper or paper on ink, square, 44px high, its words in `label-name`. `Open plate` is 36px high where it stands on the picture, because the room beside the lowest names has no more.

Every control has a visible focus ring: a 2px ink outline offset by 2px on paper, and a 2px `blueprint.on-surface` outline in the wire view.

## Do's and Don'ts

- Do draw every surface a view can frame: seams, fixings, lettering, wear. Use flat shapes and ink lines for that detail.
- Don't use photographic textures, gradients within a surface, gloss, bloom over the whole frame or depth-of-field blur.
- Do keep the ink line steady in motion: no shimmer, no doubled lines, no breaks.
- Do give each part one paint and keep it in every view.
- Don't use a wire's colour for anything but that wire.
- Do keep callouts to seven a view on a desktop and five on a phone, and let the plate carry the rest.
- Don't put text on the scene without paper, the blueprint surface or a halo behind it.
- Do compose so the machine is never under the words.
- Don't draw anything on the Rig that the foundation survey does not name.
- Don't add sound, a preloader that covers the page, a replaced cursor or scroll that the visitor does not drive. The one exception is the climb, which carries a page that has come to rest between two stops on to a stop.
