// Lay the page furniture and touch point over each rendered 3D frame, then encode.
// usage: node vidcap.mjs <framesdir> [dpr=2] [from=0] [to=end] [step=1]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [,, out, dpr = '2', from = '0', to = '1e9', step = '1'] = process.argv;
fs.mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: +dpr });
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto('http://127.0.0.1:8941/frames/index.html?f=video&r=3'); await page.waitForFunction('window.frameReady', { timeout: 60000 });
const N = await page.evaluate('window.VID.frames'); const t0 = Date.now(); let n = 0;
for (let i = +from; i < Math.min(N, +to); i += +step) {
  await page.evaluate(i => window.VID.draw(i), i);
  await page.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 390, height: 844 } }); n++;
}
console.log('composed', n, 'of', N, ((Date.now() - t0) / n | 0) + ' ms/frame');
await browser.close();
