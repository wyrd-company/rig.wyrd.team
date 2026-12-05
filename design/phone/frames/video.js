// The phone video: one timeline drives both the 3D frames (rendered ahead of time, as the phone would get them)
// and the page furniture with a visible touch point. 24 fps.
//   index.html?f=video&r=3            exposes window.VID = { fps, dur, specs(), draw(i) }
const { F, drawLeaders, ANCH, touch: touchEl, trail } = window.FR;
const FPS = 24;
const load = async n => (await (await fetch('../model/' + n)).json());
const shots = [...await load('shots-phone.json'), ...await load('shots-holds.json'), ...await load('shots-extra.json')];
const CAM = Object.fromEntries(shots.map(s => [s.name, s.cam]));
const FROM = Object.fromEntries(shots.map(s => [s.name, s.from]));
// the pulled-apart Rig framed into the top of a full upright frame, so the sheet can rise over the rest
CAM.manifestFull = { pos: [190, 165, -240], tgt: [21.6, -35.9, -26.9], fov: 53 }; FROM.manifestFull = 'manifest';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = u => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpCam = (A, B, e) => ({ pos: A.pos.map((v, i) => lerp(v, B.pos[i], e)), tgt: A.tgt.map((v, i) => lerp(v, B.tgt[i], e)), fov: lerp(A.fov, B.fov, e) });

// ------------------------------------------------------------------ 3D timeline
// event steps of the events wire, by trace progress (from the model)
const EVU = ANCH.wireAll.anchors.__steps.map(s => s[2]);
const evAt = k => { const i = Math.floor(k), f = k - i; return i >= 4 ? 1 : lerp(i < 0 ? 0.80 : EVU[i], EVU[i + 1], f); }; // k in steps 0..4
const T3 = []; // [t0, t1, (u, t) => spec]
const seg = (t0, t1, fn) => T3.push([t0, t1, fn]);
const hold = (t0, t1, name, extra = {}) => seg(t0, t1, () => ({ from: FROM[name], cam: CAM[name], ...extra }));
const fly = (t0, t1, a, b, extra = () => ({})) => seg(t0, t1, (u, t) => { const e = ease(u); const look = FROM[a] === FROM[b] && !extra(u, t).to ? {} : { to: FROM[b] ?? null, mix: e }; return { from: FROM[a], cam: lerpCam(CAM[a], CAM[b], e), ...look, ...extra(u, t, e) }; });

seg(0, 4.5, (u, t) => ({ from: 'arrive', cam: CAM.arrive, gait: 1, travel: -50 * (1 - easeOut(u / 0.75)), settle: clamp((u - 0.72) / 0.28), time: t }));
hold(4.5, 5.5, 'arrive');
fly(5.5, 7.7, 'arrive', 'l1');
hold(7.7, 8.5, 'l1');
hold(8.5, 10.8, 'l1');
hold(10.8, 11.2, 'l1');
fly(11.2, 12.4, 'l1', 'part'); hold(12.4, 14.4, 'part');
fly(14.4, 15.5, 'part', 'l1'); hold(15.5, 15.9, 'l1');
fly(15.9, 18.1, 'l1', 'l2'); hold(18.1, 19.1, 'l2');
fly(19.1, 20.1, 'l2', 'cabin', () => ({ explode: 0 }));
seg(20.1, 22.9, (u) => ({ from: 'hero', cam: CAM.cabin, explode: clamp(u / 0.64) }));
fly(22.9, 24.1, 'cabin', 'wires', (u) => ({ explode: 1 - clamp(u / 0.5) }));
hold(24.1, 25.0, 'wires');
fly(25.0, 26.2, 'wires', 'wire', () => ({ trace: null }));
seg(26.2, 30.3, (u, t) => ({ from: 'wireEvents', cam: CAM.wire, trace: 'events', traceP: evAt(-1 + 5 * clamp((t - 26.2) / 3.5)), time: t }));
seg(30.3, 31.8, (u, t) => ({ from: 'wireEvents', cam: CAM.wire, trace: 'events', traceP: lerp(1, EVU[1], ease((t - 30.4) / 0.5)), time: t }));
fly(31.8, 33.0, 'wire', 'l2', () => ({ trace: 'events', traceP: EVU[1] }));
hold(33.0, 33.5, 'l2');
fly(33.5, 35.1, 'l2', 'l4'); hold(35.1, 35.9, 'l4');
fly(35.9, 37.1, 'l4', 'land_frame'); hold(37.1, 37.8, 'land_frame');
fly(37.8, 38.9, 'land_frame', 'land_own'); hold(38.9, 39.5, 'land_own');
fly(39.5, 40.6, 'land_own', 'landing'); hold(40.6, 42.0, 'landing');
fly(42.0, 43.5, 'landing', 'manifestFull', (u, t, e) => ({ to: null, layers: e }));
hold(43.5, 44.8, 'manifestFull', { layers: 1 });
fly(44.8, 46.4, 'manifestFull', 'l3', (u, t, e) => ({ layers: 1 - e })); hold(46.4, 47.5, 'l3');
fly(47.5, 48.9, 'l3', 'arrive'); hold(48.9, 49.9, 'arrive');
hold(49.9, 51.0, 'arrive');
const DUR = 51.0;

