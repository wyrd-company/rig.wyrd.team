// usage: node frames.mjs outdir start end step ss  (frame indices at 24fps)
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [,, out, a, b, step='1', ss='1.25', fmt='png'] = process.argv;
const browser = await puppeteer.launch({ executablePath: process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1920,1080'] });
const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto('http://127.0.0.1:8931/index.html?ss=' + ss, { waitUntil: 'load' });
await page.waitForFunction('window.ready', { timeout: 120000 });
const dur = await page.evaluate('window.DURATION'); const total = Math.round(dur * 24);
if (a === 'info') { console.log(dur, total); await browser.close(); process.exit(0); }
const t0 = Date.now(); let n = 0;
const list = fs.readFileSync(a, 'utf8').trim().split('\n').map(Number).filter((_, idx) => idx % +step === +b);
for (const i of list) { await page.evaluate(i => window.frameAt(i), i); await page.screenshot({ path: `${out}/f${String(i).padStart(5, '0')}.${fmt}`, type: 'jpeg', quality: 95 }); n++; }
console.log('done', a, b, n, ((Date.now() - t0) / n | 0) + 'ms/frame');
await browser.close();
