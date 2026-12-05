import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const paper = "#f6ecd4",
  ink = "#1c1a30",
  font = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf";
const convert = (args, input) =>
  execFileSync("magick", args, { input, maxBuffer: 192 * 1024 * 1024 });
function cell(path, w, h, title, operations = []) {
  const textSize = w >= 1440 ? 30 : 17,
    band = title ? textSize * 2 : 0;
  const args = [
    path,
    ...operations,
    "-background",
    paper,
    "-resize",
    w + "x" + (h - band),
    "-gravity",
    "center",
    "-extent",
    w + "x" + (h - band),
  ];
  if (title)
    args.push(
      "-gravity",
      "south",
      "-splice",
      "0x" + band,
      "-gravity",
      "southwest",
      "-stroke",
      "none",
      "-fill",
      ink,
      "-font",
      font,
      "-pointsize",
      String(textSize),
      "-annotate",
      "+16+8",
      title,
    );
  return convert([...args, "miff:-"]);
}
function sheet(file, grid, cells) {
  convert(
    [
      "montage",
      "miff:-",
      "-tile",
      grid,
      "-geometry",
      "+0+0",
      "-background",
      paper,
      "-define",
      "webp:lossless=true",
      file + ".webp",
    ],
    Buffer.concat(cells),
  );
}
const data = (name) => JSON.parse(readFileSync(name + ".json", "utf8"));
const shot = (name, w, h, title, ops) => cell(name + ".webp", w, h, title, ops);
const crop = (geometry) => ["-crop", geometry, "+repage"];
const story = "../../../public/storyboards/";
const reference = (path, w, h, title) => cell(story + path, w, h, title);
sheet(
  "crease-comparison",
  "2x2",
  ["before-ground", "after-ground", "before-cabin", "after-cabin"].map((s, i) =>
    shot(
      s,
      1440,
      900,
      [
        "Arrival · before",
        "Arrival · after",
        "Opened cabin · before",
        "Opened cabin · after",
      ][i],
    ),
  ),
);
sheet(
  "arrival-detail",
  "2x1",
  ["before-ground", "after-ground"].map((s, i) =>
    shot(
      s,
      720,
      900,
      i ? "Filtered folds and painted keel" : "Original contour",
      crop("690x570+1640+670"),
    ),
  ),
);
sheet("curves", "2x2", [
  shot("final-legs", 1440, 900, "OpenBao vault"),
  shot("final-leg02", 1440, 900, "Leg 02"),
  shot(
    "final-legs",
    1440,
    900,
    "Equator and brass shell",
    crop("525x405+1330+822"),
  ),
  shot(
    "final-leg02",
    1440,
    900,
    "Drum and joint flanges",
    crop("1820x770+520+425"),
  ),
]);
sheet("plain", "2x2", [
  shot("final-ground", 720, 450, "Arrival"),
  reference("i/stills/00-key.png", 720, 450, "Arrival storyboard"),
  shot("final-legs", 720, 450, "Legs and keel"),
  reference("i/stills/02-legs.png", 720, 450, "Legs storyboard"),
]);
sheet("specimen", "2x1", [
  shot("final-xolotl", 1440, 900, "Xolotl"),
  reference("j/specimen.webp", 1440, 900, "Signal Moth"),
]);
sheet("opened-comparison", "2x1", [
  shot("final-cabin", 2880, 1800),
  reference("j/workspace.webp", 2880, 1800),
]);
sheet("tool-callouts", "1x2", [
  shot(
    "final-rack",
    1440,
    450,
    "Upper rail · seven HTML names",
    crop("1440x618+0+73"),
  ),
  shot(
    "rack-lower",
    1440,
    450,
    "Lower rail · six HTML names",
    crop("1440x618+0+73"),
  ),
]);
sheet("plate-names", "2x2", [
  shot("final-legs", 720, 450, "Legs and keel"),
  shot("final-leg02", 720, 450, "Leg 02"),
  shot("final-bench", 720, 450, "Tool racks"),
  shot("final-rack", 720, 450, "Planning, build and release"),
]);
sheet("text-halo", "2x2", [
  shot("before-ground", 720, 450, "Earlier lettering", crop("1290x1180+5+610")),
  shot("final-ground", 720, 450, "Soft paper halo", crop("645x590+2+305")),
  shot("before-ground", 720, 450, "Earlier altimeter", crop("620x540+62+208")),
  shot("final-ground", 720, 450, "Altimeter", crop("310x270+31+76")),
]);
const legs = data("final-legs").bounds,
  ground = data("final-ground").bounds;
const distanceX =
  Math.min(
    ...Object.entries(legs)
      .filter(([k]) => k.includes("callout"))
      .map(([, b]) => b.left),
  ) - legs[".altimeter"].right;
const distanceY = ground[".caption"].top - ground[".altimeter"].bottom;
for (const bounds of [legs, ground]) {
  for (const [i, a] of Object.values(bounds).entries())
    for (const b of Object.values(bounds).slice(i + 1)) {
      assert.ok(
        a.right <= b.left ||
          a.left >= b.right ||
          a.bottom <= b.top ||
          a.top >= b.bottom,
      );
    }
}
const mark = (bounds, keys, dpr) => [
  "-fill",
  "none",
  "-stroke",
  "#b54027",
  "-strokewidth",
  String(2 * dpr),
  ...keys.flatMap((k) => {
    const r = bounds[k];
    return [
      "-draw",
      `rectangle ${r.left * dpr},${r.top * dpr} ${r.right * dpr},${r.bottom * dpr}`,
    ];
  }),
];
sheet("bounds", "2x1", [
  shot(
    "final-ground",
    720,
    900,
    `Arrival · y ${ground[".altimeter"].bottom.toFixed(0)} → ${ground[".caption"].top.toFixed(1)} · gap ${distanceY.toFixed(1)} px`,
    [...mark(ground, Object.keys(ground), 1), ...crop("683x830+0+0")],
  ),
  shot(
    "final-legs",
    720,
    900,
    `Legs · x ${legs[".altimeter"].right.toFixed(1)} → ${Math.round(legs[".altimeter"].right + distanceX)} · gap ${distanceX.toFixed(1)} px`,
    [...mark(legs, Object.keys(legs), 2), ...crop("1280x1660+0+0")],
  ),
]);
sheet("loose-end", "2x1", [
  shot("final-cabin", 1440, 1800, "Opened view", crop("2040x1710+700+0")),
  shot(
    "plug-detail",
    1440,
    1800,
    "Caddy door · telemetry cable and bare contacts",
  ),
]);

sheet("startup", "2x2", [
  shot("define", 720, 450, "Define · stencil approaching the sill"),
  shot("provision", 720, 450, "Provision · key and paired roots approaching"),
  shot(
    "define",
    720,
    450,
    "Three cut-outs in the arriving stencil",
    crop("1040x670+1460+1030"),
  ),
  shot(
    "provision",
    720,
    450,
    "The key rises and both roots slide home",
    crop("980x780+750+950"),
  ),
]);

sheet("cabin-framing", "2x2", [
  shot("final-cabin", 720, 450, "Opened cabin"),
  reference("j/workspace.webp", 720, 450, "Signal Moth workspace"),
  shot(
    "final-cabin",
    720,
    450,
    "Desk leader in the opening above the cabinet",
    crop("1050x590+910+305"),
  ),
  shot(
    "final-cabin",
    720,
    450,
    "Open ground behind the four stores",
    crop("1410x590+992+1000"),
  ),
]);
