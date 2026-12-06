import * as T from "three";

export function haloTexture() {
  const texSize = 32,
    pixels = new Uint8Array(texSize * texSize * 4).fill(255);
  for (let i = 0; i < texSize * texSize; i++) {
    const r = Math.hypot(
      ((i % texSize) + 0.5) / 16 - 1,
      (Math.floor(i / texSize) + 0.5) / 16 - 1,
    );
    pixels[i * 4 + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - r), 2.8));
  }
  const tex = new T.DataTexture(pixels, texSize, texSize);
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function sandstone() {
  // Low fractured sandstone outcrops and little satellite chips, distributed
  // in seeded clusters. Bake the two sun-facing values into the stone facets.
  let seed = 8191;
  const random = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  const geo = new T.IcosahedronGeometry(1, 0),
    pos = geo.attributes.position,
    tones = [];
  const sun = new T.Vector3(0.92, 0.51, 0.33).normalize(),
    normal = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    pos.setXYZ(
      i,
      pos.getX(i) + 0.23 * z,
      Math.max(-0.5, pos.getY(i)) + 0.13 * z,
      z,
    );
    const lit = normal.fromBufferAttribute(geo.attributes.normal, i).dot(sun);
    const paint = new T.Color(
      lit > 0.36 ? "#c28e69" : lit > -0.1 ? "#986d58" : "#785245",
    );
    tones.push(paint.r, paint.g, paint.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  const stones = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true }),
    210,
  );
  const stone = new T.Object3D();
  for (let cluster = 0; cluster < 70; cluster++) {
    const x = (random() - 0.5) * 240,
      z = (random() - 0.49) * 186;
    const size = 0.35 + random() ** 2 * 1.55;
    for (let i = 0; i < 3; i++) {
      const r = size / (1 + i);
      stone.position.set(
        x + (i ? random() * 4 : 0),
        r * 0.13,
        z + (i ? random() * 3 : 0),
      );
      stone.rotation.y = random() * 6.28;
      stone.scale.set(
        r * (1 + random() * 0.7),
        r * (0.28 + random() * 0.38),
        r * 0.86,
      );
      stone.updateMatrix();
      stones.setMatrixAt(cluster * 3 + i, stone.matrix);
    }
  }
  return stones;
}
