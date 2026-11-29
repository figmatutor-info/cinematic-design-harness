#!/usr/bin/env python3
"""Build the release archives from the repository (the repository is the source of truth).

  python3 scripts/build_release.py                 # dist/: Skill ZIP, standalone ZIP, SHA256SUMS.txt, release-manifest.json
  python3 scripts/build_release.py --repo-snapshot # also dist/cinematic-design-harness-repo-v<ver>.zip (tracked files)
  python3 scripts/build_release.py --demos         # also build the demo HTML files from examples/ (needs node)
  python3 scripts/build_release.py --out other/dir

Archives are deterministic: sorted entries, fixed timestamps, normalised permissions, so the same tree gives the same
checksums. Never edit an archive by hand; change the repository and rebuild.
"""
import argparse, hashlib, json, os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL_NAME = 'cinematic-design-harness'
STANDALONE_NAME = 'cinematic-harness-v2'
STAMP = (2026, 1, 1, 0, 0, 0)  # fixed ZIP timestamp for reproducible archives

# What the Skill needs at run time (paths relative to the repository root). Everything else stays out.
SKILL_INCLUDE = [
    'SKILL.md', 'START_HERE_V2.md', 'references', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'VERSION', 'CHANGELOG.md',
    'runtime-v2', 'kits', 'fonts', 'LICENSES', 'templates',
    'tools/harness.py', 'tools/assemble_v2.py', 'tools/bg.sh', 'tools/env_check.py', 'tools/extract_presentation.py',
    'tools/qa', 'tools/export',
    'docs/playbook', 'docs/ENGINE_API_V1.md', 'docs/ENGINE_API_V2.md', 'docs/KITS.md', 'docs/CINEMATIC_PLAYBOOK_V1.md',
    'docs/STATUS.md',
]
# The original upload-a-ZIP harness layout, plus the master guide, licenses and release notes. CLAUDE.md stays out.
STANDALONE_INCLUDE = [
    'START_HERE_V2.md', 'SKILL.md', 'references', 'README.md', 'README.en.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md',
    'CHANGELOG.md', 'VERSION',
    'runtime-v1', 'runtime-v2', 'kits', 'fonts', 'LICENSES', 'templates', 'tools', 'docs', 'engine-src', 'build', 'tests',
]
STANDALONE_EXCLUDE_DIRS = {'docs/demo'}
# Files whose content differs in the standalone archive: archive path -> repository source.
# README.md is the standalone entry point, so the repository's Korean guide ships as README.ko.md beside it.
STANDALONE_OVERRIDES = {'README.md': 'scripts/templates/STANDALONE_README.md', 'README.ko.md': 'README.md'}
# Archive paths that have no file of their own in the repository; each one needs a STANDALONE_OVERRIDES entry.
STANDALONE_EXTRA = ['README.ko.md']
EXCLUDE_NAMES = {'__pycache__', '.jobs', '.DS_Store', 'node_modules', 'checkpoints', 'STATE.json'}
EXCLUDE_SUFFIXES = ('.pyc', '.log', '.out', '.wav')
EXECUTABLE = ('.sh', '.py', '.mjs')
# Demo HTML files built from examples/ with the harness itself (release assets; the MP4 recordings are uploaded by hand).
EX = 'examples/from-ink-to-intelligence'
DEMOS = {
    'demo-lookdev-worlds.html': [f'{EX}/src/{n}' for n in ('00_core.js', '01_assets.js', '10_punch.js', '20_cast.js', '30_line.js',
                                                         '40_forme.js', '50_field.js', '90_audio.js', '99_config.js')],
    'demo-opening-prototype.html': [f'{EX}/src/{n}' for n in ('00_core.js', '01_assets.js', '10_punch.js', '90_audio.js')]
                                   + [f'{EX}/variants/opening/99_config.js'],
}


def read_version():
    return open(os.path.join(ROOT, 'VERSION')).read().strip()


def engine_info():
    m = json.load(open(os.path.join(ROOT, 'runtime-v2', 'MANIFEST.json')))
    return m['version'], m['files']['engine']['sha256']


def _excluded(rel, extra_dirs=()):
    parts = rel.split('/')
    if any(p in EXCLUDE_NAMES for p in parts) or rel.endswith(EXCLUDE_SUFFIXES):
        return True
    return any(rel == d or rel.startswith(d + '/') for d in extra_dirs)


def collect(include, extra_exclude=()):
    files = []
    for item in include:
        full = os.path.join(ROOT, item)
        if not os.path.exists(full):
            sys.exit(f'missing release input: {item}')
        if os.path.isfile(full):
            files.append(item)
            continue
        for d, dirs, names in os.walk(full):
            dirs.sort()
            for n in sorted(names):
                rel = os.path.relpath(os.path.join(d, n), ROOT).replace(os.sep, '/')
                if not _excluded(rel, extra_exclude):
                    files.append(rel)
    return sorted(set(files))


def write_zip(path, top, files, base=ROOT, overrides=None):
    overrides = overrides or {}
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        dirs = sorted({'/'.join(f.split('/')[:i]) for f in files for i in range(1, f.count('/') + 1)})
        for d in [''] + dirs:
            zi = zipfile.ZipInfo(f'{top}/{d}/'.replace('//', '/'), STAMP); zi.external_attr = (0o40755 << 16) | 0x10
            z.writestr(zi, b'')
        for f in files:
            zi = zipfile.ZipInfo(f'{top}/{f}', STAMP); zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = ((0o100755 if f.endswith(EXECUTABLE) else 0o100644) << 16)
            z.writestr(zi, open(os.path.join(base, overrides.get(f, f)), 'rb').read())
    return path


