#!/usr/bin/env python3
"""Report which harness capabilities this environment supports (packaging helper, v0.1.0-beta).

  python3 tools/env_check.py            human-readable report
  python3 tools/env_check.py --json     machine-readable report

Tiers (each needs the ones above it):
  build    python3 3.8+ and node 18+  -> tools/harness.py build (node --check + tools/assemble_v2.py)
           without node: run tools/assemble_v2.py directly (no syntax pre-check)
  korean   fontTools + brotli         -> Korean (Pretendard) subsetting in the assembler
  render   Playwright + Chromium      -> harness.py qa / lookdev / export, tools/qa/*.mjs
  mp4      ffmpeg                     -> MP4 encoding (otherwise frames + audio.wav + encode.sh)
  writable the harness folder itself  -> tools/bg.sh (.jobs/) ; projects can live anywhere writable

It also verifies the frozen runtime and kits against their MANIFEST hashes. Nothing is installed or modified.
"""
import hashlib, importlib.util, json, os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()


def run(cmd, timeout=60):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return r.returncode, (r.stdout + r.stderr).strip()
    except Exception as e:  # missing binary, timeout
        return 127, str(e)


def integrity():
    out = {'ok': True, 'files': {}}
    man = json.load(open(os.path.join(ROOT, 'runtime-v2', 'MANIFEST.json')))
    out['engine_version'] = man.get('version')
    for k, f in man['files'].items():
        p = os.path.join(ROOT, 'runtime-v2', f['file']); ok = os.path.exists(p) and sha(p) == f['sha256']
        out['files']['runtime-v2/' + f['file']] = ok; out['ok'] &= ok
    kman = json.load(open(os.path.join(ROOT, 'kits', 'MANIFEST.json')))
    for k, f in kman['kits'].items():
        p = os.path.join(ROOT, 'kits', f['file']); ok = os.path.exists(p) and sha(p) == f['sha256']
        out['files']['kits/' + f['file']] = ok; out['ok'] &= ok
    return out


def check():
    rep = {'harness_root': '.', 'python': sys.version.split()[0]}
    rep['python_ok'] = sys.version_info >= (3, 8)
    node = shutil.which('node'); rep['node'] = None
    if node:
        c, o = run([node, '--version']); rep['node'] = o if c == 0 else None
    try:
        rep['node_ok'] = bool(rep['node']) and int(rep['node'].lstrip('v').split('.')[0]) >= 18
    except ValueError:
        rep['node_ok'] = False
    try:
        import fontTools  # noqa: F401
        rep['fonttools'] = getattr(fontTools, 'version', 'yes')
    except Exception:
        rep['fonttools'] = None
    try:
        import brotli  # noqa: F401
        rep['brotli'] = True
    except Exception:
        rep['brotli'] = False
    rep['pillow_numpy'] = all(importlib.util.find_spec(m) is not None for m in ('PIL', 'numpy'))
    rep['playwright'] = rep['chromium'] = False
    if rep['node_ok']:
        probe = ("import { createRequire } from 'node:module'; const require = createRequire(process.cwd() + '/');"
                 "let pw=null; for (const b of [null, '/opt/npm-tools/', process.env.PLAYWRIGHT_PATH]) { if (b===undefined) continue;"
                 " try { pw = b===null ? require('playwright') : createRequire(b)('playwright'); break; } catch(e){} }"
                 "if(!pw){console.log('NOPW');process.exit(0)} console.log('PW');"
                 "try{ const br = await pw.chromium.launch(); await br.close(); console.log('CHROMIUM'); }catch(e){ console.log('NOCHROMIUM '+String(e).slice(0,200)); }")
        d = tempfile.mkdtemp(); f = os.path.join(d, 'probe.mjs'); open(f, 'w').write(probe)
        c, o = run([node, f], timeout=90); rep['playwright'] = 'PW' in o.split(); rep['chromium'] = 'CHROMIUM' in o.split()
        shutil.rmtree(d, ignore_errors=True)
    rep['ffmpeg'] = bool(shutil.which('ffmpeg'))
    rep['harness_writable'] = os.access(ROOT, os.W_OK)
    rep['integrity'] = integrity()
    rep['tiers'] = {
        'build': rep['python_ok'] and rep['node_ok'],
        'build_without_node_check': rep['python_ok'],
        'korean': bool(rep['fonttools']) and rep['brotli'],
        'render': rep['playwright'] and rep['chromium'],
        'visual_metrics': rep['pillow_numpy'],
        'mp4': rep['ffmpeg'],
    }
    return rep


def main():
    rep = check()
    if '--json' in sys.argv:
        print(json.dumps(rep, indent=1)); return
    t = rep['tiers']; y = lambda b: 'yes' if b else 'NO'
    print(f"Cinematic Design Harness - environment check (engine {rep['integrity'].get('engine_version')})")
    print(f"  runtime + kits integrity : {'OK' if rep['integrity']['ok'] else 'FAILED - runtime-v2/ or kits/ was modified'}")
    print(f"  python {rep['python']:<10}      : {y(rep['python_ok'])}")
    print(f"  node {str(rep['node']):<12}      : {y(rep['node_ok'])}")
    print(f"  build HTML               : {y(t['build'])}" + ('' if t['build'] else '  (without node: python3 tools/assemble_v2.py presentation.js -o out.html)'))
    print(f"  Korean subsetting        : {y(t['korean'])}" + ('' if t['korean'] else '  (pip install fonttools brotli; or avoid Hangul)'))
    print(f"  render (QA/lookdev/MP4)  : {y(t['render'])}" + ('' if t['render'] else '  (npm i -g playwright && npx playwright install chromium, or set PLAYWRIGHT_PATH)'))
    print(f"  visual metrics (PIL/np)  : {y(t['visual_metrics'])}")
    print(f"  MP4 encode (ffmpeg)      : {y(t['mp4'])}")
    print(f"  harness folder writable  : {y(rep['harness_writable'])}" + ('' if rep['harness_writable'] else '  (copy the harness to a writable folder before using --bg)'))
    sys.exit(0 if rep['integrity']['ok'] else 2)


if __name__ == '__main__':
    main()
