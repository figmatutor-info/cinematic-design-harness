#!/usr/bin/env python3
"""Recover the presentation source from an HTML file assembled by this harness (packaging helper, v0.1.0-beta).

  python3 tools/extract_presentation.py out/presentation.html -o recovered/src/00_presentation.js

Use it when only the delivered HTML is available and the project folder (src/*.js) is lost. The assembler inlines the
presentation verbatim in <script id="ce-presentation">, so the recovered file rebuilds to the same presentation.
Prints the engine version and the kits the HTML was built with. Engine, fonts and kits are not extracted: rebuild with
tools/harness.py build so the frozen runtime is verified again.
"""
import argparse, json, os, re, sys


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('html'); ap.add_argument('-o', '--out', required=True)
    a = ap.parse_args()
    html = open(a.html, encoding='utf-8').read()
    m = re.search(r'<script id="ce-presentation">(.*?)</script>', html, re.S)
    if not m:
        sys.exit('no <script id="ce-presentation"> block: this HTML was not assembled by Cinematic Design Harness V2')
    pres = m.group(1).strip('\n') + '\n'
    if 'CinematicPresentation' not in pres:
        sys.exit('the presentation block does not set window.CinematicPresentation')
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    open(a.out, 'w', encoding='utf-8').write(pres)
    ver = re.search(r"template: '([^']+)'", html)
    kits = re.findall(r'CinematicKitDefs = window\.CinematicKitDefs \|\| \{\}\)\.(\w+)', html)
    korean = 'CE Sans KR' in html or 'V2 Korean: Pretendard' in html
    print(json.dumps({'out': a.out, 'bytes': len(pres.encode()), 'engine_template': ver.group(1) if ver else None,
                      'kits': sorted(set(kits)), 'korean_fonts_embedded': korean,
                      'next': 'put the file in <project>/src/, then: python3 tools/harness.py build <project>'
                              + (' --kits ' + ','.join(sorted(set(kits))) if kits and '@kits' not in pres else '')}, indent=1))


if __name__ == '__main__':
    main()
