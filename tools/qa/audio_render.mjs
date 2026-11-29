// Offline soundtrack render + metrics: node audio_render.mjs page.html out.wav. Writes out.wav and out.wav.json.
// Uses deck.test.renderAudio (V2): the real audio director on an OfflineAudioContext following the real autoplay.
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
const [file, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const logs = [];
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text().slice(0, 300)); });
await page.goto('file://' + resolve(file) + '?headless&strict&size=320x180');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 900000 });
const r = await page.evaluate(async () => {
  const d = window.__deck, sc = window.__cePresentation.scenes;
  let total = 0;
  sc.forEach((s, i) => { for (const b of s.beats) total += (b.delay || 0) + (b.dur || 0) + (b.hold || 0); if (i > 0 && s.enterWith && s.enterWith !== 'cut') total = Math.max(total, total + d.transition(s.enterWith).def.duration - ((s.beats[0].delay || 0) + s.beats[0].dur + (s.beats[0].hold || 0))); });
  const res = await d.test.renderAudio(total + 1.5);
  res.estimated = total;
  return res;
});
writeFileSync(out, Buffer.from(r.wav, 'base64'));
delete r.wav;
// silence gaps (room tone rule): windows of 0.25 s below -60 dBFS RMS
const buf = Buffer.from(require('fs').readFileSync(out)); const n = (buf.length - 44) / 4; const sr = r.sampleRate, win = Math.floor(sr / 4);
let gaps = [], run = 0;
for (let w = 0; w + win <= n; w += win) {
  let ss = 0; for (let i = w; i < w + win; i++) { const a = buf.readInt16LE(44 + i * 4) / 32768; ss += a * a; }
  const db = 10 * Math.log10(ss / win + 1e-12);
  if (db < -60) run++; else { if (run >= 8) gaps.push({ at: +((w - run * win) / sr).toFixed(2), seconds: run / 4 }); run = 0; }
}
r.silenceGaps = gaps.filter((g) => g.at < r.estimated); r.logs = logs;
r.pass = r.bankErrors.length === 0 && r.clippedSamples === 0 && r.peak < 1;
writeFileSync(out + '.json', JSON.stringify(r, null, 1));
console.log(JSON.stringify(r));
await browser.close();