function spec3(i) {
  const t = i / FPS; const s = T3.find(([a, b]) => t >= a && t < b) || T3[T3.length - 1];
  const sp = s[2](clamp((t - s[0]) / (s[1] - s[0])), t);
  return { showSteps: false, anchors: [], ...sp, name: 'f' + String(i).padStart(5, '0') };
}

// ------------------------------------------------------------------ the furniture
// scenes: [t0, t1, frameId, (t, u) => params]   params: {cap, tag, sheet (px down), img: [h%, posY%], touch: [x, y, down], trail, swap (html edit)}
const SC = [];
const sc = (t0, t1, id, fn = () => ({})) => SC.push([t0, t1, id, fn]);
const fade = (t, a, d = 0.3) => clamp((t - a) / d);
const tap = (t, at, x, y) => (t > at - 0.45 && t < at + 0.35) ? [x, y, t >= at && t < at + 0.2] : null;
const drag = (t, a, b, x0, y0, x1, y1) => (t > a - 0.25 && t < b + 0.25) ? [lerp(x0, x1, ease((t - a) / (b - a))), lerp(y0, y1, ease((t - a) / (b - a))), t >= a && t <= b] : null;

sc(0, 5.5, '01-arrive', t => ({ cap: fade(t, 2.6, 0.6), tag: 0, rail: fade(t, 3.2, 0.5), touch: drag(t, 5.0, 5.6, 200, 660, 200, 400) }));
sc(5.5, 7.7, '02-level-01', t => ({ cap: fade(t, 7.1), tag: 0, touch: drag(t, 5.0, 5.6, 200, 660, 200, 400) }));
sc(7.7, 8.9, '02-level-01', t => ({ cap: 1, tag: fade(t, 7.7, 0.4), touch: tap(t, 8.8, 200, 588) }));
sc(8.9, 10.6, '06-plate', t => { const up = 1 - ease((t - 8.9) / 0.3), dn = ease((t - 10.35) / 0.25); const k = Math.max(up, dn); return { sheet: k * 420, img: [lerp(58, 100, k), lerp(40, 50, k)], tag: 1, touch: tap(t, 10.3, 352, 490) }; });
sc(10.6, 10.8, '02-level-01', t => ({ cap: 1, tag: 1 }));
sc(10.8, 12.4, '02-level-01', t => ({ cap: 1 - fade(t, 11.2), tag: 1 - fade(t, 11.2, 0.2), touch: tap(t, 11.0, 70, 400) }));
sc(12.4, 15.9, '07-landmark', t => { const up = 1 - ease((t - 12.2) / 0.3), dn = ease((t - 14.4) / 0.35); const y = Math.max(up, dn) * 420; return { sheet: y, img: [lerp(62, 100, Math.max(up, dn)), lerp(30, 0, Math.max(up, dn))], tag: t < 14.3 ? fade(t, 12.5) : 0, touch: drag(t, 14.4, 14.75, 195, 455, 195, 800) }; });
sc(11.6, 12.4, '07-landmark', t => { const up = 1 - ease((t - 12.0) / 0.4); return { sheet: up * 420, img: [lerp(62, 100, up), lerp(30, 0, up)], tag: 0 }; });
sc(15.5, 18.1, '02-level-01', t => ({ cap: t < 16 ? fade(t, 15.5) : 1 - fade(t, 16.1, 0.3), tag: t < 15.9 ? fade(t, 15.5) : 1 - fade(t, 15.9, 0.2), touch: drag(t, 15.9, 16.5, 200, 660, 200, 380) }));
sc(17.4, 19.1, '03-level-02', t => ({ cap: fade(t, 17.7), tag: fade(t, 18.1, 0.4), touch: tap(t, 19.0, 290, 735) }));
sc(19.1, 22.9, '08-cabin', t => { const up = 1 - ease((t - 19.9) / 0.3); const dn = ease((t - 22.9) / 0.3); const k = Math.max(up, dn); return { sheet: k * 380, img: [lerp(66, 100, k), lerp(18, 50, k)], tag: t > 21.9 ? fade(t, 21.9, 0.4) : 0, step: Math.min(4, Math.floor(clamp((t - 20.1) / 1.8) * 5)), touch: tap(t, 22.8, 195, 805) }; });
sc(22.9, 25.0, '09-wires', t => { const up = 1 - ease((t - 23.6) / 0.3), dn = ease((t - 25.05) / 0.3); const k = Math.max(up, dn); return { sheet: k * 440, img: [lerp(58, 100, k), lerp(40, 50, k)], touch: tap(t, 24.8, 100, 626) }; });
sc(25.0, 31.8, '10-wire', t => { const up = 1 - ease((t - 25.6) / 0.3), dn = ease((t - 31.8) / 0.3); const k = Math.max(up, dn); const kk = t < 30.4 ? clamp((t - 26.2) / 3.5) * 5 - 1 : 1; return { sheet: k * 410, img: [lerp(62, 100, k), lerp(36, 50, k)], wire: t < 26.2 ? -1 : t < 30.4 ? Math.floor(kk + 0.001) : 1, markersA: fade(t, 26.0), touch: tap(t, 30.3, 79, 570) }; });
sc(31.8, 33.5, '03-level-02', t => ({ cap: fade(t, 32.6), tag: fade(t, 33.0, 0.3), touch: tap(t, 31.7, 65, 805) || tap(t, 33.4, 355, 412) }));
sc(33.5, 35.9, '05-level-04', t => ({ cap: fade(t, 34.7), tag: fade(t, 35.1, 0.4), touch: tap(t, 33.4, 355, 412) || drag(t, 35.8, 36.3, 200, 660, 200, 400) }));
sc(35.9, 42.0, '11-landing', t => { const lv = t < 37.8 ? 0 : t < 39.5 ? 1 : 2; return { cap: t < 36.8 ? 0 : 1, land: lv, tag: t > 40.6 ? fade(t, 40.7) : 0, chipsA: t > 40.6 ? fade(t, 40.8) : 0, touch: drag(t, 35.8, 36.3, 200, 660, 200, 400) || drag(t, 37.7, 38.2, 200, 660, 200, 400) || drag(t, 39.4, 39.9, 200, 660, 200, 400) || tap(t, 41.9, 325, 805) }; });
sc(42.0, 44.8, '12-manifest', t => { const up = 1 - ease((t - 42.6) / 0.4); return { sheet: up * 500, img: [100, 50], tag: 0, touch: tap(t, 44.7, 195, 676) }; });
sc(44.8, 47.5, '04-level-03', t => { const dn = ease((t - 44.85) / 0.3); return { sheet2: dn, cap: fade(t, 45.9), tag: fade(t, 46.4, 0.4), touch: tap(t, 47.4, 355, 458) }; });
sc(47.5, DUR, '01-arrive', t => ({ cap: fade(t, 48.6), tag: 0 }));

