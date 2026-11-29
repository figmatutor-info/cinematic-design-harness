#!/usr/bin/env python3
"""Cinematic Design Harness V2 — project driver (resumable).

  python3 tools/harness.py init <project> [--title T]        new project from templates/starter.js + STATE.json
  python3 tools/harness.py status <project>                  stages, last QA, next action
  python3 tools/harness.py build <project>                   src/*.js (sorted) -> presentation.js -> node --check -> out/presentation.html
  python3 tools/harness.py qa <project> [--size 960x540]     T: self-test · V: golden frames, metrics, contact sheet · A: offline audio
  python3 tools/harness.py lookdev <project> --frames scene:beat:time,... [--size 1920x1080]   hero frames rendered by the engine
  python3 tools/harness.py export <project> [--size 1920x1080] [--fps 30] [--format jpg|png]   MP4 / frames (resumable)
  python3 tools/harness.py stage <project> <stage> <status> [--note ...]                       record a stage result / approval
  python3 tools/harness.py checkpoint <project>              zip the project (without frames) to the checkpoint folder (see checkpoint_dir)
  python3 tools/harness.py <cmd> ... --bg                    run a long command in the background (tools/bg.sh), poll with status

Every command updates <project>/STATE.json, so work can stop at any point (tool-call limit, lost session) and resume.
"""
import argparse, datetime, glob, json, os, shutil, subprocess, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STAGES = ['brief', 'direction', 'storyboard', 'lookdev', 'build', 'qa', 'refine', 'deliver']
now = lambda: datetime.datetime.now().isoformat(timespec='seconds')

def load(p):
    f = os.path.join(p, 'STATE.json')
    return json.load(open(f)) if os.path.exists(f) else None
def save(p, st):
    st['updated'] = now(); json.dump(st, open(os.path.join(p, 'STATE.json'), 'w'), ensure_ascii=False, indent=1)
def run(cmd, cwd=ROOT, check=False):
    print('$', ' '.join(cmd)); r = subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)
    sys.stdout.write(r.stdout[-4000:]); sys.stderr.write(r.stderr[-2000:])
    if check and r.returncode: sys.exit(r.returncode)
    return r

def cmd_init(a):
    p = a.project; os.makedirs(os.path.join(p, 'src'), exist_ok=True)
    for d in ('out', 'qa', 'lookdev', 'docs'): os.makedirs(os.path.join(p, d), exist_ok=True)
    s = os.path.join(p, 'src', '00_presentation.js')
    if not os.path.exists(s): shutil.copy(os.path.join(ROOT, 'templates', 'starter.js'), s)
    ex = os.path.join(p, 'qa', 'exceptions.json')
    if not os.path.exists(ex): json.dump({'_doc': 'frame-name substring -> {flag: reason}; intentional departures from the QA guides, with the reason'}, open(ex, 'w'), indent=1)
    st = load(p) or {'project': os.path.basename(os.path.abspath(p)), 'title': a.title or '', 'engine': json.load(open(os.path.join(ROOT, 'runtime-v2', 'MANIFEST.json')))['version'],
                     'stages': {k: {'status': 'todo'} for k in STAGES}, 'decisions': [], 'qa': {}, 'next': 'write docs/brief.md (argument, audience, length, language)'}
    save(p, st); print('initialised', p)

def cmd_status(a):
    st = load(a.project) or sys.exit('no STATE.json; run init')
    print(json.dumps({k: st[k] for k in ('project', 'title', 'engine', 'next', 'updated') if k in st}, ensure_ascii=False, indent=1))
    for k in STAGES: print(f"  {k:10s} {st['stages'][k]['status']:12s} {st['stages'][k].get('note', '')}")
    if st.get('qa'): print('  last QA:', json.dumps(st['qa'].get('summary', {}), ensure_ascii=False))
    jobs = glob.glob(os.path.join(ROOT, '.jobs', '*.pid'))
    if jobs: print('  running jobs:', [os.path.basename(j)[:-4] for j in jobs])

