// Both sources keep their aspect ratio. Each cell has the same output dimensions.
import { execFileSync } from "node:child_process";
import { colors } from "../../src/proof/tokens.js";

const originals = {
  ground: "01-arrive",
  legs: "02-legs",
  leg02: "03-leg02",
  xolotl: "04-part",
  cabin: "06-inside",
  events: "10-wire-events",
};
const finish = ["xolotl", "leg02", "cabin", "rack"];
for (const [device, width, height] of [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
]) {
  const size = width + "x" + height;
  function compare(key, reference, group) {
    const cells = [`design/proof/${device}/${key}.webp`, reference].flatMap(
      (file) => [
        "(",
        file,
        "-resize",
        size,
        "-background",
        colors.surface,
        "-gravity",
        "center",
        "-extent",
        size,
        ")",
      ],
    );
    execFileSync("magick", [
      ...cells,
      "+append",
      "-quality",
      "90",
      `design/proof/comparisons/${device}-${key}-${group}.webp`,
    ]);
  }
  for (const [key, ref] of Object.entries(originals))
    compare(key, "public/storyboards/i/stills/" + ref + ".png", "storyboard");
  for (const key of finish)
    compare(key, "public/storyboards/j/anatomy.webp", "signal-moth");
}
