# Writes outlines.js: the container's letters and marks as flat polygons.
#
#   uv run --with fonttools --with brotli --with uharfbuzz --with skia-pathops src/scene/levels/cabins/outlines.py
#
# The letters come from the site's own font files and the marks from marks/.
# A scene built outside a browser has no fonts and no SVG parser, so the
# curves are flattened here, once. Add a word to WORDS and run it again.
import json, math, pathlib, xml.etree.ElementTree as ET
import pathops
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen, RecordingPen
from fontTools.svgLib.path import parse_path

here = pathlib.Path(__file__).parent
fonts = here.parents[3] / "public/proof/fonts"
WORDS = {
    "syne": ["Workspace", "menagerie", "Toha workspace template", "devcontainer",
             "T3 Code", "Automation", "Setup", "Toolchain", "Projects", "Repos"],
    "mono": ["Wyrwood", "S6", "Kiroshi", "Trowel", "Dagu", "NATS.io", "Vector",
             "Template", "Features", "Ansible", "Chezmoi", "Docker", "Homebrew",
             "Node", "Languages", "Tasks", "Memory", "References", "Skills",
             "Clones", "Worktrees", "State", "Backup",
             "Caddy", "SSH", "T3 Code", "Xolotl", "Telemetry"],
}
FILES = {"syne": "syne-latin-800-normal.woff2", "mono": "martian-mono-latin-700-normal.woff2"}


def flatten(ops, tolerance):
    """Contours as point lists, each curve cut until its chord is within tolerance."""
    contours, now = [], None

    def curve(points):
        # The second differences bound a Bezier's distance from its chords.
        n = len(points) - 1
        bend = max(math.dist((0, 0), (points[i][0] - 2 * points[i + 1][0] + points[i + 2][0],
                                      points[i][1] - 2 * points[i + 1][1] + points[i + 2][1])) for i in range(n - 1))
        steps = max(1, math.ceil(math.sqrt(n * (n - 1) * bend / (8 * tolerance))))
        for k in range(1, steps + 1):
            t, layer = k / steps, points
            while len(layer) > 1:
                layer = [tuple(a + (b - a) * t for a, b in zip(p, q)) for p, q in zip(layer, layer[1:])]
            contours[-1].append(layer[0])

    for op, args in ops:
        if op == "moveTo":
            contours.append([args[0]])
        elif op == "lineTo":
            contours[-1].append(args[0])
        elif op == "curveTo":
            curve([contours[-1][-1], *args])
        elif op == "qCurveTo":
            for i, off in enumerate(args[:-1]):
                last = i == len(args) - 2
                on = args[-1] if last else tuple((a + b) / 2 for a, b in zip(off, args[i + 1]))
                curve([contours[-1][-1], off, on])
    return contours


def joined(contours):
    """The outline round a letter's strokes, which may cross one another."""
    path = pathops.Path()
    pen = path.getPen()
    for contour in contours:
        pen.moveTo(contour[0])
        for point in contour[1:]:
            pen.lineTo(point)
        pen.closePath()
    out = RecordingPen()
    pathops.simplify(path).draw(out)
    return flatten(out.value, 1)


def rounded(contours, scale):
    out = []
    for contour in contours:
        points = []
        for p in contour:
            q = [round(v * scale) for v in p]
            if not points or points[-1] != q:
                points.append(q)
        if points[0] == points[-1]:
            points.pop()
        if len(points) > 2:
            out.append([v for p in points for v in p])
    return out


faces = {}
for face, words in WORDS.items():
    font = TTFont(fonts / FILES[face])
    em = font["head"].unitsPerEm
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    font.flavor = None
    plain = here / ".face.ttf"
    font.save(plain)
    shaper = hb.Font(hb.Face(hb.Blob.from_file_path(str(plain))))
    plain.unlink()
    shapes, laid = {}, {}
    for word in words:
        text = hb.Buffer()
        text.add_str(word)
        text.guess_segment_properties()
        hb.shape(shaper, text, {"liga": False, "calt": False})
        x, letters = 0, []
        for info, at in zip(text.glyph_infos, text.glyph_positions):
            name = order[info.codepoint]
            if name not in shapes:
                pen = DecomposingRecordingPen(glyphs)
                glyphs[name].draw(pen)
                shapes[name] = rounded(joined(flatten(pen.value, em * 0.003)), 1000 / em)
            if shapes[name]:
                letters.append([name, round((x + at.x_offset) * 1000 / em)])
            x += at.x_advance
        laid[word] = [round(x * 1000 / em), letters]
    capital = shapes["H"] if "H" in shapes else shapes["T"]
    faces[face] = {"cap": max(max(c[1::2]) for c in capital),
                   "glyphs": {k: v for k, v in shapes.items() if v}, "words": laid}

marks = {}
for path in sorted((here / "marks").glob("*.svg")):
    pieces = {}
    for node in ET.parse(path).iter():
        tag, name = node.tag.split("}")[-1], node.get("id") or "body"
        if name == "background" or tag not in ("path", "polygon"):
            continue
        d = node.get("d") or "M" + node.get("points") + "Z"
        pen = RecordingPen()
        parse_path(d, pen)
        pieces.setdefault("slash" if name == "slash" else "body", []).append(pen.value)
    every = [p for ops in pieces.values() for v in ops for c in flatten(v, 1) for p in c]
    x0, x1 = min(p[0] for p in every), max(p[0] for p in every)
    y0, y1 = min(p[1] for p in every), max(p[1] for p in every)
    size = max(x1 - x0, y1 - y0)
    place = lambda p: ((p[0] - (x0 + x1) / 2) / size, ((y0 + y1) / 2 - p[1]) / size)
    marks[path.stem] = {"width": round((x1 - x0) / size, 4), "height": round((y1 - y0) / size, 4), "pieces": {
        name: rounded([[place(p) for p in c] for v in ops for c in flatten(v, size * 0.0015)], 1000)
        for name, ops in pieces.items()}}

dump = lambda value: json.dumps(value, separators=(",", ":"))
(here / "outlines.js").write_text(
    "// Generated by outlines.py from the site's fonts and marks/. Coordinates are\n"
    "// thousandths of an em for a letter and of the longer side for a mark.\n"
    f"export const faces = {dump(faces)};\nexport const marks = {dump(marks)};\n")
print({f: len(v["glyphs"]) for f, v in faces.items()}, (here / "outlines.js").stat().st_size, "bytes")
