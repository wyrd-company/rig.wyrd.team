import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const here = fileURLToPath(new URL(".", import.meta.url));
const boards = fileURLToPath(
  new URL("../../../public/storyboards/", import.meta.url),
);
const font = execFileSync("fc-match", ["-f", "%{file}", "sans"], {
  encoding: "utf8",
}).trim();
const paper = "#f6ecd4",
  ink = "#1c1a30";
for (const d of [1, 2]) {
  const size = 1440 * d + "x" + 900 * d;
  const folder = join(here, "comparisons", "dpr-" + d);
  mkdirSync(folder, { recursive: true });
  const scene = (name, method = "contour") =>
    join(here, method, "dpr-" + d, name + ".webp");
  const cell = (src) => [
    "(",
    src,
    "-filter",
    "Lanczos",
    "-resize",
    size,
    "-background",
    paper,
    "-gravity",
    "center",
    "-extent",
    size,
    "+repage",
    ")",
  ];
  const write = (name, args) =>
    execFileSync("magick", [
      ...args,
      "-quality",
      "94",
      join(folder, name + ".webp"),
    ]);
  for (const [view, ref] of [
    ["cabin", "j/workspace.webp"],
    ["xolotl", "j/specimen.webp"],
    ["legs", "i/stills/02-legs.png"],
  ]) {
    write(view, [scene(view), ...cell(join(boards, ref)), "+append"]);
  }
  write("ink-methods", [scene("legs", "original"), scene("legs"), "+append"]);
  const crop = (input, x, y) => [
    "(",
    ...input,
    "-gravity",
    "northwest",
    "-crop",
    120 * d + "x" + 98 * d + "+" + x * d + "+" + y * d,
    "+repage",
    "-filter",
    "point",
    "-resize",
    "400%",
    ")",
  ];
  const header = (label) => [
    "(",
    "-size",
    480 * d + "x" + 58 * d,
    "xc:" + paper,
    "-fill",
    ink,
    "-font",
    font,
    "-pointsize",
    21 * d,
    "-gravity",
    "center",
    "-annotate",
    "0",
    label,
    ")",
  ];
  const table = [];
  for (const [part, x, y, rx, ry] of [
    ["Vault", 744, 465, 563, 541],
    ["Leg", 1192, 568, 855, 573],
  ]) {
    table.push(
      "(",
      ...header(part + " · original"),
      ...header(part + " · contour"),
      ...header(part + " · storyboard"),
      "+append",
      ")",
      "(",
      ...crop([scene("legs", "original")], x, y),
      ...crop([scene("legs")], x, y),
      ...crop(cell(join(boards, "i/stills/02-legs.png")), rx, ry),
      "+append",
      ")",
    );
  }
  write("line-4x", [...table, "-append"]);
}
