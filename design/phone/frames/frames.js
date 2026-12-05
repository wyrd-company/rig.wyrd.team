// The Rig on a phone: every storyboard frame, as live HTML over renders of the sketch model.
// index.html?f=<id>&r=<1|3>   renders one frame at 390 x 844 CSS px (844 x 390 for landscape).
const q = new URLSearchParams(location.search);
const R = q.get('r') || '3';
const RD = `../model/out/r${R}/`;
let ANCH = {};

const ico = {
  climb: '<svg viewBox="0 0 20 14"><path d="M2 13h4V9h4V5h4V1h4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  list: '<svg viewBox="0 0 20 14"><path d="M1 2h18M1 7h18M1 12h18" stroke="currentColor" stroke-width="2"/></svg>',
  close: '<svg viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.2"/></svg>',
  left: '<svg viewBox="0 0 18 18"><path d="M11 3L5 9l6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  right: '<svg viewBox="0 0 18 18"><path d="M7 3l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  up: '<svg viewBox="0 0 18 18"><path d="M3 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  down: '<svg viewBox="0 0 18 18"><path d="M3 7l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  search: '<svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="2.2"/></svg>',
  pencil: '<svg viewBox="0 0 22 22"><path d="M4 18l1-4L15 4l3 3L8 17z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 20h16" stroke="currentColor" stroke-width="1.8"/></svg>',
  noview: '<svg viewBox="0 0 22 22"><rect x="2" y="4" width="18" height="14" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 19L19 3" stroke="currentColor" stroke-width="1.8"/></svg>',
  turn: '<svg viewBox="0 0 22 14"><path d="M3 8c3-5 13-5 16 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 4l3 4-4 1" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  stop: '<svg viewBox="0 0 18 18"><rect x="4" y="4" width="10" height="10" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 18 18"><path d="M5 3l10 6-10 6z" fill="currentColor"/></svg>',
  ext: '<svg viewBox="0 0 18 18"><path d="M7 3H3v12h12v-4M10 3h5v5M15 3L8 10" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
};
const W6 = [['ingress', 'Ingress'], ['credentials', 'Credentials'], ['events', 'Events'], ['models', 'Model exchanges'], ['telemetry', 'Telemetry'], ['skills', 'Skills']];
const LV = [['04', 'Rigging'], ['03', 'Workbench'], ['02', 'Cabins'], ['01', 'Legs & keel'], ['00', 'Ground']];

const bg = (n, o = '') => `<img class="bg" src="${RD}${n}.png" ${o}>`;
const wm = (t = 'stack') => `<div class="wm halo"><b>WYRD</b><span>${t}</span></div>`;
const cap = (k, h, p, o = {}) => `<div class="cap halo" style="${o.style || ''}"><div class="k">${k}</div>${o.hero ? `<h1 class="h-hero">${h}</h1>` : `<h1 class="h-level">${h}</h1>`}${p ? `<p>${p}</p>` : ''}</div>`;
const alt = (cur, o = {}) => `<nav class="alt" aria-label="Altimeter" style="${o.style || ''}"><span class="rule"></span>${LV.map(([n, name]) => `<button class="${n === cur ? 'on' : ''}" aria-label="${n} ${name}">${n}</button>`).join('')}</nav>`;
const dock = (mode = 'climb') => `<nav class="dock" aria-label="Modes">
  <button class="${mode === 'climb' ? 'on' : ''}"><span class="ico">${ico.climb}</span>Climb</button>
  <button class="${mode === 'wires' ? 'on' : ''}"><span class="ico">${W6.map(([k]) => `<i style="background:var(--w-${k})"></i>`).join('')}</span>Wires</button>
  <button class="${mode === 'manifest' ? 'on' : ''}"><span class="ico">${ico.list}</span>Manifest</button></nav>`;
