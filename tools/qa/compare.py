"""Compare two golden-frame folders. python3 compare.py dirA dirB [tol=2] -> JSON report; exit 1 on regression."""
import sys, json, os
import numpy as np
from PIL import Image
a, b = sys.argv[1], sys.argv[2]; tol = int(sys.argv[3]) if len(sys.argv) > 3 else 2
ia, ib = json.load(open(f'{a}/index.json')), json.load(open(f'{b}/index.json'))
rows, worst = [], 0
for fa, fb in zip(ia['frames'], ib['frames']):
    A = np.asarray(Image.open(f"{a}/{fa['name']}").convert('RGB'), dtype=np.int16)
    B = np.asarray(Image.open(f"{b}/{fb['name']}").convert('RGB'), dtype=np.int16)
    if A.shape != B.shape: rows.append({'frame': fa['name'], 'error': 'shape'}); worst = 255; continue
    d = np.abs(A - B); mx = int(d.max()); worst = max(worst, mx)
    rows.append({'frame': fa['name'], 'max': mx, 'mean': round(float(d.mean()), 4), 'pct_over_tol': round(float((d.max(2) > tol).mean() * 100), 4)})
rep = {'a': a, 'b': b, 'frames': len(rows), 'count_mismatch': len(ia['frames']) != len(ib['frames']), 'max_diff': worst,
       'pass': worst <= tol and len(ia['frames']) == len(ib['frames']), 'worst': sorted([r for r in rows if 'max' in r], key=lambda r: -r['max'])[:5]}
print(json.dumps(rep, indent=1)); sys.exit(0 if rep['pass'] else 1)