def cmd_build(a):
    p = a.project; st = load(p); parts = sorted(glob.glob(os.path.join(p, 'src', '*.js')))
    if not parts: sys.exit('no src/*.js')
    code = '\n'.join(open(f, encoding='utf-8').read() for f in parts); out = os.path.join(p, 'presentation.js')
    open(out, 'w', encoding='utf-8').write(code)
    if run(['node', '--check', out]).returncode: st['stages']['build'] = {'status': 'failed', 'note': 'syntax error'}; save(p, st); sys.exit(1)
    r = run([sys.executable, os.path.join(ROOT, 'tools', 'assemble_v2.py'), out, '-o', os.path.join(p, 'out', 'presentation.html')] + (a.extra or []))
    ok = r.returncode == 0
    rep = json.load(open(os.path.join(p, 'out', 'presentation.html.assemble.json'))) if ok else {}
    st['stages']['build'] = {'status': 'done' if ok else 'failed', 'note': f"{rep.get('bytes', 0) / 1048576:.2f} MB, kits {rep.get('kits')}, warnings {len(rep.get('warnings', []))}" if ok else 'assembly failed'}
    st['build'] = {'parts': [os.path.basename(f) for f in parts], 'bytes': rep.get('bytes'), 'html': 'out/presentation.html', 'presentation_bytes': len(code.encode())}
    st['next'] = 'python3 tools/harness.py qa ' + p if ok else 'fix the assembly errors above'
    save(p, st); sys.exit(0 if ok else 1)

def cmd_qa(a):
    p = a.project; st = load(p); html = os.path.join(p, 'out', 'presentation.html'); q = os.path.join(p, 'qa'); size = a.size
    T = run(['node', os.path.join(ROOT, 'tools/qa/selftest.mjs'), html, os.path.join(q, 'selftest.json'), size])
    frames = os.path.join(q, 'frames'); shutil.rmtree(frames, ignore_errors=True)
    run(['node', os.path.join(ROOT, 'tools/qa/golden.mjs'), html, frames, size])
    run([sys.executable, os.path.join(ROOT, 'tools/qa/metrics.py'), frames, '--exceptions', os.path.join(q, 'exceptions.json'), '--out', os.path.join(q, 'metrics.json')])
    run([sys.executable, os.path.join(ROOT, 'tools/qa/contact.py'), frames, os.path.join(q, 'contact.jpg'), '3', '1800'])
    A = run(['node', os.path.join(ROOT, 'tools/qa/audio_render.mjs'), html, os.path.join(q, 'audio.wav')]) if not a.no_audio else None
    rd = lambda f: json.load(open(os.path.join(q, f))) if os.path.exists(os.path.join(q, f)) else {}
    s, m, au = rd('selftest.json'), rd('metrics.json'), rd('audio.wav.json')
    summary = {'technical_pass': bool(s.get('pass')), 'errors': len(s.get('errors', [])), 'blank': s.get('blankFrames'), 'portals': [t.get('pixelMatched') for t in s.get('transitions', []) if 'pixelMatched' in t],
               'layout_warnings': len(s.get('layoutWarnings', [])), 'visual_warned_frames': m.get('summary', {}).get('warned'), 'visual_flags': m.get('summary', {}).get('by_flag'),
               'blackouts': m.get('summary', {}).get('blackouts'), 'audio_pass': au.get('pass'), 'audio_peak': au.get('peak'), 'silence_gaps': len(au.get('silenceGaps', []))}
    st['qa'] = {'at': now(), 'summary': summary, 'contact': 'qa/contact.jpg', 'review': 'look at qa/contact.jpg against docs/playbook/09_qa.md (rubric) before marking qa done'}
    st['stages']['qa'] = {'status': 'needs_review', 'note': 'automatic checks ran; visual review pending'}
    st['next'] = 'review qa/contact.jpg with the rubric; record exceptions in qa/exceptions.json; then stage qa done or refine'
    save(p, st); print(json.dumps(summary, ensure_ascii=False, indent=1))

def cmd_lookdev(a):
    p = a.project; st = load(p); out = os.path.join(p, 'lookdev')
    run(['node', os.path.join(ROOT, 'tools/export/export_video.mjs'), os.path.join(p, 'out', 'presentation.html'), out, '--stills', a.frames, '--size', a.size, '--format', 'png'], check=True)
    st['stages']['lookdev'] = {'status': 'needs_approval', 'note': 'hero frames in lookdev/ (rendered by the engine)'}
    st['next'] = 'show lookdev/*.png to the user; record approval with: harness.py stage <project> lookdev approved'
    save(p, st)

