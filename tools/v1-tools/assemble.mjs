#!/usr/bin/env node
// Node twin of assemble.py (same behaviour, no dependencies).
//   node tools/assemble.mjs presentation.js -o my-talk.html [--title "My talk"]
//   node tools/assemble.mjs --player -o player.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const flag = (k) => { const i = args.indexOf(k); if (i >= 0) args.splice(i, 1); return i >= 0; };
const out = opt('-o') ?? opt('--out'), titleArg = opt('--title'), rt = opt('--runtime') ?? join(ROOT, 'runtime');
const player = flag('--player'), force = flag('--force');
const presPath = args[0];
const die = (m) => { console.error('ERROR: ' + m); process.exit(1); };
if (!out) die('-o <out.html> is required');

const manifest = JSON.parse(readFileSync(join(rt, 'MANIFEST.json'), 'utf8'));
const parts = {};
for (const key of ['engine', 'fonts', 'template']) {
  const e = manifest.files[key];
  const b = readFileSync(join(rt, e.file));
  if (createHash('sha256').update(b).digest('hex') !== e.sha256 && !force) die(`runtime/${e.file} does not match MANIFEST.json; use the engine verbatim (re-extract the package)`);
  parts[key] = b.toString('utf8');
}
const safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1');
let pres, title;
if (player) { pres = '/* player mode: no presentation inlined */'; title = titleArg ?? 'Cinematic player'; }
else {
  if (!presPath) die('give a presentation .js file, or --player');
  pres = readFileSync(presPath, 'utf8');
  const errors = [];
  if (!pres.includes('CinematicPresentation')) errors.push('does not assign window.CinematicPresentation');
  if (/^\s*import\s[^(]/m.test(pres) || /^\s*export\s/m.test(pres)) errors.push('uses ES module import/export; write a classic script using the engine argument E');
  if (/\brequire\s*\(/.test(pres)) errors.push('uses require()');
  try { execFileSync(process.execPath, ['--check', presPath], { stdio: 'pipe' }); } catch (e) { errors.push('syntax error: ' + String(e.stderr || e.message).trim()); }
  if (/\/mnt\/|\/home\/|\/tmp\/|file:\/\//.test(pres)) console.warn('warning: contains a filesystem path or file:// URL');
  if (errors.length) die(`${presPath}:\n  - ${errors.join('\n  - ')}`);
  title = titleArg ?? (/title\s*:\s*['"]([^'"]{1,120})['"]/.exec(pres)?.[1] ?? 'Presentation');
}
let html = parts.template;
for (const [m, c] of [['/*@@ENGINE@@*/', parts.engine], ['/*@@FONTS@@*/', safe(parts.fonts)], ['/*@@PRESENTATION@@*/', safe(pres)]]) {
  if (html.split(m).length !== 2) die(`template marker ${m} missing or duplicated`);
  const [a, b] = html.split(m);
  html = a + c + b;  // split/join, not String.replace: avoids "$&"-style substitutions inside the engine
}
html = html.replace('@@TITLE@@', title.replace(/[<>&]/g, '')).replace('@@VERSION@@', manifest.version);
if (!html.includes(parts.engine)) die('engine bytes not embedded verbatim');
mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(out, html);
console.log(JSON.stringify({ out, bytes: Buffer.byteLength(html), engine_sha256: manifest.files.engine.sha256, engine_embedded_verbatim: true, presentation_bytes: Buffer.byteLength(pres) }, null, 1));
