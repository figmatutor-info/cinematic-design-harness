#!/bin/bash
# Golden regression: V1 content on the current runtime-v2 engine must match the V1 baseline (max diff <= 2/255).
# Usage: tests/run_regress.sh [tag]   -> tests/golden/<demo|ag>-<tag>.compare.json; exit 1 on any regression.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"; tag=${1:-v2}; L=tests/golden/regress_$tag.log; echo "start $(date +%T)" > $L; fail=0
for n in demo ag; do
  python3 -c "
v1=open('runtime-v1/cinematic-engine.js','rb').read(); v2=open('runtime-v2/cinematic-engine.js','rb').read()
h=open('tests/$n-v1.html','rb').read(); assert h.count(v1)==1; open('tests/$n-v1content-v2engine.html','wb').write(h.replace(v1,v2))"
  rm -rf tests/golden/$n-$tag; node tools/qa/golden.mjs tests/$n-v1content-v2engine.html tests/golden/$n-$tag 640x360 >> $L 2>&1
  python3 tools/qa/compare.py tests/golden/$n-v1 tests/golden/$n-$tag 2 > tests/golden/$n-$tag.compare.json || fail=1
  echo "$n: $(python3 -c "import json;r=json.load(open('tests/golden/$n-$tag.compare.json'));print(r['frames'],'frames, max diff',r['max_diff'],', pass',r['pass'])")" | tee -a $L
done
exit $fail
