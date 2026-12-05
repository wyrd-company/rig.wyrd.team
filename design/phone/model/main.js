import * as THREE from 'three';
import { buildRig, poseRig, C, WIRE, V, M, Bm, box, cyl, sph, plate, figure } from './rig.js';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1920), H = +(q.get('h') || 1080);
for (const id of ['stage','c','leaders','labels','chrome','grain']) { const e = document.getElementById(id); e.style.width = W + 'px'; e.style.height = H + 'px'; }
const SS = parseFloat(q.get('ss') || '2');
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;

await Promise.all(['800 40px Syne', '700 40px Syne', '400 20px "Martian Mono"', '500 20px "Martian Mono"', '700 20px "Martian Mono"', '400 20px "Instrument Sans"', '500 20px "Instrument Sans"', '600 20px "Instrument Sans"'].map(f => document.fonts.load(f)));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, W / H, 3, 6000);
const env = {
  dusk: { top: 0x24456b, mid: 0x7fa1a6, low: 0xf2bd8d, hor: 0xffdcae, ground: 0xdaa377, sun: 0xffe3b2, sunI: 2.5, hemiSky: 0x8f8fd6, hemiGnd: 0xe09a62, hemiI: 1.25, fog: 0xf7cf9f, stars: 0 },
  night: { top: 0x0d1030, mid: 0x1d2552, low: 0x4a3a6e, hor: 0xb0607a, ground: 0x4a4468, sun: 0x9fb4ff, sunI: 0.9, hemiSky: 0x5560b0, hemiGnd: 0x503a60, hemiI: 1.0, fog: 0x6a4a72, stars: 1 },
};
const sunDir = V(0.92, 0.34, 0.2).normalize();
scene.fog = new THREE.Fog(env.dusk.fog, 140, 1500);
const hemi = new THREE.HemisphereLight(env.dusk.hemiSky, env.dusk.hemiGnd, env.dusk.hemiI); scene.add(hemi);
const sun = new THREE.DirectionalLight(env.dusk.sun, env.dusk.sunI); scene.add(sun); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 500 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;

// sky ------------------------------------------------------------------------
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: sunDir }, sunCol: { value: new THREE.Color(0xfff3d0) }, stars: { value: 0 }, dim: { value: 0 }, ghostCol: { value: new THREE.Color(0x141a33) } },
  vertexShader: `varying vec3 vd; void main(){ vd = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: `varying vec3 vd; uniform vec3 top, mid, low, hor, sunDir, sunCol, ghostCol; uniform float stars, dim;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  void main(){ vec3 d = normalize(vd); float y = max(d.y, 0.0);
    // banded gradient: painted-sky steps
    float t = pow(y, 0.55); float bands = 9.0; float tb = (floor(t*bands) + smoothstep(0.42,0.58,fract(t*bands)))/bands; t = mix(t, tb, 0.75);
    vec3 c = mix(hor, low, smoothstep(0.0, 0.18, t)); c = mix(c, mid, smoothstep(0.14, 0.5, t)); c = mix(c, top, smoothstep(0.42, 1.0, t));
    float s = max(dot(d, normalize(sunDir)), 0.0);
    c += sunCol * (smoothstep(0.9993, 0.9996, s) * 1.0 + pow(s, 24.0) * 0.28 + pow(s, 4.0) * 0.10) * (1.0 - stars*0.6);
    // stars
    vec2 g = vec2(atan(d.z, d.x) * 180.0, asin(d.y) * 280.0); vec2 id = floor(g); vec2 f = fract(g) - 0.5; float h = hash(id);
    float st = step(0.965, h) * smoothstep(0.16 * (0.4 + fract(h*91.7)), 0.0, length(f)) * smoothstep(0.03, 0.3, d.y);
    c += vec3(1.0, 0.95, 0.85) * st * stars * 1.2;
    c = mix(c, ghostCol, dim);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), skyMat); sky.layers.set(1); sky.frustumCulled = false; scene.add(sky);

