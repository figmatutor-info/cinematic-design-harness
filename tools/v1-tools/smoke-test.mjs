#!/usr/bin/env node
// Headless smoke test for an assembled presentation (optional: needs Node + Playwright with Chromium).
//   node tools/smoke-test.mjs my-talk.html [--size 1280x720] [--frames outDir] [--autoplay]
// 1. Runs the page's built-in self-test (?selftest): every beat of every scene, every entry transition,
//    pixel-match check for portal transitions, console/runtime errors.
// 2. --frames DIR: saves a PNG at the end of every beat and at mid-transition (for a contact sheet).
// 3. --autoplay: simulates real 60 fps autoplay end to end (catches bugs that only happen mid-beat).
// Exit code 0 = pass. Without Playwright, open the HTML with ?selftest in any browser instead.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const size = opt('--size', '1280x720'), framesDir = opt('--frames'), autoplay = flag('--autoplay');
const file = args[0];
if (!file) { console.error('usage: node tools/smoke-test.mjs page.html [--size WxH] [--frames dir] [--autoplay]'); process.exit(2); }

let chromium;
for (const base of [process.cwd() + '/', import.meta.url, '/usr/lib/node_modules/', '/usr/local/lib/node_modules/']) {
  try { chromium = createRequire(base.startsWith('file:') ? base : base + 'x.js')('playwright').chromium; break; } catch { /* try next */ }
}
if (!chromium) { console.error('Playwright not found. Open the HTML with ?selftest in a browser instead.'); process.exit(3); }

const [W, H] = size.split('x').map(Number);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => logs.push('request failed (external dependency?): ' + r.url().slice(0, 120)));
const url = 'file://' + resolve(file);
const t0 = Date.now();
await page.goto(url + `?selftest&quiet&size=${W}x${H}`);
await page.waitForFunction(() => window.__selftest || document.getElementById('ce-fatal'), null, { timeout: 600000 });
const st = await page.evaluate(() => window.__selftest || { ok: false, fatal: document.getElementById('ce-fatal').innerText });
const result = { file, size, seconds: +((Date.now() - t0) / 1000).toFixed(1), selftest: st, pageErrors: logs };

if (framesDir && st.scenes) {
  mkdirSync(framesDir, { recursive: true });
  const shots = await page.evaluate(async () => {
    const d = window.__deck, cfg = window.__cePresentation, out = [];
    const grab = () => document.getElementById('stage').toDataURL('image/png');
    for (let i = 0; i < cfg.scenes.length; i++) {
      const sc = cfg.scenes[i];
      if (i > 0) { await d.test.trans(sc.id, 0.5); out.push(['t' + i + '_' + sc.id + '_transition-0.5', grab()]); }
      for (let b = 0; b < sc.beats.length; b++) {
        await d.test.seek(sc.id, b, (sc.beats[b].delay || 0) + sc.beats[b].dur * 0.5); out.push([`s${i}_${sc.id}_b${b}_mid`, grab()]);
        await d.test.seek(sc.id, b, (sc.beats[b].delay || 0) + sc.beats[b].dur + 0.05); out.push([`s${i}_${sc.id}_b${b}_end`, grab()]);
      }
    }
    return out;
  });
  shots.forEach(([n, u], k) => writeFileSync(`${framesDir}/${String(k).padStart(2, '0')}_${n}.png`, Buffer.from(u.split(',')[1], 'base64')));
  result.frames = shots.length;
}
if (autoplay) {
  result.autoplay = await page.evaluate(async () => {
    const d = window.__deck, cfg = window.__cePresentation;
    await d.test.seek(cfg.scenes[0].id, 0, 0); d.jump(0, 0); d.setAuto(true);   // exact reset: the self-test leaves the deck mid-transition
    const log = []; let last = '', f = 0;
    for (; f < 60 * 600 && d.auto; f++) {
      d.update(1 / 60); await null;
      if (f % 15 === 0) d.render();
      const i = d.info(), s = i.scene + ':' + i.beat + (i.transition ? ':' + i.transition : '');
      if (s !== last) { log.push([+(f / 60).toFixed(2), s]); last = s; }
    }
    const order = []; for (const [, st] of log) { const id = st.split(':')[0]; if (order[order.length - 1] !== id) order.push(id); }
    const visitedAll = order.join('>') === cfg.scenes.map((x) => x.id).join('>');
    return { seconds: +(f / 60).toFixed(1), stoppedAtEnd: !d.auto, visitedAllScenesInOrder: visitedAll, timeline: log };
  });
}
result.pageErrors = logs;
result.pass = !!st.ok && logs.length === 0 && (!autoplay || (result.autoplay.stoppedAtEnd && result.autoplay.visitedAllScenesInOrder));
console.log(JSON.stringify(result, null, 1));
await browser.close();
process.exit(result.pass ? 0 : 1);
