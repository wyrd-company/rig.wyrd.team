import * as T from "three";
import { colors as ink } from "./tokens.js";

// The dies are painted in local coordinates. Their borders, oil grooves and bolt
// recesses stay on the metal as the camera turns. All marks are flat pigment.
const cache = new Map();
export function enamel(base, kind) {
  const key = base + kind;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 192;
  const g = c.getContext("2d");
  g.fillStyle = base;
  g.fillRect(0, 0, 384, 192);
  const dark = ink.primary,
    brass = ink["rig-brass"],
    light = ink["rig-bone-shade"],
    slate = ink["rig-slate"];
  function stroke(points, color, width = 2) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(...points[0]);
    for (const p of points.slice(1)) g.lineTo(...p);
    g.stroke();
  }
  function circle(x, y, r, color, width = 2, from = 0, to = Math.PI * 2) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.arc(x, y, r, from, to);
    g.stroke();
  }
  if (kind === "skull" || kind === "cheek" || kind === "muzzle") {
    for (let i = 0; i < 4; i++) {
      const y = 22 + i * 9;
      stroke(
        [
          [2, y],
          [88, y + 4],
          [112 + i * 3, 52 + i * 8],
          [236, 77 + i * 6],
          [296, 45 + i * 6],
          [382, 34 + i * 8],
        ],
        i === 2 ? brass : slate,
        i === 2 ? 2 : 3,
      );
    }
    for (let i = 0; i < 12; i++) {
      circle(
        94,
        120,
        13 + i * 4,
        i % 4 === 0 ? brass : slate,
        i % 4 === 0 ? 2.4 : 1,
        0.9,
        4.0,
      );
      stroke(
        [
          [188 + i * 9, 157],
          [203 + i * 9, 134],
          [220 + i * 9, 127],
        ],
        i % 4 === 0 ? brass : slate,
        2,
      );
    }
    for (const [x, y] of [
      [46, 45],
      [148, 124],
      [332, 92],
      [246, 29],
      [81, 168],
    ]) {
      circle(x, y, 6.5, brass);
      circle(x, y, 3.2, dark);
      stroke(
        [
          [x - 2, y + 1],
          [x + 3, y - 2],
        ],
        light,
        1,
      );
    }
  } else {
    stroke(
      [
        [6, 20],
        [19, 6],
        [360, 6],
        [378, 24],
        [378, 170],
        [362, 185],
        [18, 185],
        [6, 172],
        [6, 20],
      ],
      dark,
      3,
    );
    stroke(
      [
        [14, 27],
        [26, 15],
        [342, 15],
      ],
      light,
      2,
    );
    for (const x of [23, 358])
      for (const y of [24, 170]) {
        circle(x, y, 5.6, dark, 2.4);
        stroke(
          [
            [x - 3, y + 2],
            [x + 3, y - 2],
          ],
          light,
          1.5,
        );
      }
    if (kind === "vents") {
      for (let i = 0; i < 8; i++)
        stroke(
          [
            [94 + i * 18, 126],
            [118 + i * 18, 63],
            [128 + i * 18, 63],
          ],
          dark,
          5,
        );
    } else if (kind === "case") {
      for (let i = 0; i < 7; i++) {
        stroke(
          [
            [52, 65 + i * 8],
            [131 - i * 4, 65 + i * 8],
          ],
          dark,
          2.3,
        );
        stroke(
          [
            [256 + i * 8, 126],
            [265 + i * 8, 110],
          ],
          brass,
          2,
        );
      }
      stroke(
        [
          [196, 15],
          [196, 72],
          [215, 86],
          [215, 180],
        ],
        dark,
        2.3,
      );
    } else {
      for (let i = 0; i < 12; i++)
        stroke(
          [
            [52 + i * 22, 135],
            [58 + i * 22, 128],
          ],
          light,
          2,
        );
      stroke(
        [
          [24, 143],
          [125, 143],
          [144, 154],
          [345, 154],
        ],
        dark,
        2,
      );
    }
  }
  // Small chips at plate edges, placed in clusters along the cut and screw heads.
  for (let k = 0; k < 17; k++) {
    const x = 18 + ((k * 53) % 350),
      y = 10 + (k % 4) * 3;
    stroke(
      [
        [x, y],
        [x + 2 + (k % 5), y + 1],
        [x + 7 + (k % 7), y - 1],
      ],
      k % 3 ? light : slate,
      1.4,
    );
  }
  const map = new T.CanvasTexture(c);
  cache.set(key, map);
  return map;
}
export function markPlate(mesh, paint, kind) {
  const geo = mesh.geometry,
    uv = geo.attributes.uv;
  if (geo.type === "ExtrudeGeometry") {
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (geo.attributes.position.getX(i) - min.x) / (max.x - min.x),
        (geo.attributes.position.getY(i) - min.y) / (max.y - min.y),
      );
  }
  mesh.material = mesh.material.clone();
  mesh.material.map = enamel(paint, kind);
  return mesh;
}
