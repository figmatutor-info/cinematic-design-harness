// In-browser self-test (V2 template): node selftest.mjs page.html out.json [WxH]. Exit 0 = pass.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = (() => {   // playwright: local install, the sandbox's /opt/npm-tools, or $PLAYWRIGHT_PATH
  for (const base of [null, process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/x.js', '/usr/local/lib/node_modules/x.js', '/usr/lib/node_modules/x.js']) {
    try { return base === null ? require('playwright') : createRequire(base)('playwright'); } catch (e) { /* next */ }
  }
  console.error('playwright not found: npm i -g playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(3);
})();
const [file, out, size = '960x540'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
const t0 = Date.now();
await page.goto('file://' + resolve(file) + `?selftest&quiet&size=${W}x${H}`);
await page.waitForFunction(() => !!window.__selftest, null, { timeout: 1500000 });
const r = await page.evaluate(() => window.__selftest);
r.pageErrors = pageErrors; r.seconds = (Date.now() - t0) / 1000;
r.pass = r.ok && pageErrors.length === 0 && r.blankFrames === 0;
writeFileSync(out, JSON.stringify(r, null, 1));
console.log(JSON.stringify({ pass: r.pass, ok: r.ok, engine: r.engine, errors: r.errors.length, blank: r.blankFrames, layoutWarnings: (r.layoutWarnings || []).length, qa: (r.qa || []).length, portals: r.transitions.filter((t) => 'pixelMatched' in t).map((t) => t.pixelMatched), seconds: r.seconds }));
await browser.close();
process.exit(r.pass ? 0 : 1);
