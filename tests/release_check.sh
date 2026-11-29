#!/bin/bash
# Release gate for a frozen runtime-v2: regression, self-tests, audio reproducibility, docs<->API, back navigation,
# export resume equivalence. Writes tests/release_check.log; exit 1 if any check fails. ~6-10 min on one CPU core.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"; L=tests/release_check.log; fail=0
echo "release check $(date +%T) engine $(python3 -c "import json;m=json.load(open('runtime-v2/MANIFEST.json'));print(m['version'],m['files']['engine']['sha256'][:16])")" > $L
tests/run_regress.sh release >> $L 2>&1 || { fail=1; echo "FAIL regression" >> $L; }
for d in features kits; do
  python3 tools/assemble_v2.py tests/$d/presentation.js -o tests/$d/$d.html > tests/$d/assemble.out 2>&1 || { fail=1; echo "FAIL assemble $d" >> $L; }
  node tools/qa/selftest.mjs tests/$d/$d.html tests/$d/selftest.json 960x540 >> $L 2>&1 || { fail=1; echo "FAIL selftest $d" >> $L; }
done
node tools/qa/audio_render.mjs tests/kits/kits.html /tmp/rc_a1.wav > /dev/null 2>&1; node tools/qa/audio_render.mjs tests/kits/kits.html /tmp/rc_a2.wav > /dev/null 2>&1
python3 - >> $L <<'PY' || fail=1
import numpy as np, wave, json, sys
rd = lambda p: np.frombuffer((w := wave.open(p)).readframes(w.getnframes()), dtype=np.int16).astype(np.int32)
a, b = rd('/tmp/rc_a1.wav'), rd('/tmp/rc_a2.wav'); n = min(len(a), len(b)); d = int(np.abs(a[:n] - b[:n]).max()) if n else 99999
m = json.load(open('/tmp/rc_a1.wav.json')); ok = d <= 2 and m['pass']
print(f"audio: reproducible max diff {d} LSB, peak {m['peak']:.3f}, clipped {m['clippedSamples']}, bank errors {len(m['bankErrors'])}, pass {ok}"); sys.exit(0 if ok else 1)
PY
node tools/qa/doccheck.mjs tests/kits/kits.html docs/playbook docs/ENGINE_API_V2.md docs/KITS.md docs/ENGINE_API_V1.md > tests/doccheck.json 2>&1 || { fail=1; echo "FAIL doccheck" >> $L; }
echo "doccheck: $(python3 -c "import json;r=json.load(open('tests/doccheck.json'));print(r['checked'],'names, missing',[m['name'] for m in r['missing']])")" >> $L
node tools/qa/backnav.mjs tests/kits/kits.html tests/backnav_kits > tests/backnav_kits.txt 2>&1 || { fail=1; echo "FAIL backnav" >> $L; }
rm -rf /tmp/rc_r1 /tmp/rc_r2
timeout 25 node tools/export/export_video.mjs tests/kits/kits.html /tmp/rc_r1 --size 480x270 --fps 24 --no-audio --no-encode > /dev/null 2>&1
node tools/export/export_video.mjs tests/kits/kits.html /tmp/rc_r1 --size 480x270 --fps 24 --no-audio --no-encode > /dev/null 2>&1
node tools/export/export_video.mjs tests/kits/kits.html /tmp/rc_r2 --size 480x270 --fps 24 --no-audio --no-encode > /dev/null 2>&1
python3 - >> $L <<'PY' || fail=1
import os, sys, numpy as np
from PIL import Image
a, b = sorted(os.listdir('/tmp/rc_r1/frames')), sorted(os.listdir('/tmp/rc_r2/frames'))
mx = max((int(np.abs(np.asarray(Image.open('/tmp/rc_r1/frames/' + x), dtype=np.int16) - np.asarray(Image.open('/tmp/rc_r2/frames/' + y), dtype=np.int16)).max()) for x, y in zip(a, b)), default=255)
ok = len(a) == len(b) and len(a) > 0 and mx == 0; print(f"export resume: {len(a)} vs {len(b)} frames, max diff {mx}, pass {ok}"); sys.exit(0 if ok else 1)
PY
echo "RESULT $([ $fail = 0 ] && echo PASS || echo FAIL) $(date +%T)" >> $L; cat $L; exit $fail
