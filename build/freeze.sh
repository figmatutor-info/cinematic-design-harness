#!/bin/bash
# Rebuild runtime-v2 from engine-src and refresh its MANIFEST (hashes the engine, font pack and template). Maintainers only.
# Needs: cd build && npm install (three 0.187.0, esbuild 0.25.4). Run tests/run_regress.sh afterwards.
set -e; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT/build"; VER=${1:-2.0.0-dev}
node build.mjs ../engine-src ../runtime-v2/cinematic-engine.js "$VER"
python3 - "$VER" "$ROOT/runtime-v2" <<'PY'
import hashlib, json, os, sys
R = sys.argv[2]
f = lambda n: {'file': n, 'bytes': os.path.getsize(f'{R}/{n}'), 'sha256': hashlib.sha256(open(f'{R}/{n}','rb').read()).hexdigest()}
man = json.load(open(f'{R}/MANIFEST.json')); man['version'] = sys.argv[1]
man['files'] = {'engine': f('cinematic-engine.js'), 'fonts': f('cinematic-fonts.js'), 'template': f('artifact-template.html')}
json.dump(man, open(f'{R}/MANIFEST.json', 'w'), indent=1); print('manifest', man['version'], man['files']['engine']['sha256'][:16], man['files']['engine']['bytes'])
PY