const turn = () => `<div class="turn" role="group" aria-label="Look round"><button class="btn q" aria-label="Turn left">${ico.left}</button><span class="mid k">${ico.turn}</span><button class="btn q" aria-label="Turn right">${ico.right}</button></div>`;
const more = (n) => `<button class="btn q">${n} more here</button>`;
const row = (l = '', r = '') => `<div class="row">${l}${r}</div>`;
const tag = (a, t, x, y, o = {}) => `<button class="tag" data-a="${a}" data-off="${o.off || ''}" style="left:${x}px;top:${y}px;${o.style || ''}">${t}${o.small ? `<small>${o.small}</small>` : ''}</button>`;
const touch = (x, y) => `<div class="touch" style="left:${x}px;top:${y}px"></div>`;
const trail = (d) => `<svg class="trail" style="inset:0;width:100%;height:100%" viewBox="0 0 390 844"><path d="${d}"/></svg>`;
const sw = k => `<i class="swatch" style="background:var(--w-${k})"></i>`;

const F = {};

// 01 ------------------------------------------------------------------ arrive
F['01-arrive'] = () => ({ shot: 'arrive', html: `${bg('arrive')}${wm()}
  ${cap('rig.wyrd.team', 'The<br>Rig', '', { hero: true, style: 'top:64px' })}
  <p class="halo" style="position:absolute;left:16px;right:16px;top:228px;margin:0;font:500 17px/1.45 'Instrument Sans'">How Wyrd Company develops: everything we have assembled, standing on hosts by role and wired together.</p>
  ${alt('00', { name: 'Ground' })}
  ${row(`<button class="btn">${ico.up}Start the climb</button>`, '')}
  ${dock('climb')}` });

// 02 ------------------------------------------------------------------ level 01
F['02-level-01'] = () => ({ shot: 'l1', html: `${bg('l1')}${wm()}
  ${cap('01 · Legs &amp; keel · 0–22 m', 'Host roles', 'Five legs are the five host roles. The keel that joins them carries the shared services.')}
  ${tag('foot:worker', '02 Worker', 16, 566)}
  ${tag('foot:infra', '01 Infra', 150, 566)}
  ${tag('foot:postgres', '03 Postgres', 16, 620)}
  ${tag('foot:workstation', '05 Workstation', 176, 620)}
  ${tag('foot:menagerie', '04 Menagerie', 186, 674)}
  ${alt('01', { style: 'top:236px' })}
  ${row('<span></span>', more(4))}
  ${dock('climb')}` });

// 03 ------------------------------------------------------------------ level 02
F['03-level-02'] = () => ({ shot: 'l2', html: `${bg('l2')}${wm()}
  ${cap('02 · Cabins · 22–34 m', 'Workspaces', 'A cabin is one workspace: a long-running Dev Container for one product or theme.')}
  ${tag('treeTop', 'Wyrwood', 16, 262)}
  ${tag('crane', 'Menagerie', 16, 316, { off: '-4,6' })}
  ${tag('hero:top', 'New cabin', 16, 400)}
  ${tag('toha', 'Toha template', 16, 610)}
  ${tag('cab0:roof', 'Kaizen', 16, 664)}
  ${alt('02', { style: 'top:390px' })}
  ${row(more(3), `<button class="btn">Open the cabin</button>`)}
  ${dock('climb')}` });

// 04 ------------------------------------------------------------------ level 03
F['04-level-03'] = () => ({ shot: 'l3', html: `${bg('l3')}${wm()}
  ${cap('03 · Workbench · 34 m', 'Tools', 'An open deck above the cabins: the tools every agent finds in a workspace.')}
  ${tag('rackPlan', 'Plan · build · release', 16, 250)}
  ${tag('rackShell', 'Shell · data · infra', 16, 304, { off: '-20,0' })}
  ${tag('rackEvidence', 'Evidence · publishing', 16, 520)}
  ${tag('boat', 'Boat', 16, 620)}
  ${alt('03', { style: 'top:236px' })}
  ${row('<span></span>', more(8))}
  ${dock('climb')}` });

// 05 ------------------------------------------------------------------ level 04
F['05-level-04'] = () => ({ shot: 'l4', html: `${bg('l4')}${wm()}
  ${cap('04 · Rigging · 36–65 m', 'Technique', 'How the work is done and what it is held to.')}
  ${tag('mastTop', 'Skills repository', 16, 232)}
  ${tag('skill:designing', 'Lantern', 16, 330, { small: 'designing' })}
  ${tag('landing:review', 'Review · 53 m', 16, 410)}
  ${tag('plumb', 'Plumb line', 16, 560)}
  ${tag('landing:frame', 'Frame · 37 m', 16, 664)}
  ${alt('04', { style: 'top:236px' })}
  ${row(more(4), `<button class="btn">${ico.up}Climb the landings</button>`)}
  ${dock('climb')}` });

