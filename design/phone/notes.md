# The Rig on a phone: notes

Storyboard: `public/storyboards/phone/` (served by the local development server at /storyboards/phone/). The sources are in this folder: `frames/` holds the phone screens as HTML over renders, `model/` is the sketch model re-aimed upright, `capture.mjs` captures and measures the frames, and `vidshoot.mjs` and `vidcap.mjs` make the video.

**The concept.** On a phone the Rig is a climb through ten held views rendered ahead of time and scrubbed by the page's own scroll. The level's names sit at the top over sky, part names stand as tags on open ground, and every control sits in a bottom dock and a right-edge altimeter that one thumb can reach. A part, a wire or the cabin opens a bottom sheet with the thing still in view above it. The phone cuts look-round and walk-on, keeps every level and wire, and cuts no words.

## Decisions

- **Modes move to a bottom dock** (Climb, Wires, Manifest), because the top of an 844 px screen is out of a thumb's reach. The Wires tab carries the six wire colours, so the legend is present at arrival.
- **The altimeter is five 44 px chips on the right edge, at mid height,** where a right thumb rests. The chips show numbers only, and the level's two names are in the caption. On the mast it becomes the five landings, plus a chip back down to 03.
- **The caption (both names and one sentence) is at the top, over sky, with a paper halo.** Nothing up there is a control. Where the scene behind it is too busy (the landings), the caption sits on paper.
- **Callouts become one-line name tags, five a view at most,** placed on open ground or sky beside the part with the DESIGN leader. Two columns do not fit in 390 px. The callout's second line moves to the plate, and the level's other parts are in "N more here".
- **Level 01 is seen whole from the quarter where all five legs separate (about 252°), with its tags on the ground beneath the feet.** The feet stand on a 68 m circle, so no upright frame shows five legs large.
- **The plate is a bottom sheet.** Half up, the plate; pulled up, the part's page at its address. It closes by ×, a drag down or the browser's back, since opening it pushes the part's address. The view above is reframed to keep the part in sight.
- **Only the eight landmarks get their own close view.** Any other part opens its plate over the held view with its tag inked. This is the main abbreviation: one frame per landmark, not per part.
- **Wires: six named 52 px controls in the sheet.** Choosing one plays its authored trace once. The route panel is a blueprint sheet with five 44 px step discs (the 30 px markers on the route only show position), and the route stays in the top 60% while the steps are read. A step off the frame gets an edge marker ("GitHub →").
- **The cabin opens top to bottom** (shell, modules, crates), which suits an upright frame. The five start-order steps are chips, and each step tags only what it sets out.
- **The mast's five landings are five holds of the climb.** The camera spirals within an 80° arc on the sun side, so the Wyrwood crowns never block it. The lanterns behind each landing are chips in thumb reach.
- **The manifest holds the pulled-apart Rig still above a list** with sticky level headers. The search field is at the bottom, and a row flies to its part.
- **The arrival plays the Rig's last steps once (about 3 s), then holds.** "Start the climb" is the visible control for the swipe.
- **Landscape is the reading layout:** the held view as a still beside its words, with level steps, and "Turn upright to climb". A second, wide render set would double the bytes for a pose few visitors use.
- **Gestures are vertical scroll (the climb), tap, and a drag down on the sheet.** Each has a visible control: altimeter chips, "Start the climb" and "Climb the landings", and ×. Pinch-zoom is left to the browser. There is no horizontal drag.
- **Level titles are 36 px, not the 44 px `display-level-sm`,** because "Workspaces" at 44 px overflows 358 px (see the questions).

## Each desktop view on a phone

| View | Phone | What a live scene would add | What it would need |
|---|---|---|---|
| Arrive | Authored clip, ~3 s, once; then a still | A walk-in at any screen size | WebGL holding frame rate on a phone |
| Climb | Authored frames scrubbed by scroll: ten holds and the flights between them | A continuous path; framing per screen ratio | Same |
| Look round | **Cut.** Each hold is framed from its best upright angle. No words lost. | The arc itself | A live scene, or 5–7 frames per hold |
| Focus a level | Baked into each hold | Live cross-fades | — |
| Select a part | Landmarks: an authored close view. Others: the plate over the held view | A framed view of every part | A live scene, or a frame per part (100+) |
| Open a cabin | Authored clip, stepped by the start-order chips | — | — |
| Trace a wire | Six authored clips, played once, plus a still per step | The pulse moved to any step smoothly | — |
| Climb the mast | Authored frames: five holds | — | — |
| Pull apart | Authored clip, once, then a still | — | — |
| Walk on | **Cut.** The ground stays at dusk with the Rig standing. It carries no words. | The night walk | A long loop clip, or a live scene |
| Read without the Rig | Kept in full, with a still | — | — |
| Show a gap (wires) | Part of the telemetry trace. Not drawn in a frame here. | — | — |

