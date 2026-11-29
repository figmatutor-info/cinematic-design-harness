// Real autoplay at 60 fps (update every frame), a frame captured every `every` seconds.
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
const [file, outDir, size = '800x450', every = '1'] = process.argv.slice(2);
const [W, H] = size.split('x').map(Number);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto('file://' + resolve(file) + `?headless&q=0&size=${W}x${H}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
await page.evaluate(async () => { const d = window.__deck, c = window.__cePresentation; await d.test.seek(c.scenes[0].id, 0, 0); d.jump(0, 0); d.setAuto(true); window.__f = 0; window.__log = []; window.__last = ''; });
const per = Math.round(+every * 60);
let k = 0, done = false;
while (!done) {
  const r = await page.evaluate(async (per) => {
    const d = window.__deck;
    for (let i = 0; i < per && d.auto; i++) {
      d.update(1 / 60); window.__f++;
      const inf = d.info(), s = inf.scene + ':' + inf.beat + (inf.transition ? ':' + inf.transition : '');
      if (s !== window.__last) { window.__log.push([+(window.__f / 60).toFixed(2), s]); window.__last = s; }
      if (i % 20 === 0) await null;
    }
    d.render();
    const inf = d.info();
    return { url: document.getElementById('stage').toDataURL('image/jpeg', 0.85), t: window.__f / 60, auto: d.auto, label: inf.scene + ':' + inf.beat + (inf.transition ? ':' + inf.transition : '') };
  }, per);
  writeFileSync(`${outDir}/f${String(k).padStart(3, '0')}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  k++; done = !r.auto || r.t > 200;
}
const res = await page.evaluate(() => ({ seconds: window.__f / 60, timeline: window.__log, stopped: !window.__deck.auto }));
res.frames = k; res.logs = logs;
console.log(JSON.stringify(res, null, 1));
await browser.close();