// ground ---------------------------------------------------------------------
const groundMat = new THREE.MeshToonMaterial({ color: env.dusk.ground });
const ground = new THREE.Mesh(new THREE.CircleGeometry(5000, 64), groundMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const deco = new THREE.Group(); scene.add(deco);
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const puddleMat = new THREE.MeshBasicMaterial({ color: 0xf6d8b4, transparent: true, opacity: 0.55, fog: true });
for (let i = 0; i < 46; i++) {
  const g = new THREE.CircleGeometry(1, 20); const m = new THREE.Mesh(g, puddleMat); m.rotation.x = -Math.PI / 2;
  const a = rnd() * Math.PI * 2, r = 30 + rnd() * 420; m.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r); m.scale.set(6 + rnd() * 30, 2 + rnd() * 7, 1); m.rotation.z = rnd() * 0.4; m.layers.set(1); m.renderOrder = -5; deco.add(m);
}
for (let i = 0; i < 90; i++) { const a = rnd() * Math.PI * 2, r = 26 + rnd() * 300; const s = 0.3 + rnd() * 1.4; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), M(0xb8825f)); m.position.set(Math.cos(a) * r, s * 0.25, Math.sin(a) * r); m.scale.y = 0.5; m.rotation.y = rnd() * 6; m.castShadow = true; deco.add(m); }
// mesas on the horizon
for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + rnd() * 0.3, r = 900 + rnd() * 500; const w = 120 + rnd() * 260, h = 25 + rnd() * 70; const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.5, h, 7), M(0xb9806a)); m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); m.scale.z = 0.5 + rnd(); m.rotation.y = rnd() * 3; deco.add(m); }

// the rig ----------------------------------------------------------------------
const R = buildRig(scene); window.R = R;
poseRig(R, {});
// footprints behind
const fpMat = new THREE.MeshBasicMaterial({ color: 0x9b6a58, transparent: true, opacity: 0.5 });
const footprints = new THREE.Group(); scene.add(footprints);
for (const leg of R.legs) for (let k = 1; k < 40; k++) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(3.6, 7), fpMat); m.rotation.x = -Math.PI / 2; m.position.set(leg.footHome.x - k * 9 + (leg.phase - 0.5) * 9, 0.04, leg.footHome.z); m.layers.set(1); m.renderOrder = -4; footprints.add(m);
}

// halo sprites -----------------------------------------------------------------
const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function halo(parent, color, size, x, y, z, op = 0.8) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); s.position.set(x, y, z); s.layers.set(1); parent.add(s); return s; }

// far beacons: things the rig depends on but does not carry --------------------
const beacons = {};
function beacon(key, x, z, h, color) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.5, h, 5), M(0x8a6470)); m.position.y = h / 2; g.add(m);
  const l = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 0), Bm(color)); l.position.y = h + 3; l.layers.set(1); g.add(l);
  halo(g, color, 40, 0, h + 3, 0, 0.7);
  beacons[key] = g; R.anchors[key] = () => V(x, h + 3, z);
}
beacon('github', -400, -480, 70, WIRE.events);
beacon('discord', -520, 300, 55, 0x8ea1ff);
beacon('ghcr', -470, -380, 60, 0xffb072);
beacon('models', 620, 60, 0, WIRE.models); beacons.models.visible = false; R.anchors.models = () => V(520, 330, 40);
// the models: a constellation
const modelStars = new THREE.Group(); scene.add(modelStars);
[[520, 330, 40], [560, 300, -60], [500, 372, 120], [600, 350, 30], [470, 300, -20], [540, 400, -40]].forEach(([x, y, z], i) => { halo(modelStars, WIRE.models, i === 0 ? 46 : 26, x, y, z, 0.95); });