**What the phone gives up:** turning round the Rig, the night walk, a framed view for each non-landmark part, a continuously moving pulse, and the climb in landscape. Every word remains.

## What this asks of the 3D work

- **Views to render** (1170 × 2532 per hold, plus flights between neighbours at 780 × 1688). The cameras, in the sketch model's units, are in `model/shots-phone.json` and `model/shots-holds.json`.
  - Ground: pos 8, 2.5, -235 → 0, 44, 0, fov 30.
  - 01: -74, 12, -228 → -3, 21, 0, fov 40.
  - 02: 50, 38, -104 → -3, 33, -2, fov 30.
  - 03: 30, 58, 48 → -4, 37, 0, fov 30.
  - 04: 46, 46, 66 → 0, 52, 0, fov 36.
  - Landings: 34 m out from the mast, at 45° plus -40°, -20°, 0°, 20° and 40° (Frame to Merge), 6 m above each landing, fov 34.
  - Cabin open: 22, 33, -58 → -0.6, 28, -13.8.
  - Events wire: 66.5, 44, -95 → 6.5, 15, -3.
  - Pulled apart: 190, 175, -240 → -6, 40, 8, fov 28.
  - Eight landmark close views: Xolotl is 52, 27, 34 → 15.5, 21, -3. The other seven are not yet framed.
  - Five more wire traces.
- **Export with every frame the screen position of each part's anchor** (as `model/shoot.mjs` writes `anchors.json`). Tags, leaders and tap targets are laid from it in HTML. Without it, a part cannot be tapped on the picture.
- **Upright, the model must:** carry the five landings on a spiral ladder (added to the sketch for this work: `model/rig.js`); keep the out-of-focus line drawing pale enough for the halo captions over the upper Rig; and frame the GitHub light off-screen for the events wire (handled with an edge marker).
- **Bytes, from one measurement:** this storyboard's video is 23 MB for 51 s at 780 × 1688 (H.264, CRF 22), about 0.45 MB a second with the furniture baked in. At that rate a 1.2 s flight is about 0.5 MB, and a hold is about 250 KB as a 1170 px WebP (not measured). Ten holds, about twenty flights, six traces, the cabin and eight landmarks come to roughly 15 MB, streamed view by view, with the first view under 300 KB. That needs a budget decision. Halving it means lower-resolution flights (holds stay sharp) or crossfades in place of flights.

## What I could not show

- The phone's own browser bars: frames are the 390 × 844 page viewport. The keyboard over the manifest search is not shown either.
- The fifth rack, the hoists, the pennants, the Kaizen locker, owner marks and the identity keys: they are not in the sketch model, so no tag points at them. They are named in "more here" and the landscape list.
- Five of the six wire traces, the telemetry loose end, and seven of the eight landmark close views.
- Frame times or bytes on a real phone. The finish of the line drawing at phone scale comes from the sketch model, not from the proof.
- Left-handed use: the altimeter is on the right.

The frames were measured by `capture.mjs`: the smallest text, the smallest target, fixed controls above 250 px, and contrast. Contrast was sampled behind each text line with the text hidden and its halo kept, taking the 2nd-percentile pixel, which is pessimistic. All 17 frames pass. Inline text links in reading pages are exempt from the 44 px target rule, as WCAG's inline exception allows.

## Questions for the design lead

1. Can `display-level-sm` drop to 36 px on a phone? At 44 px, "Workspaces" does not fit in 358 px.
2. Is a plate over the held view, rather than a framed view of its own, acceptable for every part except the eight landmarks?
3. Is landscape as a reading layout, with no climb, acceptable? Or do you want a wide render set?
4. Should the altimeter follow the hand (a setting, or mirrored), or stay on the right?
5. Recommendation, for the operator: the phone uses authored frames only, even where a phone could hold the live scene, so there is one phone path to build and test.
