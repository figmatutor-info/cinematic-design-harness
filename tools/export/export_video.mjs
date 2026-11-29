// Deterministic video / frame export (V2, optional tool; never part of the HTML).
//   node export_video.mjs page.html outDir [--size 1920x1080] [--fps 30] [--format jpg|png] [--quality 0.92] [--tail 1.0] [--no-audio] [--no-encode]
//   node export_video.mjs page.html outDir --stills "scene:beat:time,scene:beat:time" [--size 3840x2160] [--format png]
// Frames follow the deck's real autoplay, stepped at an internal rate >= 60 Hz (the same stepping the offline audio
// render uses, so sound and picture stay frame-accurate). Resumable: re-run the same command after an interruption;
// finished frames are kept and the deck is fast-forwarded (update without render) to the first missing frame.
// Encodes MP4 (H.264 + AAC) with ffmpeg when available; otherwise writes encode.sh and keeps frames + audio.wav.
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { mkdirSync, writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = (() => {   // playwright: local install, the sandbox's /opt/npm-tools, or $PLAYWRIGHT_PATH
  for (const base of [null, process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/x.js', '/usr/local/lib/node_modules/x.js', '/usr/lib/node_modules/x.js']) {
    try { return base === null ? require('playwright') : createRequire(base)('playwright'); } catch (e) { /* next */ }
  }
  console.error('playwright not found: npm i -g playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(3);
})();
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1]; }, flag = (k) => argv.includes('--' + k);
const [file, outDir] = argv;
const [W, H] = opt('size', '1920x1080').split('x').map(Number), fps = +opt('fps', 30), fmt = opt('format', 'jpg'), q = +opt('quality', 0.92), tail = +opt('tail', 1.0);
const stills = opt('stills', null);
mkdirSync(join(outDir, 'frames'), { recursive: true });
const statePath = join(outDir, 'export.json');
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {};
const save = (o) => { Object.assign(state, o, { updated: new Date().toISOString() }); writeFileSync(statePath, JSON.stringify(state, null, 1)); };
if (state.size && !stills && (state.size !== `${W}x${H}` || state.fps !== fps || state.format !== fmt)) { console.error('export.json was made with other settings; use a new outDir'); process.exit(2); }
const launch = async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: Math.min(W, 1920), height: Math.min(H, 1920) } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await page.goto('file://' + resolve(file) + `?headless&q=0&size=${W}x${H}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 900000 });
  return { browser, page, errs };
};
const mime = fmt === 'png' ? 'image/png' : 'image/jpeg', ext = fmt === 'png' ? 'png' : 'jpg';

if (stills) {   // high-resolution still frames (hero frames, lookdev, posters)
  const { browser, page, errs } = await launch();
  const list = stills.split(',').map((s) => s.trim()).filter(Boolean);
  for (const s of list) {
    const [sc, beat, t] = s.split(':');
    const url = await page.evaluate(async ([sc, beat, t, mime, q]) => { await window.__deck.test.seek(sc, +beat, +t); return document.getElementById('stage').toDataURL(mime, q); }, [sc, beat, t, mime, q]);
    const name = join(outDir, `still_${sc}_${beat}_${t}.${ext}`); writeFileSync(name, Buffer.from(url.split(',')[1], 'base64')); console.log('still', name);
  }
  console.log(JSON.stringify({ stills: list.length, errors: errs })); await browser.close(); process.exit(errs.length ? 1 : 0);
}

const sub = Math.max(1, Math.ceil(60 / fps)), dt = 1 / (fps * sub);
save({ file: resolve(file), size: `${W}x${H}`, fps, format: fmt, internalHz: fps * sub });
// 1) audio (offline, same stepping)
if (!flag('no-audio') && !state.audioDone) {
  const { browser, page, errs } = await launch();
  const r = await page.evaluate(async ([hz, tail]) => {
    const d = window.__deck, sc = window.__cePresentation.scenes; let total = 0;
    sc.forEach((s, i) => { for (const b of s.beats) total += (b.delay || 0) + (b.dur || 0) + (b.hold || 0); if (i > 0 && s.enterWith && s.enterWith !== 'cut') total = Math.max(total, total + d.transition(s.enterWith).def.duration - ((s.beats[0].delay || 0) + s.beats[0].dur + (s.beats[0].hold || 0))); });
    const res = await d.test.renderAudio(total + tail + 0.5, { fps: hz, tail: 0.5 }); res.estimated = total; return res;
  }, [fps * sub, tail]);
  writeFileSync(join(outDir, 'audio.wav'), Buffer.from(r.wav, 'base64'));
  save({ audioDone: true, audio: { seconds: r.seconds, peak: r.peak, rms: r.rms, clipped: r.clippedSamples, bankErrors: r.bankErrors }, estimated: r.estimated, audioErrors: errs });
  await browser.close();
  console.log('audio', JSON.stringify(state.audio));
}
// 2) frames
if (!state.framesDone) {
  const { browser, page, errs } = await launch();
  const have = new Set(readdirSync(join(outDir, 'frames')).filter((n) => n.endsWith('.' + ext)).map((n) => parseInt(n.slice(1), 10)));
  let first = 0; while (have.has(first)) first++;
  // every scene initialised first (as live playback's warm-up does): lazy async init would make the schedule timing-dependent
  await page.evaluate(async () => { const d = window.__deck; for (const h of d.hosts) await h.init(); await d.test.seek(d.hosts[0].def.id, 0, 0); d.jump(0, 0); d.setAuto(true); });
  // resume: frame i is the state after i*sub updates; fast-forward to frame first-1 (the loop adds sub before rendering `first`)
  // the deck starts autoplay transitions in a microtask (async go); yield a task between updates like live playback does
  await page.evaluate(() => { const mc = new MessageChannel(); window.__tick = () => new Promise((r) => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); }); });
  if (first > 0) await page.evaluate(async ([n, sub, dt]) => { const d = window.__deck; for (let i = 0; i < n * sub; i++) { d.update(dt); await window.__tick(); } }, [first - 1, sub, dt]);
  const t0 = Date.now(); let i = first, endFrame = state.endFrame ?? null, B = W * H > 2.5e6 ? 4 : 10;
  while (true) {
    const batch = await page.evaluate(async ([B, sub, dt, mime, q, i0]) => {
      const d = window.__deck, out = [];
      for (let k = 0; k < B; k++) {
        if (i0 + k > 0) for (let j = 0; j < sub; j++) { d.update(dt); await window.__tick(); }
        d.render(); out.push({ url: document.getElementById('stage').toDataURL(mime, q), auto: d.auto });
        if (!d.auto) break;
      }
      return out;
    }, [B, sub, dt, mime, q, i]);
    for (const f of batch) { writeFileSync(join(outDir, 'frames', `f${String(i).padStart(6, '0')}.${ext}`), Buffer.from(f.url.split(',')[1], 'base64')); i++; if (!f.auto && endFrame === null) endFrame = i - 1; }
    if (endFrame !== null) break;
    if ((i - first) % 50 < B) save({ framesRendered: i, secondsPerFrame: (Date.now() - t0) / 1000 / Math.max(1, i - first) });
  }
  // hold the last frame for `tail` seconds
  const last = readFileSync(join(outDir, 'frames', `f${String(endFrame).padStart(6, '0')}.${ext}`));
  const extra = Math.round(tail * fps); for (let k = 1; k <= extra; k++) writeFileSync(join(outDir, 'frames', `f${String(endFrame + k).padStart(6, '0')}.${ext}`), last);
  save({ framesDone: true, endFrame, frames: endFrame + extra + 1, seconds: (endFrame + extra + 1) / fps, frameErrors: errs });
  await browser.close();
}
// 3) encode
const cmd = `ffmpeg -y -framerate ${fps} -i frames/f%06d.${ext} ${existsSync(join(outDir, 'audio.wav')) ? '-i audio.wav -c:a aac -b:a 192k -shortest' : ''} -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart video.mp4`;
writeFileSync(join(outDir, 'encode.sh'), '#!/bin/sh\n# re-encode the exported frames (+ audio) into an MP4\ncd "$(dirname "$0")"\n' + cmd + '\n');
let ff = false; try { execSync('ffmpeg -version', { stdio: 'ignore' }); ff = true; } catch (e) { /* no ffmpeg */ }
if (ff && !flag('no-encode')) {
  const r = spawnSync('sh', ['-c', cmd], { cwd: outDir, stdio: ['ignore', 'ignore', 'pipe'] });
  save({ encoded: r.status === 0, encodeLog: r.status === 0 ? '' : String(r.stderr).slice(-800) });
} else save({ encoded: false, encodeNote: ff ? 'skipped (--no-encode)' : 'ffmpeg not found: frames and audio.wav are kept; run encode.sh where ffmpeg exists, or record in the browser with ?record' });
console.log(JSON.stringify(state));