// cables -----------------------------------------------------------------------
const cables = []; const cableGroup = new THREE.Group(); scene.add(cableGroup);
const cmats = {};
function cmat(wire) { if (!cmats[wire]) { const col = wire === 'rope' ? C.rope : WIRE[wire]; cmats[wire] = { core: new THREE.MeshBasicMaterial({ color: col, fog: wire === 'rope' }), glow: new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }) }; } return cmats[wire]; }
const A = name => { if (!R.anchors[name]) throw new Error('no anchor ' + name); return R.anchors[name]; };
const P = (x, y, z) => () => R.body.localToWorld(V(x, y, z)); // body-frame point
const res = p => (typeof p === 'function' ? p() : p.clone());
function hangPts(a, b, sag, n = 7) { const out = []; for (let i = 1; i < n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); out.push(p); } return out; }
function cable(wire, pts, { r = 0.085, sag = 0, glow = true, tension = 0.35, straight = false } = {}) {
  const c = { wire, pts, r, sag, tension, straight, mesh: new THREE.Mesh(new THREE.BufferGeometry(), cmat(wire).core), halo: null };
  c.mesh.layers.set(1); cableGroup.add(c.mesh);
  if (glow && wire !== 'rope') { c.halo = new THREE.Mesh(new THREE.BufferGeometry(), cmat(wire).glow); c.halo.layers.set(1); cableGroup.add(c.halo); }
  c.points = () => { const w = c.pts.map(res); if (c.sag && w.length === 2) return [w[0], ...hangPts(w[0], w[1], c.sag), w[1]]; return w; };
  c.update = () => {
    const w = c.points(); const curve = c.straight ? new THREE.CatmullRomCurve3(w, false, 'catmullrom', 0.0) : new THREE.CatmullRomCurve3(w, false, 'catmullrom', c.tension);
    const segs = Math.max(8, Math.min(140, Math.round(curve.getLength() / 0.9)));
    c.mesh.geometry.dispose(); c.mesh.geometry = new THREE.TubeGeometry(curve, segs, c.r, 5);
    if (c.halo) { c.halo.geometry.dispose(); c.halo.geometry = new THREE.TubeGeometry(curve, segs, c.r * 3.4, 6); }
    c.curve = curve;
  };
  cables.push(c); return c;
}
const ringAt = t => () => R.body.localToWorld(R.ringCurve.getPointAt(((t % 1) + 1) % 1).add(V(0, 0.75, 0)));
function nearestRingT(p) { let best = 0, bd = 1e9; for (let i = 0; i < 200; i++) { const d = R.body.localToWorld(R.ringCurve.getPointAt(i / 200)).distanceTo(p); if (d < bd) { bd = d; best = i / 200; } } return best; }
const deckEdge = t => () => { const p = R.ringCurve.getPointAt(((t % 1) + 1) % 1); return R.body.localToWorld(V(p.x * 0.93, 23.25, p.z * 0.88)); };
function nearestDeckT(p) { let best = 0, bd = 1e9; for (let i = 0; i < 200; i++) { const d = deckEdge(i / 200)().distanceTo(p); if (d < bd) { bd = d; best = i / 200; } } return best; }
const arcRing = (fn, t0, t1, n = 14) => { let d = t1 - t0; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; const out = []; for (let i = 0; i <= n; i++) out.push(fn(t0 + d * i / n)); return out; };

const cabs = R.cabins;
// --- INGRESS
const tInfra = nearestDeckT(A('hip:infra')());
cable('ingress', [A('visitor'), () => A('foot:infra')().add(V(1.5, 1.2, 2.2))], { sag: 0.5, r: 0.1 });
cable('ingress', [() => A('foot:infra')().add(V(1.5, 1.2, 2.2)), () => A('shin:infra')().add(V(0.8, 0, 1.2)), () => A('knee:infra')().add(V(0.6, 1.4, 1.6)), A('edge'), A('pocketid'), A('hip:infra'), deckEdge(tInfra)], { r: 0.1, tension: 0.2 });
cable('ingress', arcRing(deckEdge, 0, 1, 80), { r: 0.07, tension: 0.1 });
cabs.forEach((c, i) => { const d = A('cab' + i + ':door'); const t = nearestDeckT(d()); if (i < 5 || i % 2) cable('ingress', [deckEdge(t), () => d().add(V(0, -1.1, 0)), d], { r: 0.055, tension: 0.2 }); });
// --- CREDENTIALS (Wyrwood roots)
const tc = t => () => R.body.localToWorld(R.treeCurve.getPointAt(t));
cable('creds', [A('vault'), P(-1, 16, 0.2), P(-3.6, 20, 0.4), tc(0.02), tc(0.2), tc(0.4), tc(0.6), tc(0.8), tc(0.98)], { r: 0.16 });
cabs.forEach((c, i) => { const s = A('cab' + i + ':roof'); const y = s().y; const t = THREE.MathUtils.clamp((y - 21.5) / 23 * 0.9, 0.03, 0.6);
  for (const o of [-0.25, 0.25]) cable('creds', [tc(t), () => { const a = tc(t)(), b = s(); return a.lerp(b, 0.5).add(V(0, 0.9, o)); }, () => s().add(V(-CWh(c) * 0.0 + o * 2, 0.05, o))], { r: 0.075, tension: 0.5 }); });
