// Docs ↔ API consistency: every E.* path, deck.test.* method and kit function named in the docs must exist in the
// assembled runtime. node doccheck.mjs page-with-all-kits.html docs/ [more docs...]  → exit 1 on any missing name.
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { readFileSync, readdirSync, statSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = (() => {   // playwright: local install, the sandbox's /opt/npm-tools, or $PLAYWRIGHT_PATH
  for (const base of [null, process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/x.js', '/usr/local/lib/node_modules/x.js', '/usr/lib/node_modules/x.js']) {
    try { return base === null ? require('playwright') : createRequire(base)('playwright'); } catch (e) { /* next */ }
  }
  console.error('playwright not found: npm i -g playwright && npx playwright install chromium (or set PLAYWRIGHT_PATH)'); process.exit(3);
})();
const [page_, ...docs] = process.argv.slice(2);
const files = docs.flatMap((d) => statSync(d).isDirectory() ? readdirSync(d, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(d, f)) : [d]);
const refs = new Map();
const add = (p, f) => { if (!refs.has(p)) refs.set(p, new Set()); refs.get(p).add(f); };
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bE\.([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)/g)) if (m[1] !== 'g') add('E.' + m[1], f);
  for (const m of s.matchAll(/\bdeck\.test\.([A-Za-z_]\w*)/g)) add('deck.test.' + m[1], f);
  if (f.endsWith('KITS.md')) for (const row of s.matchAll(/^\| `(\w+)` \| (.+?) \|/gm)) {
    const kit = row[1];
    for (const m of row[2].matchAll(/`([^`]+)`/g)) {
      const t = m[1].replace(/\(.*$/, '');
      const grp = /^(\w+)\.\{([^}]+)\}$/.exec(t);
      if (grp) grp[2].split(',').forEach((x) => add(`E.kits.${kit}.${grp[1]}.${x.trim()}`, f));
      else if (/^[A-Za-z_]\w*$/.test(t)) add(`E.kits.${kit}.${t}`, f);
    }
  }
}
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto('file://' + resolve(page_) + '?headless&size=320x180');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
const missing = await page.evaluate((paths) => paths.filter((p) => {
  let o = p.startsWith('deck.') ? { deck: window.__deck } : { E: window.CinematicEngine };
  for (const k of p.split('.')) { if (o == null) return true; o = o[k]; }
  return o === undefined;
}), [...refs.keys()]);
const out = { checked: refs.size, missing: missing.map((p) => ({ name: p, in: [...refs.get(p)] })) };
console.log(JSON.stringify(out, null, 1)); await browser.close(); process.exit(missing.length ? 1 : 0);
