import * as T from "three";

// A batched vertex keeps the nearest named ancestor of its original mesh.
// Multiple anchors can refer to that body. Covers by its children count as seen.
export function bodies(rig) {
  const nodes = new Map(),
    names = [null],
    parents = [0],
    owners = {};
  function add(obj, name) {
    if (!obj || nodes.has(obj)) return;
    nodes.set(obj, names.length);
    names.push(name);
  }
  for (const [name, obj] of Object.entries(rig.parts)) add(obj, name);
  for (const [name, obj] of Object.entries(rig.anchorBodies)) {
    if (!/^(approach|tagEdge:|hip:)/.test(name)) add(obj, name);
  }
  function nearest(obj) {
    while (obj && !nodes.has(obj)) obj = obj.parent;
    return nodes.get(obj) || 0;
  }
  for (const [obj, id] of nodes) parents[id] = nearest(obj.parent);
  for (const [key, obj] of Object.entries(rig.parts))
    owners[key] = nearest(obj);
  for (const [key, obj] of Object.entries(rig.anchorBodies))
    owners[key] = nearest(obj);
  return {
    nodes,
    names,
    owners,
    contains(anchor, id) {
      for (; id; id = parents[id]) if (id === owners[anchor]) return true;
      return false;
    },
  };
}

export function makePartIndex(renderer, scene, camera, overlay, copyOf = id => id) {
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const material = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    vertexShader: `precision highp float; in vec3 position; in float owner;
      uniform mat4 modelViewMatrix,projectionMatrix; flat out float id;
      void main(){id=owner; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `precision highp float; flat in float id; out vec4 color;
      void main(){color=vec4(mod(id,256.),floor(id/256.),0.,255.)/255.;}`,
  });
  let pixels,
    w = 0,
    h = 0,
    stale = true;
  function draw() {
    if (!stale) return;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    scene.overrideMaterial = material;
    try {
      renderer.render(scene, camera);
      overlay();
    } finally {
      scene.overrideMaterial = null;
      renderer.setRenderTarget(null);
    }
    stale = false;
  }
  function majority(bytes, width, x, y, height) {
    const counts = new Map();
    const at = (i, j) => {
      const k = 4 * (i + j * width);
      return bytes[k] + 256 * bytes[k + 1];
    };
    // Give a copy all its votes, then let the winning surface answer a press.
    const centre = at(x, y), slots = new Map();
    for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++)
      for (let i = Math.max(0, x - 1); i <= Math.min(width - 1, x + 1); i++) {
        const id = at(i, j), copy = copyOf(id);
        counts.set(copy, (counts.get(copy) ?? 0) + 1);
        slots.set(id, (slots.get(id) ?? 0) + 1);
      }
    let winner = copyOf(centre);
    for (const [copy, n] of counts)
      if (n > counts.get(winner)) winner = copy;
    let best = centre, max = 0;
    for (const [id, n] of slots)
      if (copyOf(id) === winner && (n > max || (n === max && id === centre))) {
        best = id;
        max = n;
      }
    return best;
  }
  return {
    resize(width, height) {
      w = width;
      h = height;
      target.setSize(w, h);
      stale = true;
      pixels = null;
    },
    invalidate() {
      stale = true;
      pixels = null;
    },
    readAll() {
      draw();
      pixels = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    },
    async sample(points) {
      draw();
      return Promise.all(
        points.map(async (p) => {
          if (!p || p.x < 0 || p.x >= 1 || p.y < 0 || p.y >= 1) return 0;
          const x = Math.floor(p.x * w),
            y = h - 1 - Math.floor(p.y * h);
          const left = Math.max(x - 1, 0),
            bottom = Math.max(y - 1, 0);
          const width = Math.min(w, x + 2) - left,
            height = Math.min(h, y + 2) - bottom;
          const bytes = new Uint8Array(width * height * 4);
          await renderer.readRenderTargetPixelsAsync(
            target,
            left,
            bottom,
            width,
            height,
            bytes,
          );
          return majority(bytes, width, x - left, y - bottom, height);
        }),
      );
    },
    at(u, v) {
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return 0;
      draw();
      const x = Math.floor(u * w),
        y = h - 1 - Math.floor(v * h);
      if (pixels) return majority(pixels, w, x, y, h);
      const left = Math.max(0, x - 1),
        bottom = Math.max(0, y - 1);
      const width = Math.min(w, x + 2) - left,
        height = Math.min(h, y + 2) - bottom;
      const bytes = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(
        target,
        left,
        bottom,
        width,
        height,
        bytes,
      );
      return majority(bytes, width, x - left, y - bottom, height);
    },
    dispose() {
      target.dispose();
      material.dispose();
    },
  };
}
