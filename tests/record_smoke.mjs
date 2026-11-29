// smoke test for the template's ?record fallback (real-time; cannot judge the output file here)
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = (() => {   // playwright: local install, the sandbox's /opt/npm-tools, or $PLAYWRIGHT_PATH
  for (const base of [null, process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/x.js', '/usr/local/lib/node_modules/x.js', '/usr/lib/node_modules/x.js']) {
    try { return base === null ? require('playwright') : createRequire(base)('playwright'); } catch (e) { /* next */ }
  }
  console.error('playwright not found: npm i -g playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(3);
})();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 }, acceptDownloads: true });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('file://' + resolve(process.argv[2]) + '?record&quick&size=320x180');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
const before = await page.evaluate(() => document.getElementById('ce-rec')?.textContent);
await page.keyboard.press('Shift+R'); await page.waitForTimeout(4000);
const during = await page.evaluate(() => document.getElementById('ce-rec')?.textContent);
const dl = page.waitForEvent('download', { timeout: 120000 }).catch(() => null);
await page.keyboard.press('Shift+R');
const d = await dl; let bytes = 0;
if (d) { const p = await d.path(); bytes = require('fs').statSync(p).size; }
console.log(JSON.stringify({ before, during, downloaded: !!d, bytes, errors: errs.slice(0, 5) }));
await browser.close();
