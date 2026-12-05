// Render the video's 3D frames. usage: node vidshoot.mjs <outdir> <w> <h> <ss> [step=1] [from=0] [to=end]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [,, out, w, h, ss, step = '1', from = '0', to = '1e9'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const exe = process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome';
const browser = await puppeteer.launch({ executablePath: exe, headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await browser.newPage(); pg.on('pageerror', e => console.log('[err]', e.message));
await pg.goto('http://127.0.0.1:8941/frames/index.html?f=video&r=3'); await pg.waitForFunction('window.frameReady', { timeout: 60000 });
const specs = await pg.evaluate(() => window.VID.specs());
const page = await browser.newPage(); await page.setViewport({ width: +w, height: +h });
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto(`http://127.0.0.1:8941/model/index.html?w=${w}&h=${h}&ss=${ss}`); await page.waitForFunction('window.ready', { timeout: 180000 });
const c = await page.$('#c'); const t0 = Date.now(); let n = 0;
for (let i = +from; i < Math.min(specs.length, +to); i += +step) {
  await page.evaluate(s => window.shot(s), specs[i]);
  await c.screenshot({ path: `${out}/${specs[i].name}.jpg`, type: 'jpeg', quality: 92 }); n++;
}
console.log('rendered', n, 'of', specs.length, ((Date.now() - t0) / n | 0) + ' ms/frame');
await browser.close();