// 06 ------------------------------------------------------------------ a part chosen: its plate over the held view
F['06-plate'] = () => ({ shot: 'l1', html: `${bg('l1', 'style="height:58%;object-position:50% 40%"')}${wm()}
  ${tag('foot:infra', '01 Infra', 150, 400, { style: 'background:var(--ink);color:var(--paper)' })}
  <section class="sheet" style="top:440px">
    <div class="grab"><i></i></div>
    <div class="head"><div><div class="k">Part · 01 Legs &amp; keel</div><h2 class="h-panel" style="margin-top:8px">Leg 01 · infra</h2></div><button class="btn q close" aria-label="Close">${ico.close}</button></div>
    <p class="lede">The core services role.</p>
    <dl><dt>Carries</dt><dd>The Swarm manager, edge ingress (Caddy), Pocket ID, the Wyrwood controller and the Actions runner. Xolotl is mounted where it meets the prow.</dd>
    <dt>Wired to</dt><dd>${sw('ingress')}<a>Ingress</a>, which climbs this leg to the edge gate</dd></dl>
  </section>
  ${dock('climb')}` });

// 07 ------------------------------------------------------------------ a landmark: its own close view and its plate
F['07-landmark'] = () => ({ shot: 'part', html: `${bg('part', 'style="height:62%;object-position:50% 30%"')}${wm()}
  ${tag('xolotl', 'Xolotl', 16, 300, { off: '-30,10' })}
  <section class="sheet" style="top:440px">
    <div class="grab"><i></i></div>
    <div class="head"><div><div class="k">${sw('models')}Part · Figurehead</div><h2 class="h-panel" style="margin-top:8px">Xolotl</h2></div><button class="btn q close" aria-label="Close">${ico.close}</button></div>
    <p class="lede">The dog-headed figurehead at the prow: the proxy that gives harnesses their model gateway and tool gateway.</p>
    <dl><dt>Carried by</dt><dd><a>Leg 01 · infra</a>, where it meets the prow</dd>
    <dt>Wired to</dt><dd>${sw('models')}<a>Model exchanges</a>: the harnesses in every cabin, the models light, the NATS trunk</dd></dl>
  </section>
  ${dock('climb')}` });

// 08 ------------------------------------------------------------------ the cabin opened
F['08-cabin'] = () => ({ shot: 'cabin', html: `${bg('cabin', 'style="height:66%;object-position:50% 18%"')}${wm()}
  ${tag('hero:shell', 'Cabin shell', 16, 262, { off: '0,0' })}
  ${tag('hero:agents', 'Agent sessions', 16, 330, { off: '0,4' })}
  ${tag('hero:dagu', 'Workflows and events', 120, 384, { off: '0,4' })}
  ${tag('hero:crate:state', 'Crates', 16, 440, { off: '-40,-4' })}
  <section class="sheet" style="top:500px">
    <div class="grab"><i></i></div>
    <div class="head"><div><div class="k">02 · Cabins · The new cabin</div><h2 class="h-read" style="margin-top:6px">How a workspace starts</h2></div><button class="btn q close" aria-label="Close the cabin">${ico.close}</button></div>
    <div class="chips" style="margin-top:12px;gap:6px">
      ${['Define', 'Provision', 'Build', 'Configure', 'Serve'].map((s, i) => `<button class="chip n" style="${i === 2 ? 'background:var(--ink);color:var(--paper)' : i < 2 ? '' : 'opacity:1;color:var(--mute);border-color:var(--mute)'}">${i + 1}${i === 2 ? ' ' + s : ''}</button>`).join('')}
    </div>
    <p class="lede" style="margin-top:12px"><b style="font-weight:600">Build.</b> The shell, then the modules: each a Dev Container Feature.</p>
  </section>
  ${dock('climb')}` });

// 09 ------------------------------------------------------------------ choose a wire
F['09-wires'] = () => ({ shot: 'wires', html: `${bg('wires', 'style="height:58%;object-position:50% 40%"')}${wm()}
  <section class="sheet" style="top:410px">
    <div class="grab"><i></i></div>
    <div class="head"><div><div class="k">Wires · six</div><h2 class="h-read" style="margin-top:6px">Each one real way the parts talk</h2></div></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px">
      ${W6.map(([k, n]) => `<button class="btn q" style="justify-content:flex-start;height:52px;padding:0 10px">${sw(k)}${n === 'Model exchanges' ? 'Models' : n}</button>`).join('')}
    </div>
  </section>
  ${dock('wires')}` });

