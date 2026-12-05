import puppeteer from 'puppeteer-core';
const [,, out, list, ss='2'] = process.argv;
const browser = await puppeteer.launch({ executablePath: process.env.HOME + '/.agent-browser/browsers/chrome-158.0.8127.36/chrome', headless: 'new', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1920,1080'] });
const page = await browser.newPage(); await page.setViewport({ width: 1920, height: 1080 });
page.on('console', m => { const t = m.text(); if (!t.includes('404')) console.log('[c]', t); }); page.on('pageerror', e => console.log('[err]', e.message));
await page.goto('http://127.0.0.1:8931/index.html?ss=' + ss, { waitUntil: 'load' });
await page.waitForFunction('window.ready', { timeout: 120000 });
for (const item of list.split(',')) { const [name, over] = item.split('='); const t = Date.now(); await page.evaluate((n, o) => window.still(n, o ? JSON.parse(o) : {}), name, over); await page.screenshot({ path: `${out}/${name}.png` }); console.log(name, Date.now() - t); }
await browser.close();
