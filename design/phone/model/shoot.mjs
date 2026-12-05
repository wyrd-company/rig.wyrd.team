// Render upright (or any size) views of the sketch model with no page furniture.
// usage: node shoot.mjs shots.json outdir [w h ss] [only,names]
// Writes outdir/<name>.png (the canvas only) and outdir/anchors.json (screen positions in CSS px of the render).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [,, file, out, w = '1170', h = '2532', ss = '1.25', only = ''] = process.argv;
const shots = JSON.parse(fs.readFileSync(file, 'utf8')).filter(s => !only || only.split(',').includes(s.name));
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); await page.setViewport({ width: +w, height: +h });
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto(`http://127.0.0.1:8941/model/index.html?w=${w}&h=${h}&ss=${ss}`, { waitUntil: 'load' });
await page.waitForFunction('window.ready', { timeout: 180000 });
const anchorsFile = out + '/anchors.json';
const all = fs.existsSync(anchorsFile) ? JSON.parse(fs.readFileSync(anchorsFile, 'utf8')) : {};
for (const s of shots) {
  const t = Date.now();
  const a = await page.evaluate(spec => window.shot(spec), { showSteps: false, ...s });
  const c = await page.$('#c');
  await c.screenshot({ path: `${out}/${s.name}.png` });
  all[s.name] = { w: +w, h: +h, anchors: a };
  console.log(s.name, Date.now() - t, 'ms');
}
fs.writeFileSync(anchorsFile, JSON.stringify(all, null, 1));
await browser.close();