// 10 ------------------------------------------------------------------ a wire traced
const evSteps = [['GitHub light', 'A signed webhook: a push to main.'], ['Trowel pod · leg 02', 'Accepts the webhook and publishes it.'], ['NATS trunk', 'The ring pipe round the hull. One stream; every cabin listens.'], ['Trowel dish · cabin roof', 'Takes the events for its repositories.'], ['Dagu · in the cabin', 'Queues the job on the shared update queue.']];
const markers = (shot, cur, all) => {
  const a = ANCH[shot]; const s = a.anchors.__steps; const k = 390 / a.w;
  return s.map(([x, y], i) => { x *= k; y *= k; const off = x > 374; const cls = all || i <= cur ? (i === cur ? 'marker cur' : 'marker') : 'marker dim';
    return off ? `<div class="${cls}" style="left:364px;top:${y}px">${i + 1}</div><div class="k" style="position:absolute;right:10px;top:${y + 20}px;color:var(--bp-on);text-shadow:var(--halo-dark)">GitHub →</div>` : `<div class="${cls}" style="left:${x}px;top:${y}px">${i + 1}</div>`; }).join('');
};
const routeSheet = (cur, all) => `<section class="sheet bp" style="top:440px">
    <div class="grab"><i></i></div>
    <div class="head"><div><div class="k">${sw('events')}Wire · Events</div><h2 class="h-read" style="margin-top:6px">What a push to main sets off</h2></div><button class="btn q close" aria-label="Close the wire">${ico.close}</button></div>
    <div class="steps" role="group" aria-label="Steps">${evSteps.map((s, i) => `<button class="${all || i <= cur ? 'lit' : ''} ${i === cur ? 'cur' : ''}" aria-label="Step ${i + 1}: ${s[0]}">${i + 1}</button>`).join('')}</div>
    <div class="stepnow"><b>${cur + 1} · ${evSteps[cur][0]}</b><p>${evSteps[cur][1]}</p></div>
  </section>`;
F['10-wire'] = () => ({ dark: true, shot: 'wire', html: `${bg('wire', 'style="height:62%;object-position:50% 36%"')}${wm()}
  ${markers('wire', 2)}
  ${routeSheet(2)}
  ${dock('wires')}` });

// 11 ------------------------------------------------------------------ a landing on the mast
F['11-landing'] = () => ({ shot: 'landing', html: `${bg('landing')}${wm()}
  ${cap('04 · Landing 3 of 5 · 47 m', 'Prove', 'The executor works in checkable units with small commits, and proves the result at a named commit.').replace('class="cap halo"', 'class="cap paper"')}
  ${tag('landing:prove', 'Agent', 16, 330, { off: '-14,-14', small: 'the executor' })}
  <nav class="alt" aria-label="Landings" style="top:300px"><span class="rule"></span>
   ${[['Merge', 61], ['Review', 53], ['Prove', 47], ['Own', 42], ['Frame', 37]].map(([n, m], i) => `<button class="${n === 'Prove' ? 'on' : ''}" aria-label="Landing ${5 - i}: ${n}, ${m} m">${n === 'Prove' ? (5 - i) + ' ' + n : 5 - i}</button>`).join('')}
   <button aria-label="Down to the workbench">${ico.down}03</button></nav>
  <div style="position:absolute;left:16px;right:16px;bottom:88px">
    <div class="k halo" style="margin-bottom:8px">Behind it</div>
    <div class="chips">${['executing', 'boat', 'public-assets'].map(s => `<button class="chip"><i class="lamp"></i>${s}</button>`).join('')}</div>
  </div>
  ${dock('climb')}` });

