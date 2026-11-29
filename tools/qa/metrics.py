"""Visual QA metrics for rendered frames (guides and warnings, not hard rules).
python3 metrics.py <frames_dir> [--fps N] [--exceptions exceptions.json] [--out report.json]
Per frame: clip (max channel >= 250), white (luma >= 235), crush (luma <= 6), mean luma,
center_dark (luma <= 12 in the central 60%), hf (high-frequency energy, moire proxy).
Sequence (sorted by name): blackout drops, pop spikes (frame-diff vs local median), flashes (WCAG 2.3.1 approx, needs fps >= 10).
Exceptions: {"<substring of frame name>": {"clip": "reason", ...}} downgrade a warning to 'excepted' and keep the reason."""
import sys, os, json, argparse
import numpy as np
from PIL import Image

LIMITS = {  # warning thresholds, calibrated on the After Generation V1 pass 0-4 captures (see docs/qa)
    'clip': 0.01, 'flat_clip': 0.01, 'white': 0.45, 'crush': 0.35, 'center_dark': 0.55, 'mean_low': 12.0, 'mean_high': 200.0, 'hf': 0.11,
}

def load(path, maxw=640):
    im = Image.open(path).convert('RGB')
    if im.width != maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.BILINEAR)
    return np.asarray(im, dtype=np.float32)

def luma(a): return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722

def rel_lum(a):
    c = a / 255.0; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722

def frame_metrics(a):
    y = luma(a); h, w = y.shape
    cy = y[int(h * .2):int(h * .8), int(w * .2):int(w * .8)]
    g = np.abs(np.diff(y, axis=1))[:-1, :] + np.abs(np.diff(y, axis=0))[:, :-1]
    nc = (a.min(2) >= 250).astype(np.float32)
    k = np.ones(5, np.float32) / 5
    sm = np.apply_along_axis(lambda r: np.convolve(r, k, 'same'), 1, nc); sm = np.apply_along_axis(lambda c: np.convolve(c, k, 'same'), 0, sm)
    return {'clip': float(nc.mean()), 'flat_clip': float((sm > 0.99).mean()), 'white': float((y >= 235).mean()), 'crush': float((y <= 6).mean()),
            'mean': float(y.mean()), 'center_dark': float((cy <= 12).mean()), 'hf': float((g > 40).mean())}

WARN = {'clip', 'flat_clip', 'center_dark'}   # need review or a recorded exception
INFO = {'white', 'too_bright', 'crush', 'too_dark', 'hf'}   # reported only: often intentional (paper-white editorial, night scenes)

def flags_for(m):
    f = []
    if m['clip'] > LIMITS['clip']: f.append('clip')
    if m['flat_clip'] > LIMITS['flat_clip']: f.append('flat_clip')
    if m['white'] > LIMITS['white']: f.append('white')
    if m['crush'] > LIMITS['crush']: f.append('crush')
    if m['center_dark'] > LIMITS['center_dark']: f.append('center_dark')
    if m['mean'] < LIMITS['mean_low']: f.append('too_dark')
    if m['mean'] > LIMITS['mean_high']: f.append('too_bright')
    if m['hf'] > LIMITS['hf']: f.append('hf')
    return f

def flashes(rl_cells, fps):
    """rl_cells: T x C relative luminance per grid cell. Counts WCAG-style flash pairs per 1-s window over >= 10% of cells."""
    T, C = rl_cells.shape
    if T < 3 or fps < 10: return {'checked': False}
    worst, where = 0, None
    d = np.diff(rl_cells, axis=0)
    darker = np.minimum(rl_cells[1:], rl_cells[:-1])
    ev = (np.abs(d) >= 0.1) & (darker < 0.8)
    sign = np.sign(d) * ev
    win = max(1, int(round(fps)))
    for s in range(0, T - 1):
        e = min(T - 1, s + win); seg = sign[s:e]
        counts = np.zeros(C)
        for c in range(C):
            v = seg[:, c][seg[:, c] != 0]
            counts[c] = np.sum(v[1:] != v[:-1]) // 2 + (1 if len(v) >= 2 else 0) if len(v) else 0
        n = int(np.sum(counts >= 1) >= 0.1 * C and 1) * int(np.max(np.sort(counts)[-max(1, int(0.1 * C)):]) if C else 0)
        if n > worst: worst, where = n, s
    return {'checked': True, 'max_flashes_per_s': int(worst), 'at_frame': where, 'warn': worst > 3}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--fps', type=float, default=0)
    ap.add_argument('--exceptions'); ap.add_argument('--out'); args = ap.parse_args()
    exc = json.load(open(args.exceptions)) if args.exceptions else {}
    names = sorted(n for n in os.listdir(args.dir) if n.lower().endswith(('.png', '.jpg', '.jpeg')))
    rows, ys, cells = [], [], []
    for n in names:
        a = load(os.path.join(args.dir, n)); m = frame_metrics(a); f = flags_for(m); ex = {}
        for k, reasons in exc.items():
            if k in n:
                for fl in list(f):
                    if fl in reasons: f.remove(fl); ex[fl] = reasons[fl]
        rows.append({'frame': n, **{k: round(v, 4) for k, v in m.items()}, 'flags': f, 'warn': sorted(set(f) & WARN), 'excepted': ex})
        y = luma(a); ys.append(y)
        rl = rel_lum(a); h, w = rl.shape; gh, gw = h // 8, w // 8
        cells.append(rl[:gh * 8, :gw * 8].reshape(8, gh, 8, gw).mean(axis=(1, 3)).ravel())
    seq = {'pop': [], 'blackout': []}
    if len(ys) >= 3:
        diffs = [float(np.abs(ys[i] - ys[i - 1]).mean()) for i in range(1, len(ys))]
        for i in range(1, len(diffs)):
            loc = np.median(diffs[max(0, i - 4):i + 5]) + 0.5
            if diffs[i] > 4 * loc and diffs[i] > 6: seq['pop'].append({'frame': names[i + 1], 'diff': round(diffs[i], 2), 'local': round(float(loc), 2)})
        means = [r['mean'] for r in rows]
        for i in range(1, len(means) - 1):
            ref = max(means[i - 1], means[i + 1])
            if ref > 20 and means[i] < 0.5 * ref: seq['blackout'].append({'frame': names[i], 'mean': means[i], 'neighbours': ref})
    seq['flash'] = flashes(np.array(cells), args.fps) if args.fps else {'checked': False, 'note': 'pass --fps >= 10 on a dense sequence'}
    summary = {'frames': len(rows), 'warned': sum(1 for r in rows if set(r['flags']) & WARN), 'by_flag': {},
               'pops': len(seq['pop']), 'blackouts': len(seq['blackout']), 'flash_warn': seq['flash'].get('warn', False)}
    for r in rows:
        for fl in r['flags']: summary['by_flag'][fl] = summary['by_flag'].get(fl, 0) + 1
    rep = {'dir': args.dir, 'limits': LIMITS, 'summary': summary, 'sequence': seq, 'frames': rows}
    if args.out: json.dump(rep, open(args.out, 'w'), indent=1)
    print(json.dumps({'dir': args.dir, **summary}))

if __name__ == '__main__': main()
