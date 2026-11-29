#!/usr/bin/env python3
"""
Assemble a self-contained cinematic presentation HTML from the frozen runtime and ONE presentation file.

    python3 tools/assemble.py presentation.js -o my-talk.html [--title "My talk"]
    python3 tools/assemble.py --player -o player.html          # engine + fonts, no presentation (drag-and-drop player)

Engine and font bytes are copied verbatim (SHA-256 checked against runtime/MANIFEST.json). Only the presentation
is new. Python 3.8+ standard library only; no network, no npm.
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RUNTIME = os.path.join(ROOT, 'runtime')


def sha(b):
    return hashlib.sha256(b).hexdigest()


def read(p):
    with open(p, 'rb') as f:
        return f.read()


def script_safe(js):
    # "</script" would close the inline <script> element; "<\/script" means the same thing inside JS strings/regexes.
    return re.sub(r'</(script)', r'<\\/\1', js, flags=re.I)


def lint(src, path):
    """Cheap static checks for mistakes that break a classic inline <script> in an artifact."""
    errors, warnings = [], []
    if 'CinematicPresentation' not in src:
        errors.append('does not assign window.CinematicPresentation')
    if re.search(r'^\s*import\s[^(]', src, re.M) or re.search(r'^\s*export\s', src, re.M):
        errors.append('uses ES module import/export: write a classic script and take everything from the engine argument E')
    if re.search(r'\brequire\s*\(', src):
        errors.append('uses require(): there is no module loader at runtime')
    if re.search(r':\s*(SceneDef|BeatState|EngineContext|number|string)\b[\s,)=;]', src) and re.search(r'\binterface\s+\w+|\btype\s+\w+\s*=', src):
        errors.append('looks like TypeScript: the assembler expects plain JavaScript')
    for pat, what in [(r'/mnt/|/home/|/tmp/|[A-Z]:\\\\', 'an absolute filesystem path'), (r'file://', 'a file:// URL'),
                      (r'https?://(?!www\.w3\.org)', 'a network URL (artifacts may not reach the network)')]:
        if re.search(pat, src):
            warnings.append('contains ' + what)
    if '<!--' in src:
        warnings.append('contains "<!--", which can confuse the HTML parser inside a <script>; avoid it in strings')
    node = shutil.which('node')
    if node:
        r = subprocess.run([node, '--check', path], capture_output=True, text=True)
        if r.returncode != 0:
            errors.append('JavaScript syntax error (node --check):\n' + (r.stderr or r.stdout).strip())
    else:
        warnings.append('node not found: syntax was not checked (the HTML self-test will catch errors at runtime)')
    return errors, warnings


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('presentation', nargs='?', help='presentation .js file (sets window.CinematicPresentation)')
    ap.add_argument('-o', '--out', required=True, help='output .html')
    ap.add_argument('--title', default=None, help='HTML <title> (the presentation config title overrides it at runtime)')
    ap.add_argument('--player', action='store_true', help='build the drag-and-drop player (no presentation)')
    ap.add_argument('--runtime', default=RUNTIME, help='runtime directory (default: ../runtime next to this tool)')
    ap.add_argument('--force', action='store_true', help='skip the SHA-256 check (only for a deliberately rebuilt engine)')
    a = ap.parse_args()

    rt = a.runtime
    manifest = json.loads(read(os.path.join(rt, 'MANIFEST.json')))
    parts = {}
    for key in ('engine', 'fonts', 'template'):
        entry = manifest['files'][key]
        b = read(os.path.join(rt, entry['file']))
        if sha(b) != entry['sha256'] and not a.force:
            sys.exit('ERROR: runtime/%s does not match MANIFEST.json (sha256). The engine must be used verbatim; '
                     'do not edit or regenerate it. Re-extract the package.' % entry['file'])
        parts[key] = b.decode('utf-8')

    if a.player:
        pres, title = '/* player mode: no presentation inlined */', a.title or 'Cinematic player'
    else:
        if not a.presentation:
            sys.exit('ERROR: give a presentation .js file, or --player')
        pres = read(a.presentation).decode('utf-8')
        errors, warnings = lint(pres, a.presentation)
        for w in warnings:
            print('warning:', w)
        if errors:
            sys.exit('ERROR in %s:\n  - %s' % (a.presentation, '\n  - '.join(errors)))
        m = re.search(r"title\s*:\s*['\"]([^'\"]{1,120})['\"]", pres)
        title = a.title or (m.group(1) if m else 'Presentation')

    html = parts['template']
    for marker, content in (('/*@@ENGINE@@*/', parts['engine']), ('/*@@FONTS@@*/', parts['fonts']), ('/*@@PRESENTATION@@*/', pres)):
        if html.count(marker) != 1:
            sys.exit('ERROR: template marker %s missing or duplicated' % marker)
        html = html.replace(marker, script_safe(content) if marker != '/*@@ENGINE@@*/' else content)
    html = html.replace('@@TITLE@@', re.sub(r'[<>&]', '', title)).replace('@@VERSION@@', manifest['version'])
    out = html.encode('utf-8')
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with open(a.out, 'wb') as f:
        f.write(out)
    # prove the engine was embedded byte-for-byte
    assert parts['engine'] in html, 'engine bytes not found verbatim in output'
    print(json.dumps({
        'out': a.out, 'bytes': len(out), 'engine_sha256': manifest['files']['engine']['sha256'],
        'engine_embedded_verbatim': True, 'presentation_bytes': len(pres.encode('utf-8')),
        'next': 'open the HTML in a browser; add ?selftest to run the built-in self-test',
    }, indent=1))


if __name__ == '__main__':
    main()
