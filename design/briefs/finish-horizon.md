---
level: horizon
allowances: # triangles in the body, shown or not
  horizon-github: 730
  horizon-models: 730
  horizon-discord: 1050
  horizon-registry: 600
  horizon-r2: 640
---

# Finish brief: the horizon, the plain and the night

You are finishing the horizon level, which is five lights, and what no part owns: the plain and its stones, the mesas, the sky, the night, and the wash on parts that are out of focus. `design/briefs/finish-rules.md` says what finished means. This says what each thing becomes. Piece 07 builds all of it.

One sheet goes with this: [the night, the wash and the five lights](https://assets.wyrd.foo/rig.wyrd.team/issue-32/briefs/finish-horizon.png). Its pictures are renders of the scene with the changes below tried on it, so they show what to expect. The rest of the Rig in them is not finished yet.

## What it is for

Everything here is behind something. By day the plain is quiet, to set off the Rig. At night the Rig's windows and wires carry the picture, and the plain falls back. The lights say that five things the Rig depends on are somewhere else.

So most of this brief is about what to leave alone.

## Where each light is seen

Measured on the scene at `b23a6c6`, where a light is only its lamp. Each cell names the view, by the scene's own name for it, and the lamp's size there: the side of a square with the area of the box round it, in pixels.

| Part | Desk, in paint | Desk, any | Phone, in paint | Phone, any |
|---|---|---|---|---|
| `horizon-github` | `wire-events` 64 | the same | `ground` 27 | `cabins` 28 |
| `horizon-registry` | `ground` 30 | `wire-events` 59 | none | `part-crane` 21 |
| `horizon-discord` | none | `part-seek` 32 | none | `part-seek` 24 |
| `horizon-r2` | none | `Prove` 12 | none | `Prove` 9 |
| `horizon-models` | none | none | none | none |

A metre is 9 pixels at most in paint, at `wire-events` on the desk. The new body is 17.6 m tall and 7.6 wide, so it is about 160 pixels tall there. Every light is always small by the rules. Three of the five are in no painted picture at all, and are seen painted only in the live scene. **No held picture shows the models' light in any way**, so for the pull request turn a view until it is seen. In others a light is behind something, and the finish table says where.

## The five lights

**Bare today:** five balls. Two are told apart by colour, and three not at all.

Each is **a lamp with a cap over it and a mark under it**, as a beacon at sea has a shape that names it by day. The lamp and the cap are the same on all five. The mark is what tells them apart, so it is a shape that reads from every side, and it is not a logo.

Metres, with heights from the middle of the lamp. The cones and the drum are 20 sides round:

| Piece | Body | Paint |
|---|---|---|
| Lamp | The ball that is there, 3.59 in radius, with 20 sides round and 10 bands. Its size does not change, because the cables are measured from it | Window light |
| Cap | A cone from 2.9 to 5.5, 3.8 in radius at the foot and 0.6 at the top. A pin on it 0.3 in radius, from 5.4 to 6.6, 8 sides | Slate |
| Stem | 0.35 in radius, from -3 to -11, 8 sides | Slate |

| Light | Mark | Pieces, all slate |
|---|---|---|
| GitHub | Two cones, point to point | 3 in radius at -5.2, 0.5 at -8, and 3 again at -10.8 |
| Models | Two cones, base to base | 0.4 at -5, 3.4 at -8, 0.4 at -11 |
| Discord | Two balls | 1.8 in radius, at -6.2 and -10, 16 sides and 8 bands |
| Container registry | Three blocks with gaps between them | 4.4 square and 1.9 high, at -5.6, -8 and -10.4 |
| Cloudflare R2 | A drum | 3.2 in radius at -5.8, 2.5 at -10.2 |

- **All five lamps are window light.** GitHub's is the events wire's pink today, and the models' is the model exchanges wire's violet. `DESIGN.md` keeps a wire's colour for its cable, its control, its pulse, its panel marker and the lamp of the socket where it meets a workspace. By day the pink one looked like a second sun on the phone's ground stop.
- **They hang in the air and nothing holds them up.** A mast to the ground was looked at and is not wanted. The registry's would stand behind the workspace container in eleven of its twelve steps on the desk, and the models' would run down the whole of Own.
- **They cast no shadow**, as now.
- Nothing else goes on them: no rail, no ladder, no lettering.

## The plain, the mesas and the sky

**They stay as they are by day.** Two hundred and ten stones, the pale streaks in the sand, two rows of mesas and the bands of the sky are the right amount, and no more is added. The stones are cut stone, so their flats are not facets on a curve. The rule on bare faces does not hold for the sand or the sky, since being empty is what they are for.

**One fault.** The upright edge of a mesa steps by a whole pixel where the camera leans, because the sky pass takes one sample there. Blend it over one pixel. Its level edges are already soft enough and do not change.

## The night

**Wrong today**, seen in test pictures of the scene at night:

- The sky is two flat colours. The mesas, the streaks and the light at the horizon are gone, so it is not the same place. Four of the six night colours `DESIGN.md` gives the sky are not used.
- The stones keep their colours of the day, and are the brightest things on the ground.
- The Rig's shadow keeps its colour of the day, which is lighter than the ground at night. The shadows glow.

**What it becomes** is the same picture after the sun has gone:

| What | At night |
|---|---|
| Sky and ground | Each of the six colours, `sky.dusk-*`, goes to its own `sky.night-*`. The shapes are drawn as by day. The line that mixes two flat colours over them goes |
| Shadow | `sky.night-shadow`, on the same ground |
| Stones | Their three tones at 36% **as they are shown**, as every painted face has: `#463326`, `#372720` and `#2b1e19`. Their material multiplies in linear light, where 0.36 comes out at about 64%, so give it these three colours and not the factor |
| Painted faces | 36%, as now |
| Windows, lamps and wires | As now. They do not dim |
| Ink | As now |

- **`night-horizon` is a darker rose than it was**, `#8a4f70` for `#b0607a`. The old one was the brightest thing in the picture and close to the events wire that crosses it.
- **Night is one number from 0 to 1**, and everything in the table follows it, so that it can fall slowly. The renderer already takes it so. The stage passes only 0 or 1 today, and how it falls is the live scene's piece 08. Mix the colours once a frame, before the pass, and not in the shader for each pixel. The scenery is told only `pose.ground` today, so the call in `stage.js` that this piece may change hands it the same number.
- **By day nothing changes.** With night at 0 the ground stop is the same picture, pixel for pixel, but for the lights and the mesas' edges.
- In a wire's view there is no night, and nothing here applies.

## The wash on parts out of focus

**Wrong today:** the tint is close to the sand's own colour. So a rope or a crane shows against the upper sky and is lost against the sand, and at night it glows.

`DESIGN.md` now has a colour for it by day and one for the night, `focus.wash` and `focus.wash-night`, still at 8%. How far each moves the colour behind it, as a distance in OKLab times 100, where about 2 is the least that is easily seen:

| Behind it | Sky, top | Sky, middle | Sky, low | Horizon | Haze | Ground |
|---|---|---|---|---|---|---|
| Day, before | 3.8 | 1.4 | 0.2 | 0.6 | 0.3 | 0.7 |
| Day, now | 2.0 | 1.4 | 2.0 | 2.6 | 2.3 | 1.5 |
| Night, before, when the sky had two colours | 6.0 | | | | | 3.8 |
| Night, now | 1.7 | 1.3 | 1.3 | 1.3 | 1.3 | 1.4 |

A darker tint would be as even and was tried. It made Own busy, with every rope behind the landing a brown band. This one is quieter than today's in the upper sky, and only just there on sand.

- The wash's strength, the hairline and what the carrier takes do not change.
- **On a canvas without a stencil**, such a face has an opaque fill, `focus.line-drawing`. At night it is `focus.line-drawing-night`. The proof page draws with these too.

## A lamp out of focus has no halo

**Wrong today:** the halo is drawn whatever is in focus, and the lamp is not. So a lantern or a light out of focus is a dark shape inside a ring of light. It is worst at night and in the wires' views.

A halo is drawn only where its lamp is painted. That is every lamp where the view has no focus. It holds for the lights, the lanterns, Xolotl's mouth, Beholder and the masthead light, which all take their halo from `src/scene/scenery.js`.

## What piece 07 needs that its task does not give it

Each of these is needed by something above, and is the orchestrator's to grant:

| File | Why |
|---|---|
| `src/scene/stage.js`, one call | The scenery is posed before the focus is worked out. For the halo it has to come after, and be told which parts are in focus |
| `src/proof/render.js`, the mesas' edge | The task allows only the night and the wash there |
| `tests/scene/hairlines.test.mjs`, one line | It computes the wash from `focus.line-drawing`, and has to use `focus.wash` |
| `docs/technical-designs/the-scene.yml`, `unfocused-line` | It names `focus.line-drawing` as the tint, by day and at night. It becomes `focus.wash`, and `focus.wash-night` at night |

The first belongs to the live scene's pieces while they run. If it cannot be had, everything else here can still be built, and the halo waits.

## What must not move

| Part | Point | What is there |
|---|---|---|
| All five | The middle of the lamp, and `line` at (0, 1.6, 0) | The callout, and the end of the cable |
| GitHub, models | The lamp's radius, 3.59 | The cables run straight for 5.5 m from the pin to be clear of it. `src/scene/wires/span.js` has the figure |
| All five | 0.3 m round the cable, outside the lamp | A cable leaves almost level, toward the Rig. Measured, GitHub's and the registry's pass at least 1.4 m under the cap's edge and 5.7 m over the mark. The models' falls more steeply, and passes 2.4 m under the cap and 4.8 over the mark |

The body is named `lamp`, `cap`, `stem` and `mark`. No two lights are near each other or anything else, so there is no new case to declare.

## Triangles

The lights are 3,750, counted from the pieces above with a tenth on top. The stones are 4,200 more, which no part owns and the finish table may not show. That is 7,950 of the level's 20,000. The rest is not a target.

## What piece 07 builds, in order

1. The night on the ground stop, desk and phone. Nothing else can be judged until it is right.
2. The wash, looked at in `part-xolotl` for sky, `Own` for sand and `container-step-11`.
3. The lights. Look at `manifest` and `wire-events` on the desk, then `part-crane` on the phone, and `container-step-1` there, where only a part of the registry's new mark comes into the picture, in line.
4. The halo and the mesas' edges.

Then check, in the pictures and not in the code:

- At night nothing on the ground is lighter than the ground, but windows and lamps.
- The mesas stand on the same pixels at night as by day.
- The five marks are told from each other in black at 25 pixels to the lamp.
- Turn the ground stop's picture grey. By day the Rig is the darkest thing in it. At night its windows are the brightest.

## What would make this wrong

- Anything added to the plain: a road, a plant, a star, a moon.
- A mark that looks like a company's logo.
- A night in which the sky is what you look at.
