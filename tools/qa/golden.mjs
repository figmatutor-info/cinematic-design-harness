// Golden frames: every beat at mid and end, every transition at p=0.5. node golden.mjs page.html outDir [WxH]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = (() => {   // playwright: local install, the sandbox's /opt/npm-tools, or $PLAYWRIGHT_PATH
  for (const base of [null, process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/x.js', '/usr/local/lib/node_modules/x.js', '/usr/lib/node_modules/x.js']) {
    try { return base === null ? require('playwright') : createRequire(base)('playwright'); } catch (e) { /* next */ }
  }
  console.error('playwright not found: npm i -g playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(3);
})();
const [file, outDir, size = '640x360'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const logs = [];
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
const t0 = Date.now();
await page.goto('file://' + resolve(file) + `?headless&q=0&size=${W}x${H}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 900000 });
const plan = await page.evaluate(() => {
  const out = [], sc = window.__cePresentation.scenes;
  sc.forEach((s, i) => {
    if (i > 0 && s.enterWith && s.enterWith !== 'cut') for (const p of [0.5, 0.9]) out.push({ k: 'trans', sc: s.id, p, tag: `${s.id}_T${Math.round(p * 100)}` });
    (s.beats || []).forEach((b, j) => {
      const span = (b.delay || 0) + (b.dur || 0);
      out.push({ k: 'seek', sc: s.id, beat: j, t: span * 0.5, tag: `${s.id}_${j}_mid` });
      out.push({ k: 'seek', sc: s.id, beat: j, t: span + (b.hold || 0) * 0.5, tag: `${s.id}_${j}_end` });
    });
  });
  return out;
});
const index = [];
for (let i = 0; i < plan.length; i++) {
  const x = plan[i];
  const url = await page.evaluate(async (x) => {
    const d = window.__deck;
    if (x.k === 'trans') await d.test.trans(x.sc, x.p); else await d.test.seek(x.sc, x.beat, x.t);
    return document.getElementById('stage').toDataURL('image/png');
  }, x);
  const name = `${String(i).padStart(3, '0')}_${x.tag}.png`;
  writeFileSync(`${outDir}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
  index.push({ name, ...x });
}
writeFileSync(`${outDir}/index.json`, JSON.stringify({ file, size, seconds: (Date.now() - t0) / 1000, frames: index, logs }, null, 1));
console.log(JSON.stringify({ n: index.length, seconds: (Date.now() - t0) / 1000, logs }));
await browser.close();