function CWh() { return 1; }
cable('creds', [A('vault'), P(6, 15.2, 3), A('hip:infra'), A('wyrwoodCtl')], { r: 0.07 });
cable('creds', [A('vault'), P(-7, 15.5, 4), A('hip:workstation'), A('wsWyrwood')], { r: 0.07 });
cable('creds', [A('vault'), P(-9, 15.5, 0), A('hip:menagerie'), A('menagerieSvc')], { r: 0.07 });
for (const o of [-0.3, 0.3]) cable('creds', [tc(0.36), () => tc(0.36)().lerp(A('hero:roots')(), 0.5).add(V(0, -2.5, o)), () => A('hero:roots')().add(V(0, o, 0))], { r: 0.06 });
// --- EVENTS
const tWorker = nearestRingT(A('hip:worker')());
cable('events', [A('github'), A('trowelHome')], { r: 0.07, straight: true });
cable('events', [A('trowelHome'), A('nats'), A('hip:worker'), ringAt(tWorker)], { r: 0.12 });
cable('events', arcRing(ringAt, 0, 1, 80), { r: 0.11, tension: 0.1 });
cabs.forEach((c, i) => { const tr = A('cab' + i + ':trowel'); const p = tr(); const t = nearestRingT(p); const side = Math.sign(p.z) || 1; cable('events', [ringAt(t), () => { const a = ringAt(t)(); return V(a.x, a.y + 1.5, a.z + side * 0.9); }, () => { const b = tr(); return V(b.x, b.y - 0.3, (Math.abs(b.z) < 3 ? b.z : side * 7.0)); }, tr], { r: 0.05, tension: 0.25 }); });
// --- MODEL EXCHANGES
cable('models', [A('xolotl'), A('models')], { r: 0.09, straight: true });
cable('models', arcRing(t => () => { const p = R.ringCurve.getPointAt(((t % 1) + 1) % 1); return R.body.localToWorld(V(p.x * 0.86, 22.12, p.z * 0.8)); }, 0, 1, 60), { r: 0.06, tension: 0.1 });
cable('models', [P(14.2, 22.12, 0), A('xolotlBack')], { r: 0.1 });
[0, 1, 2, 5, 6, 10, 11].forEach(i => { const d = A('cab' + i + ':door'); cable('models', [() => d().add(V(0.2, 0.2, 0.5)), () => d().add(V(1.6, -1.4, 0.5)), () => { const p = d(); return R.body.localToWorld(V(11.5, 22.15, THREE.MathUtils.clamp(R.body.worldToLocal(p).z, -4, 4))); }], { r: 0.05, tension: 0.3 }); });
cable('models', [A('xolotlBack'), A('hip:infra'), A('xolotlSvc')], { r: 0.08 });
cable('models', [A('xolotlSvc'), () => A('knee:infra')().add(V(0, 3, 0)), () => A('knee:worker')().add(V(0, 4, 0)), A('nats')], { sag: 0, r: 0.07, tension: 0.5 });
cable('models', [A('nats'), A('clickhouse')], { r: 0.07, sag: -1.2 });
// --- TELEMETRY
for (const k of ['nats', 'deckSvc', 'grafana', 'trowelHome', 'seekSvc']) cable('telemetry', [A(k), A('otel')], { r: 0.045, sag: -0.9 });
cable('telemetry', [A('otel'), A('clickhouse')], { r: 0.08, sag: -1.6 });
cable('telemetry', [A('postgres'), A('hip:postgres'), ringAt(nearestRingT(A('hip:postgres')()) + 0.02), ringAt(tWorker - 0.02), A('otel')], { r: 0.05, tension: 0.3 });
// the loose end: workspace collector exports to nowhere
cable('telemetry', [() => A('cab0:door')().add(V(-0.4, 1.9, 1.5)), () => A('cab0:door')().add(V(1.6, 0.6, 2.4)), () => A('cab0:door')().add(V(2.2, -2.6, 2.9)), () => A('cab0:door')().add(V(1.9, -4.6, 2.5)), () => A('cab0:door')().add(V(2.6, -5.6, 2.9))], { r: 0.06 });
R.anchors.looseEnd = () => A('cab0:door')().add(V(2.6, -5.6, 2.9));
// --- SKILLS: lantern strings from mast to cabins
const skillNames = ['designing', 'executing', 'review', 'standards', 'epic-planning', 'epic-orchestration', 'task-ownership', 'upstream', 'boat', 'public-assets', 'contact', 'reporting'];
const lanterns = []; const strings = [
  ['mastTop', P(-13.5, 35.7, 7.5)], ['mastTop', P(5.5, 35.7, 7.5)], ['mastTop', P(5.5, 35.7, -7.5)], ['yardL', P(-13.5, 35.7, 7.5)], ['yardR', P(5.5, 35.7, -7.5)], ['yardR', P(-13.5, 35.7, -7.5)],
];
strings.forEach(([a, b], i) => {
  const c = cable('skills', [A(a), b], { sag: 2.6, r: 0.045, glow: false });
  for (const t of [0.36, 0.68]) lanterns.push({ c, t, name: skillNames[lanterns.length] });
});
const lanternMat = Bm(0xfff0a8);
lanterns.forEach((l, i) => {
  const g = new THREE.Group(); scene.add(g); l.g = g;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.7, 6), lanternMat); m.layers.set(1); g.add(m);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.42, 0.22, 6), M(C.dark)); cap.position.y = 0.46; g.add(cap);
  l.halo = halo(g, 0xffd27a, 4.2, 0, 0, 0, 0.55);
  R.anchors['skill:' + l.name] = () => g.getWorldPosition(V(0, 0, 0)); R.parts['skill:' + l.name] = g;
});
// drops: skills reach cabins
[[0, 0], [1, 5], [2, 6], [3, 12], [4, 10], [5, 11]].forEach(([si, ci]) => { cable('skills', [strings[si][1], () => A('cab' + ci + ':roof')().add(V(1.5, 0.1, 0))], { r: 0.035, sag: 0.6, glow: false }); });
// --- structural stays (rope)
for (const leg of R.legs) cable('rope', [A('mastTop'), A('knee:' + leg.def.id)], { r: 0.05, sag: 1.2 });
for (const d of R.dyn) cable('rope', [d.a, d.b], { r: 0.045 });
// glows on the rig
halo(R.parts.xolotl, WIRE.models, 9, 6.6, 5.6, 0, 0.7);
halo(R.eye, 0x38e0c2, 5, 1.6, -0.75, 0, 0.5);

