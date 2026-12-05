import * as T from "three";
import { V, WIRE } from "./rig.js";
import { colors } from "./tokens.js";

export function makeWires(R) {
  const scene = new T.Scene(),
    routes = [],
    points = [],
    ends = [],
    offset = [],
    colorsRGB = [],
    roles = [],
    indices = [],
    distance = [];
  const routeKeys = [
    "github",
    "trowelHome",
    "trunkTap",
    "roofDish",
    "daguInCabin",
  ];
  const A = R.anchors;
  const mounted = (obj, x, y, z) => () => obj.localToWorld(V(x, y, z));
  A.github = () => V(-72, 70, 354);
  A.models = () => V(360, 135, 70);
  A.discord = () => V(-330, 42, -210);
  A.r2 = () => V(-335, 42, 230);
  A.registry = () => V(-205, 62, 320);
  A.trunkTap = mounted(R.parts.hull, 4, 20, -8.8);
  A.roofDish = A["cab2:trowel"];
  A.daguInCabin = mounted(R.cabins[2].g, 1, 1.5, -1.82);
  Object.assign(R.anchorBodies, {
    trunkTap: R.parts.hull,
    roofDish: R.cabins[2].g,
    daguInCabin: R.cabins[2].g,
  });
  const wireIds = Object.keys(WIRE);
  const path = (wire, anchors, { sag = 0, role = 0, level = 0 } = {}) => {
    const id = routes.length,
      color = new T.Color(WIRE[wire] ?? colors.primary).convertLinearToSRGB();
    const getters = anchors.map((a) => (typeof a === "string" ? A[a] : a));
    if (getters.some((a) => !a))
      throw Error("Missing cable endpoint: " + anchors);
    const samples = 8,
      first = points.length / 3;
    for (let i = 0; i < (getters.length - 1) * samples; i++) {
      const b = points.length / 3;
      for (const [endpoint, side] of [
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 1],
      ]) {
        points.push(0, 0, 0);
        ends.push(0, 0, 0);
        offset.push(endpoint, side);
        colorsRGB.push(color.r, color.g, color.b);
        roles.push(wireIds.indexOf(wire) + 1, level);
        distance.push(0);
      }
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    routes.push({ id, getters, first, samples, sag });
    return routes.at(-1);
  };
  // Keep the physical bends separate from the five editorial stops.
  const events = path(
    "events",
    [
      "github",
      "trowelHome",
      "nats",
      "hip:worker",
      mounted(R.parts.hull, 10.6, 20.6, -7.8),
      "trunkTap",
      mounted(R.parts.hull, -0.8, 20.5, -9.1),
      mounted(R.cabins[2].g, -2.6, 3.9, -2.4),
      "roofDish",
      mounted(R.cabins[2].g, -2.6, 3.7, -1.9),
      "daguInCabin",
    ],
    { role: 1, level: 1, sag: 0.12 },
  );
  events.stopIndices = [0, 1, 5, 8, 10];
  path(
    "ingress",
    [
      "visitor",
      "foot:infra",
      "knee:infra",
      "edge",
      "pocketid",
      "hip:infra",
      "cab0:door",
    ],
    { level: 1 },
  );
  path(
    "credentials",
    ["vault", "wyrwoodCtl", "crane", "treeMid", "hero:lead0"],
    { level: 2, sag: 0.55 },
  );
  path("credentials", ["treeMid", "hero:lead1"], { level: 2, sag: 0.85 });
  path("model-exchanges", ["cab0:door", "xolotlBack", "xolotl", "models"], {
    level: 1,
    sag: 0.25,
  });
  path("model-exchanges", ["xolotlBack", "nats", "clickhouse"], { level: 1 });
  path("telemetry", ["deckSvc", "otel", "clickhouse"], { level: 1, sag: 1 });
  path(
    "telemetry",
    [
      "cab0:door",
      mounted(R.parts.kaizen, 5.1, 0.7, 1.8),
      mounted(R.parts.kaizen, 5.5, -3.2, 1.8),
    ],
    { level: 2 },
  );
  path("rope", ["discord", "deckSvc"], { level: 1 });
  path("rope", ["registry", "hero:registry-feed", "hero:registry"], {
    level: 2,
  });
  path("rope", ["r2", "tool:awscli"], { level: 3 });
  for (const c of R.cabins) {
    path("credentials", ["treeMid", mounted(c.g, -3.6, 0.8, 0.45)], {
      sag: 1.4,
      level: 2,
    });
    path("credentials", ["treeMid", mounted(c.g, -3.6, 1.3, 0.45)], {
      sag: 1.35,
      level: 2,
    });
    path("skills", ["mastTop", mounted(c.g, 1, 3.6, 0)], {
      sag: 2.2,
      level: 4,
    });
  }
  for (const d of R.dyn) path("rope", [d.a, d.b], { level: 2 });
  for (const leg of R.legs)
    path("rope", ["mastTop", "knee:" + leg.def.id], { level: 4, sag: 1.2 });
  const geometry = new T.BufferGeometry();
  for (const [key, data, size] of [
    ["position", points, 3],
    ["end", ends, 3],
    ["corner", offset, 2],
    ["paint", colorsRGB, 3],
    ["kind", roles, 2],
    ["along", distance, 1],
  ])
    geometry.setAttribute(key, new T.Float32BufferAttribute(data, size));
  geometry.setIndex(indices);
  const uniforms = {
    viewport: { value: new T.Vector2() },
    activeWire: { value: 3 },
    blue: { value: 0 },
    cursor: { value: 0 },
    level: { value: 0 },
    ink: { value: new T.Color(colors["blueprint-line"]).convertLinearToSRGB() },
  };
  const mat = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
    uniforms,
    vertexShader: `precision highp float;in vec3 position,end,paint;in vec2 corner,kind;in float along;uniform mat4 viewMatrix,projectionMatrix;uniform vec2 viewport;uniform float blue,level,activeWire;out vec3 col;out float side,path,travel,fade;
    void main(){vec4 a=projectionMatrix*viewMatrix*vec4(position,1.),b=projectionMatrix*viewMatrix*vec4(end,1.);
    // Clip at the eye before division, keeping a cable behind the camera from stretching across it.
    if(a.w<.51&&b.w>.51)a=mix(a,b,(.51-a.w)/(b.w-a.w));if(b.w<.51&&a.w>.51)b=mix(b,a,(.51-b.w)/(a.w-b.w));
    float lit=float(kind.x==activeWire);vec2 delta=(b.xy/max(.51,b.w)-a.xy/max(.51,a.w))*viewport;
    vec2 n=normalize(vec2(-delta.y,delta.x)+vec2(.00001));
    gl_Position=mix(a,b,corner.x);gl_Position.xy+=n*corner.y*mix(1.05,4.0,lit*blue)*2./viewport*gl_Position.w;gl_Position.z=mix(gl_Position.z-.00008*gl_Position.w,-.94*gl_Position.w,lit*blue);
    side=corner.y;path=lit;travel=along;col=paint;fade=(level==0.||kind.y==level||lit*blue>.1)?1.:.22;}`,
    fragmentShader: `precision highp float;in vec3 col;in float side,path,travel,fade;uniform float blue,cursor;uniform vec3 ink;out vec4 result;
    void main(){float a=(1.-smoothstep(.46,1.,abs(side)))*fade;
    vec3 c=mix(col,ink,blue*(1.-path));a*=mix(1.,mix(.16,1.,path),blue);
    if(path>.5&&blue>.0){a*=mix(.70,1.,step(travel,cursor+.18));c=mix(c,vec3(1.),.66*exp(-abs(cursor-travel)*1.6));}
    result=vec4(c,a);}`,
  });
  const mesh = new T.Mesh(geometry, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  // A lit route is painted in front of the blueprint. Its five editorial
  // stops identify the same fitting in the index at those painted pixels.
  const routeIndex = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      stops: { value: new Float32Array(5) },
      owners: { value: new Float32Array(5) },
    },
    vertexShader: mat.vertexShader,
    fragmentShader: `precision highp float; in float path,travel,side;
      uniform float stops[5],owners[5];out vec4 color;
      void main(){if(path<.5 || abs(side)>.9) discard;
        for(int i=0;i<5;i++){if(abs(stops[i]-travel)<1.3){float id=owners[i];
          color=vec4(mod(id,256.),floor(id/256.),0.,255.)/255.;return;}}discard;}`,
  });
  const indexScene = new T.Scene();
  const routeMesh = new T.Mesh(geometry, routeIndex);
  routeMesh.frustumCulled = false;
  indexScene.add(routeMesh);
  // Round cable terminals close gaps where the segment strips meet at a bend.
  const terminals = new T.BufferGeometry();
  terminals.setAttribute(
    "position",
    new T.Float32BufferAttribute(new Float32Array(15), 3),
  );
  terminals.setAttribute(
    "indexColor",
    new T.Float32BufferAttribute(new Float32Array(15), 3),
  );
  const terminalMaterial = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ids: { value: false },
      tint: { value: new T.Color(WIRE.events).convertLinearToSRGB() },
    },
    vertexShader: `precision highp float;in vec3 position,indexColor;uniform mat4 projectionMatrix,viewMatrix;
      flat out vec3 code;void main(){code=indexColor;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=8.;}`,
    fragmentShader: `precision highp float;flat in vec3 code;uniform bool ids;uniform vec3 tint;
      out vec4 color;void main(){if(distance(gl_PointCoord,vec2(.5))>.5)discard;color=vec4(ids?code:tint,1.);}`,
  });
  const pins = new T.Points(terminals, terminalMaterial);
  pins.frustumCulled = false;
  pins.renderOrder = 2;
  scene.add(pins);
  const indexPins = new T.Points(terminals, terminalMaterial);
  indexPins.frustumCulled = false;
  indexPins.renderOrder = 2;
  indexScene.add(indexPins);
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
  const lights = [];
  function light(getter, color, size, opacity) {
    const m = new T.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
    });
    const o = new T.Sprite(m);
    o.scale.setScalar(size);
    scene.add(o);
    lights.push({ getter, o });
    return o;
  }
  for (const [key, col] of [
    ["github", WIRE.events],
    ["models", WIRE["model-exchanges"]],
    ["registry", colors["rig-window"]],
    ["r2", colors["rig-window"]],
    ["discord", colors["rig-window"]],
  ])
    R.anchorBodies[key] = light(A[key], col, 18, 1);
  // Use each horizon light's own quad, depth and alpha footprint for cover.
  const horizonIndex = new T.Scene(),
    horizonMaterials = new Map();
  for (const key of ["github", "models", "registry", "r2", "discord"]) {
    const source = R.anchorBodies[key];
    const material = new T.SpriteMaterial({
      map: tex,
      alphaTest: 0.24,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new T.Sprite(material);
    sprite.position.copy(A[key]());
    sprite.scale.copy(source.scale);
    horizonMaterials.set(key, material);
    horizonIndex.add(sprite);
  }
  light(A.xolotl, colors["rig-window"], 2.8, 0.85);
  light(A.beholder, colors["rig-window"], 3, 0.75);
  const skills = [
    "designing",
    "task-authoring",
    "task-ownership",
    "epic-planning",
    "epic-orchestration",
    "executing",
    "boat",
    "public-assets",
    "review",
    "standards",
    "contact",
    "reporting",
    "ledger",
    "upstream",
  ];
  const ringPositions = [],
    lampPositions = [];
  const ringMat = new T.MeshBasicMaterial({ color: colors["rig-brass"] }),
    ringGeo = new T.TorusGeometry(0.3, 0.065, 5, 12);
  for (const [i, cabin] of R.cabins.entries())
    for (const t of [0.7, 0.83]) {
      const get = () => {
        const p = A.mastTop().lerp(A["cab" + i + ":roof"](), t);
        p.y -= 2.2 * 4 * t * (1 - t);
        return p;
      };
      ringPositions.push(get);
    }
  const lampGeo = new T.CylinderGeometry(0.22, 0.28, 0.54, 8),
    lampMat = new T.MeshBasicMaterial({ color: colors["rig-window"] });
  for (const [i, name] of skills.entries()) {
    const get = () => {
      const t = 0.21 + 0.061 * (i % 9),
        p = A.mastTop().lerp(A["cab" + (i % R.cabins.length) + ":roof"](), t);
      p.y -= 2.2 * 4 * t * (1 - t);
      return p;
    };
    lampPositions.push(get);
    A["skill:" + name] = get;
    light(get, colors["rig-window"], 1.6, 0.8);
  }
  function instances(geometry, material, positions, angle) {
    const mesh = new T.InstancedMesh(geometry, material, positions.length);
    const matrix = new T.Matrix4().makeRotationX(angle);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return () => {
      positions.forEach((get, i) => {
        matrix.setPosition(get());
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
  }
  const placeRings = instances(ringGeo, ringMat, ringPositions, Math.PI * 0.35);
  const placeLanterns = instances(lampGeo, lampMat, lampPositions, 0);
  // The foot has a heel and three toe blocks. Print their separate contact
  // faces on the stride grid so the tracks stay planted when the Rig walks.
  const track = new T.Shape();
  track.moveTo(-2.9, -1.3);
  for (const [x, y] of [
    [-1.3, -2.65],
    [1.25, -2.5],
    [2.5, -1.18],
    [2.58, 1.3],
    [0.8, 2.65],
    [-1.5, 2.45],
    [-2.9, 1.1],
  ])
    track.lineTo(x, y);
  track.closePath();
  const toes = [-0.88, 0, 0.88].map((angle) => {
    const shape = new T.Shape(),
      cx = 3.45 * Math.cos(angle),
      cy = 3.45 * Math.sin(angle);
    for (const [i, [u, v]] of [
      [-0.45, -0.65],
      [0.45, -0.65],
      [0.45, 0.65],
      [-0.45, 0.65],
    ].entries()) {
      const x = cx + u * Math.cos(angle) - v * Math.sin(angle),
        y = cy + u * Math.sin(angle) + v * Math.cos(angle);
      if (i) shape.lineTo(x, y);
      else shape.moveTo(x, y);
    }
    shape.closePath();
    return shape;
  });
  const tread = new T.ShapeGeometry([track, ...toes]);
  tread.rotateX(-Math.PI / 2);
  const prints = new T.InstancedMesh(
    tread,
    new T.MeshBasicMaterial({
      color: colors["rig-wood"],
      transparent: true,
      depthWrite: false,
    }),
    R.legs.length * 18,
  );
  prints.frustumCulled = false;
  prints.renderOrder = -1;
  scene.add(prints);
  const stamp = new T.Matrix4();
  function trackFeet() {
    R.legs.forEach((leg, i) => {
      const step = Math.floor(
        (leg.foot.position.x - leg.footHome.x) / 9 + 0.00001,
      );
      stamp.makeRotationY((-leg.def.th * Math.PI) / 180);
      for (let j = 0; j < 18; j++) {
        stamp.setPosition(
          leg.footHome.x + (step - j - 1) * 9,
          0.03,
          leg.footHome.z,
        );
        prints.setMatrixAt(i * 18 + j, stamp);
      }
    });
    prints.instanceMatrix.needsUpdate = true;
  }
  // Low fractured sandstone outcrops and little satellite chips, distributed
  // in seeded clusters. Bake the two sun-facing values into the stone facets.
  let seed = 8191;
  const random = () => (seed = (16807 * seed) % 2147483647) / 2147483647;
  const geo = new T.IcosahedronGeometry(1, 0),
    pos = geo.attributes.position,
    tones = [];
  const sun = V(0.92, 0.51, 0.33).normalize(),
    normal = V();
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
  scene.add(stones);
  const pulse = light(() => events.positions?.[0] ?? V(), WIRE.events, 3.4, 1);
  const bead = new T.Mesh(
    new T.SphereGeometry(0.28, 12, 8),
    new T.MeshBasicMaterial({ color: WIRE.events }),
  );
  scene.add(bead);
  function update() {
    routeKeys.forEach((key, i) => {
      const p = A[key]();
      terminals.attributes.position.setXYZ(i, p.x, p.y, p.z);
    });
    terminals.attributes.position.needsUpdate = true;
    trackFeet();
    placeRings();
    placeLanterns();
    for (const line of routes) {
      const keys = line.getters.map((f) => f());
      let ptr = line.first,
        total = 0;
      line.stops = [0];
      line.positions = [keys[0]];
      line.lengths = [0];
      for (let j = 1; j < keys.length; j++) {
        let a = keys[j - 1];
        for (let i = 1; i <= line.samples; i++) {
          const t = i / line.samples,
            b = keys[j - 1].clone().lerp(keys[j], t);
          b.y -= line.sag * 4 * t * (1 - t);
          const len = a.distanceTo(b);
          for (let k = 0; k < 4; k++, ptr++) {
            geometry.attributes.position.setXYZ(ptr, a.x, a.y, a.z);
            geometry.attributes.end.setXYZ(ptr, b.x, b.y, b.z);
            geometry.attributes.along.setX(ptr, total + (k < 2 ? 0 : len));
          }
          total += len;
          line.positions.push(b);
          line.lengths.push(total);
          a = b;
        }
        line.stops.push(total);
      }
      if (line.stopIndices)
        line.stops = line.stopIndices.map((i) => line.stops[i]);
    }
    for (const k of ["position", "end", "along"])
      geometry.attributes[k].needsUpdate = true;
    for (const { getter, o } of lights) o.position.copy(getter());
  }
  return {
    scene,
    drawIndex(renderer, camera, index) {
      for (const [key, material] of horizonMaterials) {
        const id = index.owners[key] || 0;
        material.color.setRGB((id % 256) / 255, Math.floor(id / 256) / 255, 0);
      }
      renderer.render(horizonIndex, camera);
      if (
        uniforms.blue.value < 0.99 ||
        uniforms.activeWire.value !== wireIds.indexOf("events") + 1
      )
        return;
      routeIndex.uniforms.stops.value.set(events.stops);
      routeIndex.uniforms.owners.value.set(
        routeKeys.map((k) => index.owners[k] || 0),
      );
      routeKeys.forEach((k, i) => {
        const id = index.owners[k] || 0;
        terminals.attributes.indexColor.setXYZ(
          i,
          (id % 256) / 255,
          Math.floor(id / 256) / 255,
          0,
        );
      });
      terminals.attributes.indexColor.needsUpdate = true;
      terminalMaterial.uniforms.ids.value = true;
      terminalMaterial.uniformsNeedUpdate = true;
      renderer.render(indexScene, camera);
      terminalMaterial.uniforms.ids.value = false;
      terminalMaterial.uniformsNeedUpdate = true;
    },
    events,
    update,
    routeKeys,
    show(w, h, blue, level, d, reduced, activeWire = "events") {
      pins.visible = blue > 0.99 && activeWire === "events";
      uniforms.activeWire.value = wireIds.indexOf(activeWire) + 1;
      uniforms.viewport.value.set(w, h);
      uniforms.blue.value = blue;
      prints.visible = blue < 0.95;
      prints.material.opacity = 0.52 * (1 - blue);
      stones.visible = blue < 0.95;
      uniforms.level.value = level;
      uniforms.cursor.value = reduced ? 1e6 : d;
      pulse.visible = bead.visible = blue > 0.1 && !reduced;
      if (pulse.visible) {
        let i = events.lengths.findIndex((s) => s >= d);
        i = Math.max(1, i < 0 ? events.lengths.length - 1 : i);
        pulse.position
          .copy(events.positions[i - 1])
          .lerp(
            events.positions[i],
            T.MathUtils.clamp(
              (d - events.lengths[i - 1]) /
                (events.lengths[i] - events.lengths[i - 1] || 1),
              0,
              1,
            ),
          );
        bead.position.copy(pulse.position);
      }
    },
    dispose() {
      const mats = new Set(),
        geos = new Set();
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.material) mats.add(o.material);
        if (o.geometry) geos.add(o.geometry);
      });
      for (const m of mats) m.dispose();
      for (const g of geos) g.dispose();
      for (const material of horizonMaterials.values()) material.dispose();
      routeIndex.dispose();
      tex.dispose();
    },
  };
}