def cmd_export(a):
    p = a.project; st = load(p); out = os.path.join(p, 'export', f"{a.size}_{a.fps}fps")
    r = run(['node', os.path.join(ROOT, 'tools/export/export_video.mjs'), os.path.join(p, 'out', 'presentation.html'), out, '--size', a.size, '--fps', str(a.fps), '--format', a.format])
    ex = json.load(open(os.path.join(out, 'export.json'))) if os.path.exists(os.path.join(out, 'export.json')) else {}
    st.setdefault('exports', {})[f"{a.size}@{a.fps}"] = {'dir': os.path.relpath(out, p), 'encoded': ex.get('encoded'), 'seconds': ex.get('seconds'), 'frames': ex.get('frames')}
    save(p, st)

def cmd_stage(a):
    st = load(a.project); st['stages'][a.stage] = {'status': a.status, 'note': a.note or '', 'at': now()}
    if a.note: st['decisions'].append({'stage': a.stage, 'status': a.status, 'note': a.note, 'at': now()})
    save(a.project, st); print(a.stage, '->', a.status)

def checkpoint_dir(p):
    """$HARNESS_CHECKPOINT_DIR if set; else outputs/checkpoints in a Claude sandbox (/mnt/user-data/outputs); else <project>/../checkpoints."""
    if os.environ.get('HARNESS_CHECKPOINT_DIR'): return os.path.abspath(os.path.expanduser(os.environ['HARNESS_CHECKPOINT_DIR']))
    if os.path.isdir('/mnt/user-data/outputs'): return '/mnt/user-data/outputs/checkpoints'
    return os.path.join(os.path.dirname(p), 'checkpoints')

def cmd_checkpoint(a):
    p = os.path.abspath(a.project); st = load(p); dst = checkpoint_dir(p); os.makedirs(dst, exist_ok=True)
    stage = next((k for k in reversed(STAGES) if st['stages'][k]['status'] in ('done', 'approved', 'needs_review', 'needs_approval')), 'start')
    z = os.path.join(dst, f"{os.path.basename(p)}-{stage}-{datetime.datetime.now():%H%M}.zip")
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
        for root, dirs, files in os.walk(p):
            dirs[:] = [d for d in dirs if d not in ('frames', 'export')]
            for n in files:
                if n.endswith('.wav'): continue
                f.write(os.path.join(root, n), os.path.relpath(os.path.join(root, n), os.path.dirname(p)))
    st.setdefault('checkpoints', []).append(z); save(p, st); print('checkpoint', z)

def main():
    if '--bg' in sys.argv:
        args = [x for x in sys.argv[1:] if x != '--bg']
        name = 'harness_' + args[0]; subprocess.run([os.path.join(ROOT, 'tools', 'bg.sh'), name, sys.executable] + [os.path.abspath(__file__)] + args)
        print(f'started in background as {name}; poll: python3 tools/harness.py status {args[1]}  (log: .jobs/{name}.out)'); return
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sp = ap.add_subparsers(dest='cmd', required=True)
    x = sp.add_parser('init'); x.add_argument('project'); x.add_argument('--title'); x.set_defaults(f=cmd_init)
    x = sp.add_parser('status'); x.add_argument('project'); x.set_defaults(f=cmd_status)
    x = sp.add_parser('build'); x.add_argument('project'); x.add_argument('extra', nargs=argparse.REMAINDER); x.set_defaults(f=cmd_build)
    x = sp.add_parser('qa'); x.add_argument('project'); x.add_argument('--size', default='960x540'); x.add_argument('--no-audio', action='store_true'); x.set_defaults(f=cmd_qa)
    x = sp.add_parser('lookdev'); x.add_argument('project'); x.add_argument('--frames', required=True); x.add_argument('--size', default='1920x1080'); x.set_defaults(f=cmd_lookdev)
    x = sp.add_parser('export'); x.add_argument('project'); x.add_argument('--size', default='1920x1080'); x.add_argument('--fps', type=int, default=30); x.add_argument('--format', default='jpg'); x.set_defaults(f=cmd_export)
    x = sp.add_parser('stage'); x.add_argument('project'); x.add_argument('stage', choices=STAGES); x.add_argument('status'); x.add_argument('--note'); x.set_defaults(f=cmd_stage)
    x = sp.add_parser('checkpoint'); x.add_argument('project'); x.set_defaults(f=cmd_checkpoint)
    a = ap.parse_args(); a.f(a)

if __name__ == '__main__': main()
