#!/usr/bin/env python3
"""Package V2 for independent sessions: python3 build/package.py [out.zip] (no node_modules, frames, logs or scratch)."""
import os, sys, zipfile, fnmatch
SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.getcwd(), 'cinematic-harness-v2.zip')   # release ZIPs: scripts/build_release.py
EXCL = ['build/node_modules*', 'build/src-v1-pristine*', '.jobs*', 'checkpoints*', 'tests/golden/*-final*', 'tests/golden/*-p3*', 'tests/golden/*-release*', 'tests/golden/*.log',
        'tests/*v1content-v2engine.html', 'tests/*v1rebuild.html', 'tests/features/frames*', 'tests/kits/frames*', 'tests/export/r1*', 'tests/export/r2*',
        'tests/export/a16x9*', 'tests/export/b16x9*', 'tests/export/*/frames*', '*.wav', '*__pycache__*', '*.log', 'tests/*.txt', 'tests/backnav_kits*', '*.out']
n = 0
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(SRC):
        for f in files:
            full = os.path.join(root, f); rel = os.path.relpath(full, SRC)
            if any(fnmatch.fnmatch(rel, p) for p in EXCL): continue
            z.write(full, 'cinematic-harness-v2/' + rel); n += 1
print(OUT, os.path.getsize(OUT), 'bytes,', n, 'files')