function updateCables() {
  for (const c of cables) c.update();
  for (const l of lanterns) { const p = l.c.curve.getPointAt(l.t); l.g.position.set(p.x, p.y - 0.5, p.z); }
}

// render targets + composite -----------------------------------------------------
const rw = Math.round(W * SS), rh = Math.round(H * SS);
const colorRT = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
colorRT.depthTexture = new THREE.DepthTexture(rw, rh); colorRT.depthTexture.type = THREE.UnsignedIntType;
const normalRT = new THREE.WebGLRenderTarget(rw, rh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const colorRT2 = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const normalMat = new THREE.MeshNormalMaterial();
const comp = new THREE.ShaderMaterial({
  uniforms: { tC2: { value: colorRT2.texture }, mixK: { value: 0 }, ink2: { value: new THREE.Color(0x1c1a30) }, inkA2: { value: 1 }, tC: { value: colorRT.texture }, tD: { value: colorRT.depthTexture }, tN: { value: normalRT.texture }, res: { value: new THREE.Vector2(rw, rh) }, near: { value: 1 }, far: { value: 6000 }, ink: { value: new THREE.Color(0x1c1a30) }, inkW: { value: 1.7 }, inkA: { value: 1 }, paleCol: { value: new THREE.Color(0xe6c39c) }, ss: { value: SS }, inkFar: { value: new THREE.Vector2(260, 900) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tD, tN; uniform vec2 res, inkFar; uniform float near, far, inkW, ss, inkA, mixK, inkA2; uniform vec3 ink, ink2, paleCol; uniform sampler2D tC2;
  float lin(float d){ float z = d*2.-1.; return 2.*near*far/(far+near - z*(far-near)); }
  float edgeAt(vec2 uv, out float dz){
    vec2 o = max(1.0, floor(inkW * ss * 0.5 + 0.5)) / res; uv = (floor(uv * res) + 0.5) / res;
    float d0 = lin(texture2D(tD, uv).r); dz = d0; float w0 = 1.0 / d0;
    float wA = 1.0/lin(texture2D(tD, uv + vec2(o.x, o.y)).r), wB = 1.0/lin(texture2D(tD, uv - vec2(o.x, o.y)).r), wC = 1.0/lin(texture2D(tD, uv + vec2(-o.x, o.y)).r), wD = 1.0/lin(texture2D(tD, uv + vec2(o.x, -o.y)).r);
    float dd = (abs(wA + wB - 2.0*w0) + abs(wC + wD - 2.0*w0)) / w0;
    vec3 nA = texture2D(tN, uv + vec2(o.x, o.y)).xyz, nB = texture2D(tN, uv - vec2(o.x, o.y)).xyz, nC = texture2D(tN, uv + vec2(-o.x, o.y)).xyz, nD = texture2D(tN, uv + vec2(o.x, -o.y)).xyz;
    float nd = length(nA - nB) + length(nC - nD);
    float e = max(smoothstep(0.006, 0.016, dd), smoothstep(0.35, 0.7, nd));
    return e * (1.0 - smoothstep(inkFar.x, inkFar.y, d0));
  }
  void main(){
    vec3 acc = vec3(0.); float n = 0.; float dz;
    for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
      vec2 uv = vUv + (vec2(float(i), float(j)) - 0.5) / res * (ss * 0.5);
      vec3 c = texture2D(tC, uv).rgb; float e = edgeAt(uv, dz);
      float pl = 1.0 - smoothstep(0.02, 0.10, distance(c, paleCol)); vec3 r1 = mix(c, ink, e * mix(1.0, inkA, pl));
      if (mixK > 0.0) { vec3 c2 = texture2D(tC2, uv).rgb; float pl2 = 1.0 - smoothstep(0.02, 0.10, distance(c2, paleCol)); vec3 r2 = mix(c2, ink2, e * mix(1.0, inkA2, pl2)); r1 = mix(r1, r2, mixK); }
      acc += r1; n += 1.;
    }
    gl_FragColor = vec4(acc / n, 1.);
    gl_FragDepth = texture2D(tD, vUv).r;
    #include <colorspace_fragment>
  }`,
});
const quadScene = new THREE.Scene(); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp));

// environment blend ----------------------------------------------------------------
const col = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const state = { night: 0, ghost: 0 };
function applyEnv() {
  const t = state.night, a = env.dusk, b = env.night;
  for (const k of ['top', 'mid', 'low', 'hor']) skyMat.uniforms[k].value.copy(col(a[k], b[k], t));
  skyMat.uniforms.stars.value = t; skyMat.uniforms.dim.value = state.ghost;
  groundMat.color.copy(col(a.ground, b.ground, t)); scene.fog.color.copy(col(a.fog, b.fog, t));
  hemi.color.copy(col(a.hemiSky, b.hemiSky, t)); hemi.groundColor.copy(col(a.hemiGnd, b.hemiGnd, t)); hemi.intensity = a.hemiI + (b.hemiI - a.hemiI) * t;
  sun.color.copy(col(a.sun, b.sun, t)); sun.intensity = a.sunI + (b.sunI - a.sunI) * t;
  puddleMat.color.copy(col(0xf6d8b4, 0x9a6f96, t)); fpMat.color.copy(col(0x9b6a58, 0x2c2a48, t));
}

function render(second) {
  applyEnv();
  const bp = R.body.position;
  sun.target.position.set(bp.x, 20, 0); sun.position.copy(sun.target.position).addScaledVector(sunDir, 220);
  scene.updateMatrixWorld(true);
  comp.uniforms.near.value = camera.near; comp.uniforms.far.value = camera.far;
  camera.layers.set(0);
  comp.uniforms.mixK.value = 0;
  renderer.shadowMap.autoUpdate = false; if (state.shadowDirty || (second && second.k > 0)) { renderer.shadowMap.needsUpdate = true; state.shadowDirty = false; }
  if (second && second.k > 0) { // render the "other" look first into colorRT2
    second.apply(); const fc = second.clear || scene.fog.color;
    renderer.setRenderTarget(colorRT2); renderer.setClearColor(fc, 1); renderer.clear(); renderer.render(scene, camera);
    comp.uniforms.ink2.value.copy(comp.uniforms.ink.value); comp.uniforms.inkA2.value = comp.uniforms.inkA.value; comp.uniforms.mixK.value = second.k;
    second.restore(); applyEnv(); renderer.shadowMap.needsUpdate = true;
  }
  renderer.setRenderTarget(colorRT); renderer.setClearColor(scene.fog.color, 1); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = normalMat; const fg = scene.fog; scene.fog = null;
  renderer.setRenderTarget(normalRT); renderer.setClearColor(0x8080ff, 1); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.fog = fg;
  renderer.setRenderTarget(null); renderer.clear();
  renderer.render(quadScene, quadCam);
  camera.layers.set(1); renderer.render(scene, camera);
}

await import('./stage.js').then(m => m.init({ THREE, R, scene, camera, renderer, render, state, cables, lanterns, updateCables, poseRig, A, P, V, W, H, comp, skyMat, groundMat, halo, haloTex, beacons, sunDir, deco, footprints, modelStars, cableGroup, C, WIRE, M, Bm, ringAt, deckEdge, nearestRingT, nearestDeckT, arcRing, tInfra, tWorker, fpMat, puddleMat }));
window.ready = true;
