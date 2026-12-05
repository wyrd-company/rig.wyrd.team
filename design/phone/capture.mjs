// Capture every storyboard frame and measure it against the phone floor.
// usage: node capture.mjs <outdir> <dpr> [r=3] [only,ids]
// Writes <outdir>/<id>.png and <outdir>/report.json: smallest text, smallest target, controls above the reach line, worst contrast.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [,, out, dpr = '3', r = '3', only = ''] = process.argv;
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
page.on('pageerror', e => console.log('[err]', e.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:8941/frames/index.html?f=01-arrive&r=${r}`, { waitUntil: 'load' });
await page.waitForFunction('window.frameReady');
const ids = (await page.evaluate(() => Object.keys(window.FRAMES))).filter(i => !only || only.split(',').includes(i));
const REACH = 250; // above this line a one-handed thumb does not reach (top ~30% of an 844 px screen)
const report = {};
const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
for (const id of ids) {
  const land = id.includes('landscape');
  const vw = land ? 844 : 390, vh = land ? 390 : 844;
  await page.setViewport({ width: vw, height: vh, deviceScaleFactor: +dpr });
  await page.goto(`http://127.0.0.1:8941/frames/index.html?f=${id}&r=${r}`, { waitUntil: 'load' });
  await page.waitForFunction('window.frameReady');
  await page.screenshot({ path: `${out}/${id}.png`, clip: { x: 0, y: 0, width: vw, height: vh } });
  // measurements at 1x
  const m = await page.evaluate((REACH, land) => {
    const sr = document.querySelector('.screen').getBoundingClientRect();
    const texts = []; const tw = document.createTreeWalker(document.querySelector('.screen'), NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { const n = tw.currentNode; if (!n.textContent.trim()) continue; const e = n.parentElement; const cs = getComputedStyle(e); if (cs.opacity === '0' || cs.visibility === 'hidden') continue; const er = e.getBoundingClientRect(); const hit = document.elementFromPoint(Math.min(er.left + 4, sr.width - 1), Math.min(er.top + er.height / 2, sr.height - 1)); if (hit && !e.contains(hit) && !hit.contains(e)) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.width < 1 || r.bottom < 0 || r.top > sr.height || r.right < 0 || r.left > sr.width) continue; texts.push({ t: n.textContent.trim().slice(0, 40), fs: parseFloat(cs.fontSize), col: cs.color, x: r.left, y: r.top, w: r.width, h: r.height, op: [...function* () { for (let p = e; p; p = p.parentElement) yield parseFloat(getComputedStyle(p).opacity); }()].reduce((a, b) => a * b, 1) }); } }
    const ctrls = [...document.querySelectorAll('button, a, .search')].map(e => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), cy: Math.round(r.top + r.height / 2), inline: e.tagName === 'A', scrolls: !!e.closest('.read') && !e.closest('.fixedbar') }; }).filter(c => c.w > 0);
    const over = [...document.querySelectorAll('.screen *')].filter(e => { const r = e.getBoundingClientRect(); return e.children.length === 0 && e.textContent.trim() && r.width > 0 && (r.right > sr.right + 0.5 || r.left < sr.left - 0.5) && !e.closest('.bg'); }).map(e => e.textContent.trim().slice(0, 30));
    return { texts, ctrls, over };
  }, REACH, land);
  // background behind text: hide text, keep halos, screenshot at 1x, sample
  await page.setViewport({ width: vw, height: vh, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:8941/frames/index.html?f=${id}&r=${r}`, { waitUntil: 'load' });
  await page.waitForFunction('window.frameReady');
  await page.addStyleTag({ content: '.screen *{color:transparent !important;-webkit-text-fill-color:transparent !important} .screen svg{opacity:0}' });
  const b64 = await page.screenshot({ encoding: 'base64', clip: { x: 0, y: 0, width: vw, height: vh } });
  const px = await page.evaluate(async (b64, texts) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return texts.map(t => { const x = Math.max(0, Math.round(t.x)), y = Math.max(0, Math.round(t.y + t.h * 0.15)), w = Math.max(1, Math.round(Math.min(t.w, c.width - x))), h = Math.max(1, Math.round(Math.min(t.h * 0.7, c.height - y))); const d = g.getImageData(x, y, w, h).data; const out = []; for (let i = 0; i < d.length; i += 4 * 3) out.push([d[i], d[i + 1], d[i + 2]]); return out; });
  }, b64, m.texts);
  const tx = m.texts.map((t, i) => {
    const c = t.col.match(/[\d.]+/g).map(Number); const lt = lum(c);
    const cr = px[i].map(p => { const lb = lum(p); return (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05); }).sort((a, b) => a - b);
    const worst = cr[Math.floor(cr.length * 0.02)] ?? 21; return { t: t.t, fs: t.fs, contrast: +worst.toFixed(2), op: t.op };
  });
  const small = tx.filter(t => t.fs < 14), low = tx.filter(t => t.contrast < 4.5);
  const tiny = m.ctrls.filter(c => !c.inline && (c.w < 44 || c.h < 44)), high = m.ctrls.filter(c => !land && !c.scrolls && c.cy < REACH);
  report[id] = { minText: Math.min(...tx.map(t => t.fs)), small, lowContrast: low, minTarget: Math.min(...m.ctrls.filter(c => !c.inline).map(c => Math.min(c.w, c.h))), tinyTargets: tiny, aboveReach: high, overflow: m.over };
  console.log(id, 'text≥', report[id].minText, 'low', low.length, 'tiny', tiny.length, 'high', high.length, 'over', m.over.length);
}
fs.writeFileSync(out + '/report.json', JSON.stringify(report, null, 1));
await browser.close();
