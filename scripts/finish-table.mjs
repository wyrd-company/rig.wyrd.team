#!/usr/bin/env node
import { parseArgs } from "node:util";
import { LEVELS, readAllowances, readShares } from "../tests/scene/finish/allowances.js";
import { measure, triangles } from "../tests/scene/finish/measure.js";
import { SETS } from "../tests/scene/finish/picture.js";
import { readScene } from "../tests/scene/finish/scene.js";
import { print } from "../tests/scene/finish/table.js";

const help = `The finish table: what can be measured of "A part is finished when" in DESIGN.md,
for each part of the Rig, at the held views of both frame sets. It needs the installed
dependencies, and no browser and no build.

  node scripts/finish-table.mjs                         every part, in about 25 seconds
  node scripts/finish-table.mjs rigging                 a level: ${Object.keys(LEVELS).join(", ")}
  node scripts/finish-table.mjs xolotl feet             parts, by their slugs in the parts list
  node scripts/finish-table.mjs beholder --set desk     one frame set: desk (1920 by 1200) or phone (780 by 1688)

It ends with status 1 if a part, a level or the Rig is short, and 0 if not.

What each column says. design/briefs/finish-rules.md has the rules.

  triangles         every triangle of the part, shown at rest or not, in all its copies. The allowance is
                    in the front matter of the level's brief, design/briefs/finish-*.md. A part with none
                    yet is not failed for it. Each level's share is in design/epics/the-parts-finished/epic.md
  nearest view      the view that draws the part largest, painted or in line, and its size there in pixels:
                    the side of a square with the area of the box round its largest copy, inside the frame
  nearest in paint  the same, of the views where it is in focus or nothing is
  bare face         the largest unbroken flat face as a share of the frame, in the painted view where it
                    is largest. Over 10.0% is short. Anything drawn at least 1.5 pixels thick breaks it, and
                    a row of three or more fixings with gaps of 40 pixels or less cuts it along its line.
                    Lettering, which is any ShapeGeometry, takes out its own strokes and no more
  longest curve step
                    the furthest an outline is from the true curve in any view, in pixels, of what that view
                    allows: 0.5 where the part is painted, or 1 where it is line. A radius under 12 pixels is
                    not judged on six sides or more, nor one up to 17 pixels on ten
  most of its limit the step that uses most of what its view allows, where that is another one
  shaded flat       a round shape that shows its flats, and how far its outline is off. The rules ask for smooth
                    normals, so any such shape is short, unless its body says that the flats are meant

An ! is over its limit, so the part is short. Nothing is rounded before it is compared. "accepted at" is
the figure the operator accepted that part at, and it is short as soon as it is worse. Those are listed
in tests/scene/finish/accepted.js. A piece that finishes one deletes its row there.

A shape that is meant to have flats, such as a hex bolt, a lantern, square bar or an angular plate, is not
a curve. Set mesh.userData.flats = true in its body, and that mesh is not judged as one. A shape of five
sides or fewer is never taken for a curve.

It does not say that a part is finished. Whether hard edges carry the line, pieces differ by shape,
lettering reads and edges are clean is for the design lead to score.
Engraving drawn in a texture is not seen, so a face that has only that counts as bare.`;

function stop(message) {
  console.error(message + "\n\n" + help);
  process.exit(2);
}
let options, names;
try {
  ({ values: options, positionals: names } = parseArgs({ allowPositionals: true, options: { set: { type: "string" }, help: { type: "boolean", short: "h" } } }));
} catch (error) { stop(error.message); }
if (options.help) { console.log(help); process.exit(); }
if (options.set && !SETS[options.set]) stop("No frame set " + options.set);

const scene = await readScene(), { parts } = scene;
for (const name of names) if (!LEVELS[name] && !parts[name]) stop("No level or part " + name);
const wanted = slug => !names.length || names.includes(slug) || names.some(name => LEVELS[name]?.level === parts[slug].level);
const results = measure(scene, options.set ? [options.set] : Object.keys(SETS), wanted);
const { text, failed } = print({ parts, counts: triangles(scene), results, ...readAllowances(parts), shares: readShares() });
console.log(text);
process.exitCode = failed ? 1 : 0;