const SEQ = i => `../model/out/v/f${String(i).padStart(5, '0')}.jpg`;
let screen;
async function draw(i) {
  const t = i / FPS;
  const list = SC.filter(([a, b]) => t >= a && t < b); const s = list[list.length - 1] || SC[SC.length - 1];
  const [t0, t1, id, fn] = s; const p = fn(t, (t - t0) / (t1 - t0));
  const f = F[id]();
  let html = f.html.replace(/<img class="bg" src="[^"]*"/, `<img class="bg" src="${SEQ(i)}"`);
  if (screen) screen.remove();
  screen = document.createElement('div'); screen.className = 'screen' + (f.dark || (id === '10-wire') ? ' dark' : ''); screen.innerHTML = html; document.body.appendChild(screen);
  const $$ = q => [...screen.querySelectorAll(q)];
  if (p.img) { const im = screen.querySelector('img.bg'); im.style.height = p.img[0] + '%'; im.style.objectPosition = `50% ${p.img[1]}%`; }
  // the cabin's start order
  if (p.step != null) $$('.chips .chip').forEach((c, k) => { c.textContent = k === p.step ? `${k + 1} ${['Define', 'Provision', 'Build', 'Configure', 'Serve'][k]}` : String(k + 1); c.style.cssText = k === p.step ? 'background:var(--ink);color:var(--paper)' : k > p.step ? 'color:var(--mute);border-color:var(--mute)' : ''; });
  if (p.step != null) { const lede = screen.querySelector('.sheet .lede'); const words = [['Define.', 'The Toha stencil renders the workspace definition.'], ['Provision.', 'The crane selects the policies, binds the container and issues its key.'], ['Build.', 'The shell, then the modules: each a Dev Container Feature.'], ['Configure.', 's6-overlay runs ansible-setup; chezmoi runs as vscode.'], ['Serve.', 'T3 Code, Dagu, Caddy and Vector come up.']][p.step]; lede.innerHTML = `<b style="font-weight:600">${words[0]}</b> ${words[1]}`; }
  // the traced wire: which step the pulse has reached
  if (p.wire != null) {
    const cur = p.wire; const ev = [['GitHub light', 'A signed webhook: a push to main.'], ['Trowel pod · leg 02', 'Accepts the webhook and publishes it.'], ['NATS trunk', 'The ring pipe round the hull. One stream; every cabin listens.'], ['Trowel dish · cabin roof', 'Takes the events for its repositories.'], ['Dagu · in the cabin', 'Queues the job on the shared update queue.']];
    $$('.steps button').forEach((b, k) => { b.className = (k <= cur ? 'lit' : '') + (k === cur ? ' cur' : ''); });
    const now = screen.querySelector('.stepnow'); now.style.opacity = cur < 0 ? 0 : 1; if (cur >= 0) now.innerHTML = `<b>${cur + 1} · ${ev[cur][0]}</b><p>${ev[cur][1]}</p>`;
    $$('.marker').forEach((m, k) => { m.className = k <= cur ? (k === cur ? 'marker cur' : 'marker') : 'marker dim'; m.style.opacity = (p.markersA ?? 1) * (k <= Math.max(cur, 0) || t > 30.3 ? 1 : 0.0); });
    $$('.sheet .k + .k, .marker + .k').forEach(e => { e.style.opacity = p.markersA ?? 1; });
  }
  // a landing: which one
  if (p.land != null && p.land < 2) {
    const L = [['Frame', 37, 1, 'The operator confirms the problem, what must hold and what success looks like.', 'Operator', 'the decider', ['designing']], ['Own', 42, 2, 'The work gets an owner and a finish line: an issue, a task with a Definition of Done, a pull request.', 'Agent', 'the owner', ['task-authoring', 'task-ownership']]][p.land];
    screen.querySelector('.cap .k').textContent = `04 · Landing ${L[2]} of 5 · ${L[1]} m`; screen.querySelector('.cap h1').textContent = L[0]; screen.querySelector('.cap p').textContent = L[3];
    $$('nav.alt button').forEach((b, k) => { const n = 5 - k; if (k < 5) { b.className = n === L[2] ? 'on' : ''; b.textContent = n === L[2] ? `${n} ${L[0]}` : n; } });
  }
  if (p.chipsA != null) $$('.chips, .chips ~ *, .k.halo').forEach(e => { if (e.closest('.cap')) return; e.style.opacity = p.chipsA; });
  if (p.cap != null) $$('.cap, p.halo').forEach(e => { e.style.opacity = p.cap; });
  if (p.rail != null) $$('nav.alt, .row').forEach(e => { e.style.opacity = p.rail; });
  if (p.sheet != null) $$('.sheet').forEach(e => { e.style.transform = `translateY(${p.sheet}px)`; });
  if (p.sheet2 != null) { /* leaving the manifest: its sheet drops away over the new view */
    const man = F['12-manifest']().html.replace(/<img[^>]*>/, ''); const d = document.createElement('div'); d.innerHTML = man; d.querySelectorAll('.wm, .tag, nav.dock').forEach(e => e.remove()); const sh = d.querySelector('.sheet'); sh.style.transform = `translateY(${p.sheet2 * 520}px)`; screen.querySelector('nav.dock').before(sh);
  }
  if (p.stand != null) { const b = screen.querySelector('.row'); b.style.opacity = p.stand; if (p.stopped) b.querySelector('.btn').innerHTML = '<svg viewBox="0 0 18 18" style="width:18px;height:18px"><path d="M5 3l10 6-10 6z" fill="currentColor"/></svg>Walk on'; }
  if (p.turnNote === false || (p.turnNote == null && id === '02-level-01')) {}
  if (p.turnNote) screen.insertAdjacentHTML('beforeend', '<div class="halo km" style="position:absolute;left:16px;bottom:140px">Turned 22° of a 60° arc</div>');
  if (id === '06-look-round') {}
  await Promise.all([...screen.querySelectorAll('img')].map(im => im.complete ? 1 : new Promise(r => { im.onload = im.onerror = r; })));
  const tagA = p.tag ?? 1;
  if (tagA > 0.01) drawLeaders(screen, ANCH[f.shot]);
  $$('.tag, svg.leaders').forEach(e => { e.style.opacity = tagA; });
  if (p.touch) { screen.insertAdjacentHTML('beforeend', touchEl(p.touch[0], p.touch[1])); const te = screen.querySelector('.touch'); if (p.touch[2]) { te.style.background = 'rgba(255,255,255,.7)'; te.style.transform = 'scale(.86)'; } }
  return true;
}
await document.fonts.ready;
window.VID = { fps: FPS, dur: DUR, frames: Math.round(DUR * FPS), specs: () => Array.from({ length: Math.round(DUR * FPS) }, (_, i) => spec3(i)), manRange: [Math.round(42.0 * FPS), Math.round(44.8 * FPS)], draw };
window.frameReady = true;
