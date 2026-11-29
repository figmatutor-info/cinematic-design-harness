// back navigation through every transition: from the last beat of the last scene back to the first scene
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
const [file, outDir] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
await page.goto('file://' + resolve(file) + '?headless&size=640x360');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
const seq = await page.evaluate(async () => {
  const d = window.__deck, c = window.__cePresentation, out = [];
  const last = c.scenes[c.scenes.length - 1];
  await d.test.seek(last.id, last.beats.length - 1, 30);
  d.jump(c.scenes.length - 1, last.beats.length - 1);
  for (let k = 0; k < 18; k++) {
    d.back();
    for (let i = 0; i < 60 * 6; i++) { d.update(1 / 60); if (i % 30 === 0) await null; }
    const inf = d.info(); out.push(inf.scene + ':' + inf.beat + (inf.transition ? ':' + inf.transition : ''));
  }
  d.render();
  return out;
});
writeFileSync(outDir + '/backnav.json', JSON.stringify({ sequence: seq, logs }, null, 1));
console.log(JSON.stringify({ sequence: seq, logs }));
await browser.close();