// 12 ------------------------------------------------------------------ the manifest
const manRows = [['04 Rigging', 'technique', [['Skills repository', 'masthead'], ['Frame', '37 m'], ['Own', '42 m'], ['Prove', '47 m']]], ['03 Workbench', 'tools', [['Boat', 'lifeboats']]]];
F['12-manifest'] = () => ({ shot: 'manifestTop', html: `<img class="bg" src="${RD}manifestTop.png" style="height:360px;object-fit:cover">${wm('manifest')}
  ${['mastTop', 'rackAgent', 'cab12:roof', 'knee:menagerie'].map((a, i) => tag(a, ['04 Rigging', '03 Workbench', '02 Cabins', '01 Legs'][i], 16, [92, 150, 210, 270][i], { off: '0,0' }).replace('<button class="tag"', '<span class="tag label"').replace('</button>', '</span>')).join('')}
  <section class="sheet" style="top:350px;padding-bottom:0">
    <div class="grab"><i></i></div>
    <div style="height:300px;overflow:hidden;margin:0 -16px;padding:0 16px">
    ${manRows.map(([h, s, rows]) => `<div class="man-h"><span class="k">${h}</span><span class="km">${s}</span></div>${rows.map(([n, m]) => `<div class="man-row">${n}<small>${m}</small></div>`).join('')}`).join('')}
    </div>
    <div style="position:absolute;left:16px;right:16px;bottom:12px" class="search">${ico.search}Find a part</div>
  </section>
  ${dock('manifest')}` });

// 13 ------------------------------------------------------------------ a part's page, read without the Rig
F['13-read'] = () => ({ shot: 'partpage', html: `<div class="read">
  <div class="bar"><span class="wm" style="position:static"><b>WYRD</b><span>stack</span></span></div>
  <div class="crumbs"><a>01 Legs &amp; keel</a> › <a>Leg 01 · infra</a> › Xolotl</div>
  <h1>Xolotl</h1>
  <figure><img src="${RD}partpage.png" alt="Xolotl, the dog-headed figurehead at the prow of the Rig."></figure>
  <div class="body">
    <p class="lede">The dog-headed figurehead at the prow: the proxy that gives harnesses their model gateway and tool gateway.</p>
    <dl><dt>Carried by</dt><dd><a>Leg 01 · infra</a></dd>
    <dt>Wired to</dt><dd>${sw('models')}<a>Model exchanges</a></dd>
    <dt>Survey</dt><dd>2026-12-01 · <a>infrastructure › roles/xolotl</a></dd>
    <dt>Next to it on the Rig</dt><dd><a>Edge gate</a> · <a>Pocket ID</a> · <a>Keel</a></dd></dl>
  </div><div class="fixedbar"><button class="btn">View on the Rig</button></div></div>` });

// 14 ------------------------------------------------------------------ the Rig being drawn
F['14-drawing'] = () => ({ shot: 'arrive', html: `${bg('arrive')}${wm()}
  ${cap('rig.wyrd.team', 'The<br>Rig', '', { hero: true, style: 'top:64px' })}
  <p class="halo" style="position:absolute;left:16px;right:16px;top:228px;margin:0;font:500 17px/1.45 'Instrument Sans'">How Wyrd Company develops: everything we have assembled, standing on hosts by role and wired together.</p>
  <div class="status" style="top:636px">${ico.pencil}<div><b style="font-weight:600">Drawing the Rig.</b> The climb is ready to scroll; each view sharpens as it arrives.</div></div>
  ${alt('00', { name: 'Ground' })}
  ${dock('climb')}` });

// 15 ------------------------------------------------------------------ the Rig cannot be drawn
F['15-cannot-draw'] = () => ({ shot: 'arrive', html: `<div class="read">
  <div class="bar"><span class="wm" style="position:static"><b>WYRD</b><span>stack</span></span></div>
  <figure style="margin:0;border-top:0"><img src="${RD}arrive.png" style="height:250px;object-fit:cover;object-position:50% 42%"></figure>
  <div class="status" style="position:relative;left:0;right:0;margin:14px 16px 0">${ico.noview}<div>This browser cannot draw the Rig. Everything is still here to read.</div></div>
  <div class="body">
    <h1 style="margin:16px 0 0;font:800 44px/.95 Syne">The Rig</h1>
    <p class="lede">How Wyrd Company develops, standing on hosts by role and wired together.</p>
    <dl>${LV.slice(0, 4).reverse().map(([n, name], i) => `<dt>${n} ${name}</dt><dd><a>${['Host roles', 'Workspaces', 'Tools', 'Technique'][i]}</a></dd>`).join('')}</dl>
  </div><div class="fixedbar"><button class="btn q">${ico.list}Manifest</button><button class="btn">Try again</button></div></div>` });