def materialise(dest, top, files):
    out = os.path.join(dest, top)
    shutil.rmtree(out, ignore_errors=True)
    for f in files:
        os.makedirs(os.path.dirname(os.path.join(out, f)), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, f), os.path.join(out, f))
    return out


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def tracked_files():
    if os.path.isdir(os.path.join(ROOT, '.git')):
        r = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z'], capture_output=True, check=True)
        return sorted(f for f in r.stdout.decode().split('\0') if f)
    files = []  # no git: walk the tree with the same exclusions as .gitignore's main entries
    for d, dirs, names in os.walk(ROOT):
        rel_d = os.path.relpath(d, ROOT).replace(os.sep, '/')
        dirs[:] = sorted(x for x in dirs if x not in EXCLUDE_NAMES | {'.git', 'dist'} and
                         not (rel_d == 'tests' and x == 'golden'))
        for n in sorted(names):
            rel = os.path.normpath(os.path.join(rel_d, n)).replace(os.sep, '/')
            if not _excluded(rel):
                files.append(rel)
    return files


def build_demos(out_dir):
    import tempfile
    built = {}
    for name, parts in DEMOS.items():
        proj = os.path.join(tempfile.mkdtemp(prefix='cdh-demo-'), 'p')
        run = lambda *c: subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'harness.py'), *c], capture_output=True, text=True)
        if run('init', proj).returncode: sys.exit(f'demo {name}: init failed')
        os.remove(os.path.join(proj, 'src', '00_presentation.js'))
        for f in parts:
            shutil.copy(os.path.join(ROOT, f), os.path.join(proj, 'src', os.path.basename(f)))
        r = run('build', proj)
        if r.returncode: sys.exit(f'demo {name}: build failed\n{r.stdout[-1500:]}{r.stderr[-800:]}')
        built[name] = shutil.copy(os.path.join(proj, 'out', 'presentation.html'), os.path.join(out_dir, name))
        shutil.rmtree(os.path.dirname(proj), ignore_errors=True)
    return built


def build(out_dir, repo_snapshot=False, keep_dirs=True, demos=False):
    ver = read_version(); eng_ver, eng_sha = engine_info()
    out_dir = os.path.abspath(out_dir); os.makedirs(out_dir, exist_ok=True)
    skill_files = collect(SKILL_INCLUDE)
    standalone_files = sorted(set(collect(STANDALONE_INCLUDE, STANDALONE_EXCLUDE_DIRS) + STANDALONE_EXTRA))
    assets = {
        f'{SKILL_NAME}-skill-v{ver}.zip': write_zip(os.path.join(out_dir, f'{SKILL_NAME}-skill-v{ver}.zip'), SKILL_NAME, skill_files),
        f'{STANDALONE_NAME}-standalone-v{ver}.zip': write_zip(os.path.join(out_dir, f'{STANDALONE_NAME}-standalone-v{ver}.zip'), STANDALONE_NAME, standalone_files, overrides=STANDALONE_OVERRIDES),
    }
    if repo_snapshot:
        rf = tracked_files()
        assets[f'{SKILL_NAME}-repo-v{ver}.zip'] = write_zip(os.path.join(out_dir, f'{SKILL_NAME}-repo-v{ver}.zip'), SKILL_NAME, rf)
    if demos:
        assets.update(build_demos(out_dir))
    if keep_dirs:  # unpacked copies for inspection and smoke tests
        materialise(os.path.join(out_dir, 'skill'), SKILL_NAME, skill_files)
    sums = {n: sha256(p) for n, p in assets.items()}
    with open(os.path.join(out_dir, 'SHA256SUMS.txt'), 'w') as fh:
        for n in sorted(sums):
            fh.write(f'{sums[n]}  {n}\n')
    # Sizes come from the bytes that go into the archive, so archive paths with an override resolve to their source.
    size = lambda fs, ov=None: sum(os.path.getsize(os.path.join(ROOT, (ov or {}).get(f, f))) for f in fs)
    manifest = {
        'release': ver, 'tag': f'v{ver}', 'engine': {'version': eng_ver, 'sha256': eng_sha},
        'skill': {'name': SKILL_NAME, 'files': len(skill_files), 'uncompressed_bytes': size(skill_files)},
        'standalone': {'top': STANDALONE_NAME, 'files': len(standalone_files), 'uncompressed_bytes': size(standalone_files, STANDALONE_OVERRIDES)},
        'assets': {n: {'bytes': os.path.getsize(p), 'sha256': sums[n]} for n, p in assets.items()},
    }
    json.dump(manifest, open(os.path.join(out_dir, 'release-manifest.json'), 'w'), indent=1)
    return manifest


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out', default=os.path.join(ROOT, 'dist'))
    ap.add_argument('--repo-snapshot', action='store_true')
    ap.add_argument('--demos', action='store_true')
    a = ap.parse_args()
    m = build(a.out, a.repo_snapshot, demos=a.demos)
    print(json.dumps(m, indent=1))


if __name__ == '__main__':
    main()
