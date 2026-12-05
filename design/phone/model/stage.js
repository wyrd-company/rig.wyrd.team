// Stage: stations (stills), labels, site chrome, ghost / trace mode, video timeline.
let X;
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const css = c => '#' + c.toString(16).padStart(6, '0');

export function init(ctx) {
  X = ctx; const { THREE, R, scene, camera, V, A, P, W, H, WIRE, C } = X;

  // ------------------------------------------------------------------ ghost mode
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x1b2247, fog: false });
  const ghostWin = new THREE.MeshBasicMaterial({ color: 0x33427f, fog: false });
  const ghostGround = new THREE.MeshBasicMaterial({ color: 0x171d3c, fog: false });
  const paleMat = new THREE.MeshBasicMaterial({ color: 0xe6c39c, fog: false });
  const paleWin = new THREE.MeshBasicMaterial({ color: 0xe6c39c, fog: false });
  const solids = [];
  scene.traverse(o => { if (o.isMesh && o.layers.mask === 1) { o.userData.om = o.material; solids.push(o); } });
  const ground = scene.children.find(o => o.isMesh && o.geometry.type === 'CircleGeometry');
  const decoSet = new Set(); X.deco.traverse(o => decoSet.add(o));
  let ghostKey = '';
  // mode: 0 none, 1 dark (wire mode), 2 pale (focus: everything else becomes a line drawing)
  function setGhost(mode, keep = []) {
    const key = mode ? mode + ':' + keep.join(',') : '';
    if (key === ghostKey) return; ghostKey = key; X.state.shadowDirty = true;
    const keepObjs = new Set(keep.map(k => R.parts[k]).filter(Boolean));
    const kept = o => { for (let p = o; p; p = p.parent) if (keepObjs.has(p)) return true; return false; };
    for (const o of solids) {
      if (!mode || kept(o) || (mode === 2 && (o === ground || decoSet.has(o)))) { o.material = o.userData.om; o.castShadow = o !== ground; }
      else { o.material = mode === 1 ? (o === ground ? ghostGround : (o.userData.emissive ? ghostWin : ghostMat)) : (o.userData.emissive ? paleWin : paleMat); o.castShadow = false; }
    }
    X.deco.visible = mode !== 1; X.footprints.visible = mode !== 1;
    X.comp.uniforms.ink.value.set(mode === 1 ? 0x5f78d0 : 0x1c1a30);
    X.comp.uniforms.inkA.value = mode === 2 ? 0.42 : 1;
    X.comp.uniforms.inkFar.value.set(mode === 1 ? 240 : 260, mode === 1 ? 620 : 900);
    X.state.ghost = mode === 1 ? 1 : 0;
  }

  // ------------------------------------------------------------------ wires / traces
  const WN = { ingress: 'Ingress', creds: 'Credentials', events: 'Events', models: 'Model exchanges', telemetry: 'Telemetry', skills: 'Skills' };
  function showWires(list) { for (const c of X.cables) { const v = c.wire === 'rope' || !list || list.includes(c.wire); c.mesh.visible = v; if (c.halo) c.halo.visible = v; } }
  const traceGroup = new THREE.Group(); scene.add(traceGroup);
  const traces = {};
  const kz = 0; // kaizen cabin index
  const tracePaths = {
    ingress: () => {
      const tK = X.nearestDeckT(A('cab0:door')());
      return { pts: [A('visitor'), () => A('foot:infra')().add(V(1.5, 1.2, 2.2)), () => A('shin:infra')().add(V(0.8, 0, 1.2)), () => A('knee:infra')().add(V(0.6, 1.4, 1.6)), A('edge'), A('pocketid'), A('hip:infra'), ...X.arcRing(X.deckEdge, X.tInfra, tK, 8), () => A('cab0:door')().add(V(0, -1.0, 0)), A('cab0:door')],
        steps: [[A('visitor'), 'A browser asks for a workspace', 'T3 Code, Dagu or any *.workspace subdomain'], [A('edge'), 'Edge Caddy', 'reads the workspace’s Docker labels, even across workers'], [A('pocketid'), 'Pocket ID', 'the Dagu route asks for a login and an edge policy'], [X.deckEdge((X.tInfra + tK) / 2 + 0.0), 'Shared overlay network', 'edge reaches the container directly'], [A('cab0:door'), 'Caddy inside the workspace', 'routes to T3 Code, loopback Dagu, or a dev server']] };
    },
    events: () => {
      const tK = X.nearestRingT(A('cab2:trowel')());
      return { pts: [A('github'), A('trowelHome'), A('nats'), A('hip:worker'), ...X.arcRing(X.ringAt, X.tWorker, tK, 14), () => { const a = X.ringAt(tK)(); return V(a.x, a.y + 2, a.z - 1.2); }, () => { const b = A('cab2:trowel')(); return V(b.x, b.y - 0.4, -7.0); }, A('cab2:trowel')],
        steps: [[() => A('trowelHome')().lerp(A('github')(), 0.04), 'GitHub', 'a signed webhook: a push to main'], [A('trowelHome'), 'Shared Trowel', 'accepts the webhook, publishes it'], [A('nats'), 'NATS JetStream', 'the trunk every event rides'], [X.ringAt((X.tWorker + tK) / 2), 'Round the keel', 'one stream, every workspace listening'], [A('cab2:trowel'), 'Workspace Trowel → Dagu', 'picks its repositories, queues the job']] };
    },
    creds: () => ({ pts: [A('vault'), P(-1, 16, 0.2), P(-3.6, 20, 0.4), ...[0.02, 0.2, 0.4, 0.6, 0.8, 0.98].map(t => () => R.body.localToWorld(R.treeCurve.getPointAt(t)))],
      steps: [[A('vault'), 'OpenBao', 'secrets, certificates, Transit signing'], [A('treeBase'), 'Wyrwood', 'a controller, and an agent on every Docker host'], [A('cab5:roof'), 'Two sockets per cabin', 'a Vault socket and an SSH agent socket, bound by policy'], [A('treeTop'), 'Nothing to steal', 'the container holds no token']] }),
  };
  function buildTrace(wire) {
    if (traces[wire]) return traces[wire];
    const def = tracePaths[wire](); const pts = def.pts.map(p => (typeof p === 'function' ? p() : p));
    for (let i = pts.length - 1; i > 0; i--) { const d = pts[i].distanceTo(pts[i - 1]); if (d > 24) { const n = Math.ceil(d / 16); const ins = []; for (let k = 1; k < n; k++) ins.push(pts[i - 1].clone().lerp(pts[i], k / n)); pts.splice(i, 0, ...ins); } }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.25);
    const segs = 500; const col = WIRE[wire];
    const core = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.15, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthTest: false }));
    const mid = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 0.34, 6), new THREE.MeshBasicMaterial({ color: col, fog: false, depthTest: false, transparent: true, opacity: 0.9 }));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, 1.0, 6), new THREE.MeshBasicMaterial({ color: col, fog: false, depthTest: false, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    const g = new THREE.Group(); for (const m of [glow, mid, core]) { m.layers.set(1); m.renderOrder = 10; g.add(m); }
    const head = X.halo(g, col, 11, 0, 0, 0, 1); head.material.depthTest = false; head.renderOrder = 12;
    const beads = []; for (let i = 0; i < 9; i++) { const b = X.halo(g, 0xffffff, 3.6, 0, 0, 0, 0.95); b.material.depthTest = false; b.renderOrder = 11; beads.push(b); }
    traceGroup.add(g);
    // step params
    const samples = curve.getSpacedPoints(600);
    const steps = def.steps.map(([a, title, sub]) => { const p = a(); let bi = 0, bd = 1e9; samples.forEach((s, i) => { const d = s.distanceTo(p); if (d < bd) { bd = d; bi = i; } }); return { a, title, sub, u: bi / 600, at: () => curve.getPointAt(bi / 600) }; });
    const idxCount = core.geometry.index.count;
    return traces[wire] = { g, curve, core, mid, glow, head, beads, steps, idxCount, len: curve.getLength() };
  }
  function setTrace(wire, prog = 1, time = 0) {
    for (const k in traces) traces[k].g.visible = false;
    if (!wire) return null;
    const t = buildTrace(wire); t.g.visible = true;
    const p = Math.max(0.001, Math.min(1, prog));
    for (const m of [t.core, t.mid, t.glow]) m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * p / 36) * 36);
    t.head.position.copy(t.curve.getPointAt(p)); t.head.visible = p < 0.999;
    t.beads.forEach((b, i) => { const u = ((time * 0.11 + i / t.beads.length) % 1); b.visible = u < p - 0.004; if (b.visible) b.position.copy(t.curve.getPointAt(u)); });
    return t;
  }

  // ------------------------------------------------------------------ manifest explode
  const layerObjs = [[R.parts.rack, R.parts.crane, R.hero, R.parts.wyrwood], [R.parts.workbench], [R.parts.mast]];
  layerObjs.forEach(arr => arr.forEach(o => { o.userData.y0 = o.position.y; }));
  function setLayers(k) { layerObjs.forEach((arr, i) => arr.forEach(o => { o.position.y = o.userData.y0 + k * [11, 24, 33][i]; })); }

  // ------------------------------------------------------------------ DOM: chrome
  const chrome = $('#chrome'), labelsEl = $('#labels'), leaders = $('#leaders');
  leaders.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const levels = [
    { k: 4, name: 'Rigging', what: 'technique', m: '36–65 m' },
    { k: 3, name: 'Workbench', what: 'tools', m: '34 m' },
    { k: 2, name: 'Cabins', what: 'workspaces', m: '22–34 m' },
    { k: 1, name: 'Legs & keel', what: 'host roles', m: '0–22 m' },
  ];
  chrome.innerHTML = `
    <div class="wm"><b>WYRD</b><span>stack&nbsp;/ the&nbsp;rig</span></div>
    <div class="nav"><span data-m="climb">Climb</span><span data-m="wires">Wires</span><span data-m="manifest">Manifest</span></div>
    <div class="alt">${levels.map(l => `<div class="lv" data-k="${l.k}"><i></i><b>${String(l.k).padStart(2, '0')} ${l.name}</b><span>${l.what} · ${l.m}</span></div>`).join('')}<div class="lv gnd" data-k="0"><i></i><b>00 Ground</b><span>you are here</span></div></div>
    <div class="tb"><div class="kick"></div><h1></h1><p></p></div>
    <div class="legend">${Object.keys(WN).map(k => `<span data-w="${k}"><i style="background:${css(WIRE[k])}"></i>${WN[k]}</span>`).join('')}</div>
    <div class="hint"></div>
    <div class="panel"></div>
    <div class="hero-title"><div class="ht-k"></div><h1></h1><p></p></div>
    <div class="fade"></div>`;
  const tb = chrome.querySelector('.tb'), panel = chrome.querySelector('.panel'), heroTitle = chrome.querySelector('.hero-title'), fadeEl = chrome.querySelector('.fade');

  function setChrome(c = {}) {
    const stage = $('#stage'); stage.className = c.theme === 'light' ? 'light' : 'ink';
    chrome.style.opacity = c.hide ? 0 : 1;
    chrome.querySelectorAll('.nav span').forEach(s => s.classList.toggle('on', s.dataset.m === (c.mode || 'climb')));
    chrome.querySelectorAll('.alt .lv').forEach(s => s.classList.toggle('on', +s.dataset.k === (c.level ?? -1)));
    chrome.querySelector('.alt').style.opacity = c.noAlt ? 0 : (c.altA ?? 1);
    chrome.querySelectorAll('.legend span').forEach(s => { s.classList.toggle('on', !!c.wire && s.dataset.w === c.wire); s.classList.toggle('off', !!c.wire && s.dataset.w !== c.wire); });
    chrome.querySelector('.legend').style.opacity = c.noLegend ? 0 : 1;
    tb.style.opacity = c.title ? (c.titleA ?? 1) : 0;
    if (c.title) { tb.querySelector('.kick').textContent = c.kick || ''; tb.querySelector('h1').innerHTML = c.title; tb.querySelector('p').innerHTML = c.blurb || ''; tb.style.transform = `translateY(${(1 - (c.titleA ?? 1)) * 18}px)`; }
    chrome.querySelector('.hint').innerHTML = c.hint || ''; chrome.querySelector('.hint').style.opacity = c.hint ? (c.hintA ?? 1) : 0;
    heroTitle.style.opacity = c.hero ? (c.heroA ?? 1) : 0;
    if (c.hero) { heroTitle.querySelector('.ht-k').innerHTML = c.hero.k; heroTitle.querySelector('h1').innerHTML = c.hero.t; heroTitle.querySelector('p').innerHTML = c.hero.p; heroTitle.className = 'hero-title ' + (c.hero.cls || ''); }
    panel.style.opacity = c.panel ? (c.panelA ?? 1) : 0;
    if (c.panel) panel.innerHTML = c.panel;
    fadeEl.style.opacity = c.fade || 0; fadeEl.style.background = c.fadeCol || '#141a33';
  }

  // ------------------------------------------------------------------ labels
  const proj = (p) => { const v = p.clone().project(camera); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z }; };
  // labels: [{a: anchorName|fn, t, s, side:'L'|'R', col}] ; layout fixed by `layoutCam` then leaders follow
  function layoutLabels(labels, o = {}) {
    const colL = o.colL ?? 470, colR = o.colR ?? 1450, top = o.top ?? 130, bottom = o.bottom ?? 950;
    const items = labels.map(l => { const fn = typeof l.a === 'string' ? A(l.a) : l.a; const p = proj(fn()); return { ...l, fn, p, side: l.side || (p.x < (o.pivot ?? W / 2) ? 'L' : 'R') }; });
    for (const side of ['L', 'R']) {
      const col = items.filter(i => i.side === side).sort((a, b) => (a.ord ?? a.p.y) - (b.ord ?? b.p.y));
      const hts = col.map(i => (i.s ? 62 : 36) + (i.s && i.s.length > 46 ? 20 : 0) + (i.s && i.s.length > 92 ? 20 : 0));
      const gap = 14; let ys = col.map(i => i.y ?? i.p.y);
      // push apart downward then clamp upward
      const sideTop = (side === 'L' ? o.topL : o.topR) ?? top, sideBot = (side === 'L' ? o.bottomL : o.bottomR) ?? bottom;
      for (let k = 0; k < col.length; k++) { ys[k] = Math.max(ys[k], k ? ys[k - 1] + hts[k - 1] / 2 + hts[k] / 2 + gap : sideTop + hts[k] / 2); }
      let over = col.length ? ys[col.length - 1] + hts[col.length - 1] / 2 - sideBot : 0;
      if (over > 0) for (let k = col.length - 1; k >= 0; k--) { ys[k] = Math.min(ys[k], k < col.length - 1 ? ys[k + 1] - hts[k + 1] / 2 - hts[k] / 2 - gap : sideBot - hts[k] / 2); }
      col.forEach((i, k) => { i.ly = ys[k]; i.lx = i.x ?? (side === 'L' ? colL : colR); });
    }
    return items;
  }
  function drawLabels(items, alpha = 1, o = {}) {
    labelsEl.innerHTML = ''; let svg = '';
    labelsEl.style.opacity = alpha; leaders.style.opacity = alpha;
    items.forEach((i, k) => {
      const a = i.alpha ?? 1; if (a <= 0.01) return;
      const p = proj(i.fn()); const d = el('div', 'lab ' + i.side + (i.cls ? ' ' + i.cls : ''), `<b>${i.t}</b>${i.s ? `<span>${i.s}</span>` : ''}`);
      d.style.top = i.ly + 'px'; if (i.side === 'L') d.style.right = (W - i.lx) + 'px'; else d.style.left = i.lx + 'px';
      d.style.opacity = a; if (i.col) d.style.setProperty('--c', i.col);
      labelsEl.appendChild(d);
      const ex = i.side === 'L' ? i.lx + 2 : i.lx - 2; const kx = i.side === 'L' ? Math.min(ex + 34, Math.max(ex + 12, p.x - 8)) : Math.max(ex - 34, Math.min(ex - 12, p.x + 8));
      svg += `<g opacity="${a}"><polyline points="${ex},${i.ly} ${kx},${i.ly} ${p.x.toFixed(1)},${p.y.toFixed(1)}" /><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" ${i.col ? `style="fill:${i.col}"` : ''}/></g>`;
    });
    leaders.innerHTML = svg;
  }
  function drawSteps(tr, prog, alpha = 1) {
    // numbered markers on the trace
    let html = '';
    tr.steps.forEach((s, k) => { const on = prog >= s.u - 0.002; const p = proj(s.at()); html += `<div class="step ${on ? 'on' : ''}" style="left:${p.x}px;top:${p.y}px;opacity:${alpha}">${k + 1}</div>`; });
    return html;
  }

  // ------------------------------------------------------------------ draw one state
  let lastLabelKey = '', laid = null, poseKey = 'x';
  function draw(S) {
    X.state.night = S.night || 0;
    X.poseRig(R, { travel: S.travel || 0, gait: S.gait || 0, time: S.time || 0, settle: S.settle || 0 });
    R.setExplode(S.explode || 0); setLayers(S.layers || 0);
    if (R.eye) { R.eye.rotation.y = Math.sin((S.time || 0) * 0.7) * 0.25; R.eye.rotation.z = Math.sin((S.time || 0) * 0.45) * 0.12; }
    R.visitor.visible = !(S.gait > 0) && !S.noVisitor; R.visitor.scale.setScalar(1.25 * (S.visitorA ?? 1) + 0.001);
    R.world.updateMatrixWorld(true);
    const pk = [S.travel || 0, S.gait || 0, S.settle || 0, S.explode || 0, S.layers || 0].join(',');
    if (pk !== poseKey) { X.updateCables(); poseKey = pk; X.state.shadowDirty = true; }
    setGhost(S.ghost || 0, S.keep || []);
    showWires(S.wires === undefined ? null : S.wires);
    for (const c of X.cables) if (c.wire === 'ingress' && c.pts.length === 2) { c.mesh.visible = c.mesh.visible && R.visitor.visible; if (c.halo) c.halo.visible = c.mesh.visible; }
    X.modelStars.visible = !S.wires || S.wires.includes('models');
    const tr = setTrace(S.trace, S.traceP ?? 1, S.time || 0);
    camera.fov = S.cam.fov || 32; camera.position.set(...S.cam.pos); camera.lookAt(...S.cam.tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    if (S.mix > 0.001) {
      const dA = (S.ghost || 0) === 1 ? 1 : 0, dB = (S.ghost2 || 0) === 1 ? 1 : 0;
      X.render({ k: S.mix, apply: () => { setGhost(S.ghost2 || 0, S.keep2 || []); X.state.ghost = dA + (dB - dA) * S.mix; }, restore: () => { setGhost(S.ghost || 0, S.keep || []); X.state.ghost = dA + (dB - dA) * S.mix; } });
    } else { X.state.ghost = (S.ghost || 0) === 1 ? 1 : 0; X.render(); }
    // DOM
    setChrome(S.chrome);
    const key = S.labelKey || '';
    if (S.labels && S.labels.length) {
      if (key !== lastLabelKey || !laid) { // lay out once at the settle camera
        if (S.layoutCam) { const keep = [camera.position.clone(), camera.quaternion.clone(), camera.fov]; camera.fov = S.layoutCam.fov || 32; camera.position.set(...S.layoutCam.pos); camera.lookAt(...S.layoutCam.tgt); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); laid = layoutLabels(S.labels, S.lay); camera.position.copy(keep[0]); camera.quaternion.copy(keep[1]); camera.fov = keep[2]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
        else laid = layoutLabels(S.labels, S.lay);
        lastLabelKey = key;
      }
      if (S.labelStagger != null) laid.forEach((i, k) => { i.alpha = Math.max(0, Math.min(1, (S.labelStagger - k * 0.12) / 0.3)); }); else laid.forEach(i => { i.alpha = 1; });
      drawLabels(laid, S.labelA ?? 1);
    } else { labelsEl.innerHTML = ''; leaders.innerHTML = ''; lastLabelKey = ''; laid = null; }
    if (tr && S.showSteps !== false) labelsEl.insertAdjacentHTML('beforeend', drawSteps(tr, S.traceP ?? 1, S.stepA ?? 1));
  }

  // ------------------------------------------------------------------ content
  const L = (a, t, s, extra = {}) => ({ a, t, s, ...extra });
  const tracePanel = (wire, title, lede, tr, prog = 1, foot = '') => `<div class="pk"><i style="background:${css(WIRE[wire])}"></i>Wire · ${WN[wire]}</div><h2>${title}</h2><p class="lede">${lede}</p><ol>${tr.steps.map((s, k) => `<li class="${prog >= s.u - 0.002 ? 'on' : ''}"><em>${k + 1}</em><div><b>${s.title}</b><span>${s.sub}</span></div></li>`).join('')}</ol>${foot ? `<p class="foot">${foot}</p>` : ''}`;

  const legParts = ['infra', 'worker', 'postgres', 'menagerie', 'workstation'].flatMap(id => ['leg:' + id, 'shin:' + id, 'foot:' + id]);
  const KEEP = { 1: ['hull', 'vault', 'xolotl', ...legParts], 2: ['rack', 'crane', 'hero', 'wyrwood'], 3: ['workbench'], 4: ['mast', ...X.lanterns.map(l => 'skill:' + l.name)] };
  R.cabins.forEach((c, i) => { R.parts['cab' + i] = c.g; });
  const ST = {};
  ST.arrive = { cam: { pos: [40, 8, -150], tgt: [34, 31, 0], fov: 30 }, noVisitor: true,
    chrome: { level: 0, hero: { k: 'rig.wyrd.team', t: 'The Rig', p: 'How Wyrd Company develops: everything we have assembled, standing on hosts by role and wired together. Climb it.' }, hint: 'scroll to climb &nbsp;·&nbsp; drag to look round &nbsp;·&nbsp; click any part' } };
  ST.legs = { cam: { pos: [26, 7, -106], tgt: [-7, 22.5, 0], fov: 34 }, ghost: 2, keep: KEEP[1], wires: ['events', 'telemetry'], noVisitor: true,
    chrome: { level: 1, kick: '01 · Legs & keel', title: 'Host roles', blurb: 'Five kinds of host carry everything. One playbook plants each foot: each role says which services it holds.' },
    lay: { colL: 600, colR: 1500, top: 140, bottomL: 640 },
    labels: [
      L('knee:infra', '01 Infra host', 'Swarm manager · edge ingress · Pocket ID · Wyrwood controller · Xolotl · Actions runner', { side: 'L' }),
      L('knee:worker', '02 Worker', 'NATS · Trowel · Deck · Seek · ClickHouse · OTel gateway · Grafana', { side: 'R' }),
      L('knee:postgres', '03 Postgres host', 'PostgreSQL', { side: 'R' }),
      L('shin:menagerie', '04 Workspace provisioning', 'Menagerie · Arcane agent', { side: 'R' }),
      L('shin:workstation', '05 Workstation', 'Wyrwood · Menagerie · Docker agent', { side: 'L' }),
      L('vaultFace', 'OpenBao', 'the vault under the keel: secrets, certificates, Transit signing', { side: 'R' }),
      L(X.ringAt(0.93), 'NATS trunk', 'the ring every event rides', { side: 'L' }),
    ] };
  ST.leg02 = { cam: { pos: [-4, 32, -44], tgt: [14.5, 23.6, -12.5], fov: 24 }, ghost: 2, keep: ['leg:worker', 'shin:worker', 'foot:worker'], wires: ['events', 'telemetry'], noVisitor: true,
    chrome: { level: 1, kick: '01 · Legs & keel / the shared services role', title: 'Leg 02', blurb: 'Every pod on a leg is a service that role runs. What it carries is what the role assigns it; nothing on the Rig is decoration.' },
    lay: { colL: 600, colR: 1470, top: 150, bottomL: 640 },
    labels: [
      L('nats', 'NATS', 'JetStream. GitHub events and model exchanges are published here', { side: 'R' }),
      L('trowelHome', 'Trowel', 'takes signed GitHub webhooks and publishes them to NATS', { side: 'L' }),
      L('clickhouse', 'ClickHouse', 'xolotl.exchanges and the otel database', { side: 'R' }),
      L('otel', 'OpenTelemetry gateway', 'OTLP traces, logs and metrics over TLS', { side: 'L' }),
      L('deckSvc', 'Deck', 'lets agents hold Discord conversations', { side: 'L' }),
      L('seekSvc', 'Seek', 'web search, deep research, scraping', { side: 'R' }),
      L('grafana', 'Grafana', null, { side: 'R' }),
    ] };
  ST.cabins = { cam: { pos: [54, 45, -86], tgt: [-6, 30.5, -3], fov: 26 }, ghost: 2, keep: KEEP[2], wires: ['ingress', 'creds'], noVisitor: true,
    chrome: { level: 2, kick: '02 · Cabins', title: 'Workspaces', blurb: 'A workspace is a long-running Dev Container for one product or theme. Menagerie hangs each from the Toha template, binds it to Wyrwood and issues its Xolotl key before first start.' },
    lay: { colL: 610, colR: 1440, top: 130, bottomL: 640 },
    labels: [
      L('crane', 'Menagerie', 'creates and manages the workspace containers', { side: 'R' }),
      L('toha', 'Toha template', 'renders devcontainer.json, config.yml and the workspace instructions', { side: 'R' }),
      L('hero:top', 'A new workspace', 'named, bound and keyed before it starts', { side: 'R' }),
      L('cab2:roof', 'One cabin, one product or theme', 'several projects and repositories inside', { side: 'L', a: () => A('cab2:door')() }),
      L('treeTop', 'Wyrwood', 'roots reach every cabin: a Vault socket and an SSH agent socket', { side: 'L' }),
      L('xolotlTop', 'Xolotl', 'the gateway every harness speaks through', { side: 'L' }),
    ] };
  ST.hero = { cam: { pos: [16.5, 39.5, -48], tgt: [-0.6, 31.6, -13.8], fov: 26 }, explode: 1, ghost: 2, keep: ['hero', 'crane'], wires: ['creds'], noVisitor: true,
    chrome: { level: 2, kick: '02 · Cabins / inside one', title: 'Inside a cabin', blurb: 'The shell is the Wyrd Ubuntu image, with s6-overlay as PID 1. Everything bolted inside is a Dev Container Feature. On every start Ansible applies the playbook, chezmoi lays out the shared home, and then the services come up.' },
    lay: { colL: 610, colR: 1500, top: 120, bottomL: 600, bottomR: 1000 },
    labels: [
      L('hero:s6', 's6-overlay', 'PID 1: starts everything, in order', { side: 'L' }),
      L('hero:ansible', 'Ansible', 'ansible-setup applies the workspace playbook', { side: 'L' }),
      L('hero:chezmoi', 'chezmoi', 'the shared vscode home: tools, settings, instructions', { side: 'L' }),
      L('hero:t3', 'T3 Code', 'where an operator directs agents', { side: 'R' }),
      L('hero:agents', 'Harnesses', 'five coding-agent CLIs, each installed as a Feature', { side: 'L' }),
      L('hero:dagu', 'Dagu', 'scheduled, on-demand and event-driven workflows', { side: 'R' }),
      L('hero:trowel', 'Trowel', 'turns NATS events into Dagu jobs', { side: 'R' }),
      L('hero:vector', 'Vector · OTel Collector', null, { side: 'R' }),
      L('hero:caddy', 'Caddy', 'the door: subdomains to dev servers', { side: 'R' }),
      L('hero:crate:state', 'What persists', 'workspace/ · state/ · /repos · shared mounts', { side: 'R' }),
      L('hero:roots', 'Wyrwood sockets', 'Vault and SSH agent, bind-mounted', { side: 'L' }),
    ] };
  ST.tools = { cam: { pos: [30, 50, 50], tgt: [-7.5, 37.6, 0.5], fov: 28 }, ghost: 2, keep: KEEP[3], wires: [], noVisitor: true,
    chrome: { level: 3, kick: '03 · Workbench', title: 'Tools', blurb: 'What every agent finds on the bench. chezmoi stocks it from four lists: Homebrew, npm, uv and one vendor script.' },
    lay: { colL: 610, colR: 1440, top: 120, bottomL: 640 },
    labels: [
      L('rackAgent', 'Agents · search · comms', 'deck · seek · ntfy · skate · agent-browser · mnemonic · t3c · opencode', { side: 'L' }),
      L('rackPlan', 'Plan · build · release', 'beholder · gh · gitpr · intentional · kanban-md · lefthook · task · toha · uv', { side: 'L' }),
      L('rackEvidence', 'Evidence · publishing', 'freeze · vhs · imagemagick · gifsicle · glow · awscli · postplan', { side: 'R' }),
      L('rackShell', 'Shell · data · infra', 'jq · yq · rg · bao · envconsul · dotenvx · usql · otel-cli · gum · zellij', { side: 'R' }),
      L('boat', 'Boat', 'disposable machines: lower one, prove a fresh install, cut it loose', { side: 'L' }),
      L('beholder', 'Beholder', 'watches the code: structure, complexity, risk in a change', { side: 'R' }),
      L('seek', 'Seek', 'the searchlight', { side: 'R' }),
      L('deckHorn', 'Deck', 'how an agent reaches a person', { side: 'L' }),
    ] };
  ST.mast = { cam: { pos: [52, 58, 50], tgt: [-4, 49.5, 1], fov: 30 }, ghost: 2, keep: KEEP[4], wires: ['skills'], noVisitor: true,
    chrome: { level: 4, kick: '04 · Rigging', title: 'Technique', blurb: 'How the work is done and what it is held to. Each lantern is a skill, strung on lines that run down to every cabin. The standards are the plumb line.' },
    lay: { colL: 610, colR: 1420, top: 120, bottomL: 640 },
    labels: [
      L('mastTop', 'Skills repository', 'the base; workspace and project overlays merge in on the way down', { side: 'R' }),
      L('flag1', 'Goal to merge', 'frame the outcome · give it an owner · prove it · review and integrate', { side: 'L' }),
      L('nest', 'Operators', 'direct agents through T3 Code; commits carry the operator’s identity', { side: 'L' }),
      L('plumb', 'Standards', 'the plumb line: executor and reviewer hold work to the same criteria', { side: 'L' }),
      L('skill:designing', 'designing', null, { side: 'L', cls: 'sk' }),
      L('skill:review', 'review', null, { side: 'R', cls: 'sk' }),
      L('skill:executing', 'executing', null, { side: 'L', cls: 'sk' }),
      L('skill:standards', 'standards', null, { side: 'R', cls: 'sk' }),
      L('skill:upstream', 'upstream', null, { side: 'R', cls: 'sk' }),
      L('skill:epic-planning', 'epic-planning', null, { side: 'R', cls: 'sk' }),
      L('skill:task-ownership', 'task-ownership', null, { side: 'R', cls: 'sk' }),
    ] };
  ST.wireIngress = { cam: { pos: [32, 21, 106], tgt: [21, 15.5, 5], fov: 30 }, ghost: 1, keep: ['edge', 'pocketid', 'kaizen', 'visitor'], wires: ['ingress'], trace: 'ingress',
    chrome: { theme: 'light', mode: 'wires', wire: 'ingress', noAlt: true }, panelFn: (tr, p) => tracePanel('ingress', 'How a browser reaches a workspace', 'Pick a wire and the Rig goes dark around it. The pulse runs the real route.', tr, p) };
  ST.wireEvents = { cam: { pos: [52, 36, -80], tgt: [-4, 21.5, -8], fov: 30 }, ghost: 1, keep: ['trowelHome', 'nats', 'cab2'], wires: ['events'], trace: 'events', noVisitor: true,
    chrome: { theme: 'light', mode: 'wires', wire: 'events', noAlt: true }, panelFn: (tr, p) => tracePanel('events', 'What a push to main sets off', 'The same event means different work in different cabins.', tr, p, 'workspace-ansible → ansible-sync &nbsp;·&nbsp; dotfiles or skills → chezmoi apply, skills sync &nbsp;·&nbsp; workflows → workflow sync') };
  ST.wireCreds = { cam: { pos: [24, 33, 104], tgt: [-3, 30, 0], fov: 30 }, ghost: 1, keep: ['vault', 'wyrwood'], wires: ['creds'], trace: 'creds', noVisitor: true,
    chrome: { theme: 'light', mode: 'wires', wire: 'creds', noAlt: true }, panelFn: (tr, p) => tracePanel('creds', 'How a workspace gets credentials', 'Wyrwood is a tree. Its roots are in the vault and it reaches into every cabin.', tr, p, 'bao · the git shim · gh’s App token: all read through the socket') };
  ST.part = { cam: { pos: [44, 30.5, 22], tgt: [15.5, 26.6, -5], fov: 26 }, ghost: 2, keep: ['xolotl', 'xolotlSvc'], wires: ['models'], noVisitor: true,
    chrome: { mode: 'climb', level: 1, noLegend: false, wire: 'models',
      panel: `<div class="pk"><i style="background:${css(WIRE.models)}"></i>Part · figurehead</div><h2>Xolotl</h2><p class="lede">The dog-headed guide at the prow. Every harness on the Rig speaks to models and tools through its mouth.</p><dl><dt>What it is</dt><dd>Our proxy: a model gateway and a tool gateway for the clients configured to use it.</dd><dt>Carried by</dt><dd>Leg 01, the infra host.</dd><dt>Wired to</dt><dd>Every cabin’s harnesses · NATS, then ClickHouse <code>xolotl.exchanges</code> · the models, off the Rig.</dd><dt>Keyed by</dt><dd>Menagerie issues each workspace a client key before first start; helpers read it through the Vault socket.</dd></dl><p class="src">Source&nbsp; infrastructure › roles/xolotl &nbsp;·&nbsp; workspace-ansible › xolotl header helper</p>` } };
  ST.manifest = { cam: { pos: [190, 150, -235], tgt: [-8, 48, 10], fov: 13.5 }, layers: 1, noVisitor: true,
    chrome: { mode: 'manifest', noAlt: true, kick: 'Manifest', title: 'Pulled apart', blurb: 'The four layers lifted off one another, wires still attached. Every part is in the list; choosing one flies you to it.',
      panel: `<div class="pk">Manifest · every part</div><div class="man"><h3>04 Rigging <em>technique</em></h3><p>skills repository · skills · standards · operators · goal→merge · epics · upstream</p><h3>03 Workbench <em>tools</em></h3><p>beholder · gh · gitpr · intentional · kanban-md · lefthook · toha · boat · deck · seek · mnemonic · agent-browser · postplan · bao · …</p><h3>02 Cabins <em>workspaces</em></h3><p>Menagerie · Toha template · base image · Features · s6-overlay · Ansible · chezmoi · T3 Code · harnesses · Dagu · Caddy · Trowel · Vector</p><h3>01 Legs &amp; keel <em>homelab</em></h3><p>five hosts · Swarm · edge Caddy · Pocket ID · OpenBao · Wyrwood · Xolotl · NATS · ClickHouse · PostgreSQL · Grafana · Arcane</p></div>` },
    lay: { colL: 560, colR: 1300, top: 150, bottomL: 640 },
    labels: [L('mastTop', '04 Rigging', null, { side: 'L', cls: 'big' }), L('rackAgent', '03 Workbench', null, { side: 'L', cls: 'big' }), L('cab12:roof', '02 Cabins', null, { side: 'L', cls: 'big' }), L('knee:menagerie', '01 Legs & keel', null, { side: 'L', cls: 'big' })] };
  ST.night = { cam: { pos: [-118, 9, -74], tgt: [8, 30, 4], fov: 32 }, night: 1, travel: 0, gait: 1, noVisitor: true,
    chrome: { theme: 'light', level: 0, noAlt: true, hero: { cls: 'end', k: 'long-running', t: 'It does not stop.', p: 'Workspaces run for months. The Rig keeps walking; every wire stays lit.' } } };

  ST.key = { cam: { pos: [44, 15, 132], tgt: [3, 31, 0], fov: 30 }, chrome: { hide: true } };
  ST.loose = { cam: { pos: [29, 28.5, 33], tgt: [8.5, 21.2, 6.6], fov: 24 }, ghost: 2, keep: ['kaizen'], wires: ['telemetry'], noVisitor: true,
    chrome: { level: 2, kick: 'Wire · Telemetry', title: 'A loose end', blurb: 'The shared gateway takes OTLP and writes it to ClickHouse. The workspace collector in the checked-in template exports to nowhere. So on the Rig that cable hangs unplugged. The site shows the stack as it is.', wire: 'telemetry' },
    lay: { colL: 610, colR: 1380, top: 300 }, labels: [{ a: 'looseEnd', t: 'Not connected', s: 'workspace collector: local receiver, nop exporter', side: 'R' }] };
  window.ST = ST;
  window.still = (name, over = {}) => {
    const S = { ...ST[name], ...over, labelKey: name };
    if (S.panelFn) { const tr = buildTrace(S.trace); S.chrome = { ...S.chrome, panel: S.panelFn(tr, S.traceP ?? 1) }; }
    draw(S); return true;
  };
  // phone: render a camera + state with no chrome, and report where named anchors land on screen
  window.shot = (spec) => {
    const base = spec.from ? { ...ST[spec.from] } : {};
    const S = { ...base, ...spec, labels: null, chrome: { hide: true }, labelKey: '' };
    if (spec.to !== undefined) { const B = spec.to ? ST[spec.to] : {}; S.ghost2 = B.ghost || 0; S.keep2 = B.keep || []; }
    if (S.trace && S.traceP == null) S.traceP = 1;
    draw(S);
    document.getElementById('chrome').style.opacity = 0;
    const out = {};
    for (const a of (spec.anchors || [])) { const fn = typeof a === 'string' ? A(a) : null; if (!fn) continue; try { const p = proj(fn()); out[a] = [Math.round(p.x), Math.round(p.y)]; } catch (e) { out[a] = null; } }
    if (S.trace) { const tr = buildTrace(S.trace); out.__steps = tr.steps.map(s => { const p = proj(s.at()); return [Math.round(p.x), Math.round(p.y), +s.u.toFixed(3)]; }); }
    return out;
  };
  window.worldOf = (n) => A(n)().toArray().map(v => +v.toFixed(2));
  window.drawState = draw; window.buildTrace = buildTrace; window.tracePanel = tracePanel;
  X.draw = draw; X.ST = ST; X.buildTrace = buildTrace;

  // ------------------------------------------------------------------ video timeline
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };
  const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const DR = 0.035;
  const drift = (cam, u, amt = DR) => ({ pos: cam.pos.map((v, i) => lerp(v, cam.tgt[i], amt * u)), tgt: cam.tgt, fov: cam.fov || 32 });
  const camPath = (A_, B_, e, via) => {
    const pos = via ? A_.pos.map((v, i) => (1 - e) * (1 - e) * v + 2 * (1 - e) * e * via[i] + e * e * B_.pos[i]) : A_.pos.map((v, i) => lerp(v, B_.pos[i], e));
    return { pos, tgt: A_.tgt.map((v, i) => lerp(v, B_.tgt[i], e)), fov: lerp(A_.fov || 32, B_.fov || 32, e) };
  };
  const TL = []; let T = 0;
  const seg = (d, fn) => { TL.push({ t0: T, t1: T + d, fn }); T += d; };
  const panelOf = (st, p) => st.panelFn ? st.panelFn(buildTrace(st.trace), p) : (st.chrome && st.chrome.panel);
  function hold(d, name, extra = () => ({})) {
    seg(d, (u, t) => { const st = ST[name]; return { ...st, cam: drift(st.cam, u), labelKey: name, layoutCam: st.cam, labelStagger: u * d, time: t, chrome: { ...st.chrome, panel: panelOf(st, 1) }, ...extra(u, t) }; });
  }
  function move(d, a, b, o = {}) {
    seg(d, (u, t) => {
      const A_ = ST[a], B_ = ST[b]; const e = ease(u);
      const cam = camPath(drift(A_.cam, 1), B_.cam, e, o.via);
      const first = u < 0.5; const src = first ? A_ : B_;
      const ta = first ? clamp(1 - u / 0.3) : clamp((u - 0.7) / 0.3);
      const S = { ...B_, cam, time: t, trace: null, labels: null,
        ghost: B_.ghost || 0, keep: B_.keep || [], ghost2: A_.ghost || 0, keep2: A_.keep || [], mix: 1 - ease((u - 0.2) / 0.6),
        wires: first ? A_.wires : B_.wires, noVisitor: src.noVisitor,
        explode: lerp(A_.explode || 0, B_.explode || 0, ease((u - 0.3) / 0.7)), layers: lerp(A_.layers || 0, B_.layers || 0, e), night: lerp(A_.night || 0, B_.night || 0, e),
        gait: 0, travel: 0,
        chrome: { ...src.chrome, titleA: ta, panelA: ta, heroA: ta, hintA: ta, panel: panelOf(src, first ? 1 : 0) } };
      if (u < 0.15 && A_.labels) { S.labels = A_.labels; S.labelKey = a; S.layoutCam = A_.cam; S.lay = A_.lay; S.labelA = 1 - u / 0.15; }
      return { ...S, ...(o.extra ? o.extra(u, t) : {}) };
    });
  }
  function wire(dTrace, dHold, name) {
    const d = dTrace + dHold;
    seg(d, (u, t) => { const st = ST[name]; const p = clamp(u * d / dTrace); const pe = p * p * (3 - 2 * p) * 0.5 + p * 0.5; return { ...st, cam: drift(st.cam, u), traceP: pe, time: t, chrome: { ...st.chrome, panel: st.panelFn(buildTrace(st.trace), pe) } }; });
  }
  // 1 arrival: it walks into frame, plants its feet
  const arr0 = ST.arrive;
  seg(9, (u, t) => { const st = arr0; return { ...st, cam: drift(st.cam, u, 0.05), gait: 1, travel: -50 * (1 - easeOut(u / 0.72)), settle: clamp((u - 0.7) / 0.3), time: t, chrome: { ...st.chrome, heroA: ease((u - 0.3) / 0.15), hintA: ease((u - 0.85) / 0.12), altA: ease((u - 0.3) / 0.15) } }; });
  seg(1.2, (u, t) => ({ ...arr0, cam: drift(arr0.cam, 1, 0.05), time: t }));
  ST.arriveEnd = { ...arr0, cam: drift(arr0.cam, 1, 0.05 - DR) };
  move(3, 'arriveEnd', 'legs'); hold(4.4, 'legs');
  move(2.6, 'legs', 'leg02'); hold(3.8, 'leg02');
  move(2.8, 'leg02', 'part', { via: [78, 42, -28] }); hold(3.8, 'part');
  move(3, 'part', 'cabins', { via: [80, 44, -30] }); hold(4, 'cabins');
  move(3.2, 'cabins', 'hero'); hold(5.4, 'hero');
  move(3.4, 'hero', 'tools', { via: [70, 52, 0] }); hold(4.2, 'tools');
  move(2.6, 'tools', 'mast'); hold(4.4, 'mast');
  move(3.2, 'mast', 'wireIngress'); wire(4.6, 1.8, 'wireIngress');
  move(3, 'wireIngress', 'wireEvents', { via: [95, 40, 6] }); wire(4.6, 1.8, 'wireEvents');
  move(3, 'wireEvents', 'wireCreds', { via: [95, 42, 8] }); wire(3.4, 2.2, 'wireCreds');
  move(4, 'wireCreds', 'manifest', { via: [230, 120, -20] }); hold(4, 'manifest');
  move(4, 'manifest', 'night', { via: [30, 70, -210], extra: (u) => ({ gait: 1, settle: 1, travel: 0, chrome: { ...ST.night.chrome, heroA: 0, noLegend: true, noAlt: true, theme: u > 0.5 ? 'light' : 'ink', mode: 'climb' } }) });
  seg(9, (u, t) => { const st = ST.night; const w = clamp((u - 0.2) / 0.8); const travel = 74 * w * w; return { ...st, cam: { pos: st.cam.pos, tgt: [st.cam.tgt[0] + travel * 0.3, st.cam.tgt[1], st.cam.tgt[2]], fov: st.cam.fov }, gait: 1, settle: 1 - clamp(u / 0.22), travel, time: t, chrome: { ...st.chrome, noLegend: true, heroA: ease((u - 0.25) / 0.15), fade: ease((u - 0.9) / 0.1), fadeCol: '#0d1030' } }; });
  window.DURATION = T;
  window.frameAt = (i, fps = 24) => { const t = i / fps; const sgm = TL.find(s => t >= s.t0 && t < s.t1) || TL[TL.length - 1]; const u = (t - sgm.t0) / (sgm.t1 - sgm.t0); draw(sgm.fn(u, t)); return true; };
  window.still('arrive');
}