// 16 ------------------------------------------------------------------ reduced motion
F['16-reduced-motion'] = () => ({ dark: true, shot: 'wireAll', html: `${bg('wireAll', 'style="height:62%;object-position:50% 36%"')}${wm()}
  ${markers('wireAll', 2, true)}
  ${routeSheet(2, true)}
  ${dock('wires')}` });

// 17 ------------------------------------------------------------------ landscape: the reading layout, the held still beside the words
F['17-landscape'] = () => ({ land: true, shot: 'l2', html: `<div class="read" style="display:flex">
  <figure style="margin:0;width:420px;height:390px;border:0;border-right:1.5px solid var(--ink);flex:none"><img src="${RD}l2.png" style="width:420px;height:390px;object-fit:cover;object-position:50% 46%" alt="Level 02, the cabins, in focus on the Rig."></figure>
  <div style="flex:1;position:relative;padding:14px 16px 0 18px">
    <div class="k" style="color:var(--mute)">02 · Cabins · 22–34 m</div>
    <h1 style="margin:8px 0 0;font:800 36px/.95 Syne;letter-spacing:-.02em">Workspaces</h1>
    <p style="margin:10px 0 0;font:500 16px/1.42 'Instrument Sans'">A cabin is one workspace: a long-running Dev Container for one product or theme.</p>
    <p style="margin:10px 0 0;font:500 16px/1.6 'Instrument Sans'"><a>Menagerie</a> · <a>Toha template</a> · <a>New cabin</a> · <a>Wyrwood</a> · <a>Kaizen</a> · <a>Identity keys</a></p>
    <div style="position:absolute;left:18px;right:16px;bottom:12px;display:flex;gap:8px;align-items:center">
      <span class="km" style="flex:1;color:var(--mute)">Turn upright to climb</span>
      <button class="btn q">${ico.up}03</button><button class="btn q">${ico.down}01</button></div>
  </div></div>` });

window.FRAMES = F;

function drawLeaders(s, a) {
  const img = s.querySelector('img.bg'); if (!a || !img) return; const box = img.getBoundingClientRect(); const sr = s.getBoundingClientRect();
  const scale = Math.max(box.width / a.w, box.height / a.h);
  const pos = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
  const ox = (box.width - a.w * scale) * pos[0] + box.left - sr.left, oy = (box.height - a.h * scale) * pos[1] + box.top - sr.top;
  let svg = '';
  s.querySelectorAll('.tag[data-a]').forEach(t => {
    const p = a.anchors[t.dataset.a]; if (!p) return; const [dx, dy] = (t.dataset.off || '0,0').split(',').map(Number);
    const px = p[0] * scale + ox + dx, py = p[1] * scale + oy + dy; const r = t.getBoundingClientRect(); const L = r.left - sr.left, T = r.top - sr.top, Rr = L + r.width, B = T + r.height;
    let sx, sy, kx, ky;
    if (px > Rr) { sx = Rr; sy = T + r.height / 2; kx = Math.min(sx + 14, px); ky = sy; }
    else if (px < L) { sx = L; sy = T + r.height / 2; kx = Math.max(sx - 14, px); ky = sy; }
    else if (py < T) { sx = px; sy = T; kx = sx; ky = sy; } else { sx = px; sy = B; kx = sx; ky = sy; }
    svg += `<polyline points="${sx},${sy} ${kx},${ky} ${px.toFixed(1)},${py.toFixed(1)}"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4"/>`;
  });
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('class', 'leaders'); el.innerHTML = svg;
  img.after(el);
}
window.FR = { F, drawLeaders, get ANCH() { return ANCH; }, RD, touch, trail };

async function main() {
  ANCH = await (await fetch(RD + 'anchors.json')).json();
  const id = q.get('f') || '01-arrive';
  if (id === 'video') { await import('./video.js'); return; }
  const f = F[id]();
  const s = document.createElement('div'); s.className = 'screen' + (f.land ? ' land' : '') + (f.dark ? ' dark' : '');
  s.innerHTML = f.html; document.body.appendChild(s);
  await document.fonts.ready; await Promise.all([...s.querySelectorAll('img')].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
  drawLeaders(s, ANCH[f.shot]);
  window.frameReady = true;
}
main();
