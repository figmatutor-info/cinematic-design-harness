#!/usr/bin/env python3
"""Pre-release verification. Exit code 0 = all checks pass.

  python3 scripts/verify_release.py            static checks on the repository and a freshly built Skill folder
  python3 scripts/verify_release.py --smoke    + build the starter (and a Korean sample) from the packaged Skill
  python3 scripts/verify_release.py --json     machine-readable report

Checks: required files, version consistency, SKILL.md frontmatter (Agent Skills spec + claude.ai 200-char description),
runtime/kit hashes, paths referenced by the Skill, excluded material, licenses, secrets/personal paths, Python/JS syntax,
archive layout. It never modifies the repository; temporary output goes to a temp folder.
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, zipfile, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import build_release as br  # noqa: E402

FROZEN_ENGINES = {'2.0.0': '5c4e57b5b5f5c56bf6f3996bfc1cf1f56ada12935181939b1a04ee7a767e9123'}
FROZEN_V1 = '1.0.0'
REQUIRED = ['README.md', 'README.en.md', 'SKILL.md', 'CLAUDE.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'CHANGELOG.md', 'VERSION',
            'SECURITY.md', 'CONTRIBUTING.md', '.gitignore', 'START_HERE_V2.md',
            'references/WORKFLOWS.md', 'references/ENVIRONMENTS.md',
            'docs/guide/INSTALL.ko.md', 'docs/guide/USAGE.ko.md', 'docs/guide/UPDATE.ko.md',
            'docs/guide/EXAMPLE_PROMPTS.md', 'docs/guide/KNOWN_LIMITATIONS.md', 'docs/guide/RELEASE_CHECKLIST.md',
            'docs/demo/README.md', 'examples/from-ink-to-intelligence/README.md',
            '.github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/feature_request.yml',
            '.github/workflows/ci.yml', '.github/workflows/release.yml', '.github/PULL_REQUEST_TEMPLATE.md',
            'scripts/build_release.py', 'scripts/verify_release.py',
            'tools/harness.py', 'tools/assemble_v2.py', 'tools/env_check.py', 'tools/extract_presentation.py',
            'templates/starter.js', 'docs/playbook/00_INDEX.md', 'docs/ENGINE_API_V2.md', 'docs/KITS.md']
LICENSE_FILES = ['LICENSES/three.js-MIT.txt', 'LICENSES/Inter-OFL.txt', 'LICENSES/Fraunces-OFL.txt',
                 'LICENSES/IBM-Plex-Mono-OFL.txt', 'LICENSES/Arimo-OFL.txt', 'fonts/LICENSES/Pretendard-OFL.txt',
                 'examples/from-ink-to-intelligence/licenses/EB-Garamond-OFL.txt',
                 'examples/from-ink-to-intelligence/licenses/JetBrains-Mono-OFL.txt']
SKILL_MUST_NOT_CONTAIN = ['CLAUDE.md', 'README.md', 'README.en.md', 'STATE.json', '.jobs/', 'docs/PLAN_V2.md', 'engine-src/', 'tests/', 'runtime-v1/', 'build/',
                          'tools/v1-tools/', 'dist/', '.github/', 'examples/', 'docs/guide/', 'docs/demo/']
ALLOWED_FRONTMATTER = {'name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools'}
TEXT_EXT = ('.md', '.py', '.js', '.mjs', '.ts', '.sh', '.json', '.yml', '.yaml', '.html', '.txt', '.css', '')
SECRET_PATTERNS = [
    (r'sk-ant-[A-Za-z0-9_-]{10,}|sk-[A-Za-z0-9]{32,}', 'API key'), (r'ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}', 'GitHub token'),
    (r'AKIA[0-9A-Z]{16}', 'AWS key'), (r'-----BEGIN [A-Z ]*PRIVATE KEY-----', 'private key'),
    (r'xox[baprs]-[A-Za-z0-9-]{10,}', 'Slack token'), (r'AIza[0-9A-Za-z_-]{35}', 'Google API key'),
]
PATH_PATTERNS = [(r'/home/(?!claude/harness\b)[a-z_][a-z0-9_-]*/', 'home path'), (r'/Users/[A-Za-z0-9._-]+/', 'macOS user path'),
                 (r'[A-Z]:\\\\Users\\\\', 'Windows user path'), (r'/mnt/(?!user-data/outputs|skills\b| /home)', 'sandbox mount path')]
# Reviewed occurrences that are intentional (file, substring).
ALLOW = [
    ('tools/harness.py', '/mnt/user-data/outputs'), ('references/ENVIRONMENTS.md', '/mnt/user-data/outputs'),
    ('SKILL.md', '/mnt/user-data/outputs'), ('SKILL.md', 'find /mnt /home'), ('docs/guide/UPDATE.ko.md', '/mnt/user-data/outputs'),
    ('CHANGELOG.md', '/mnt/user-data/outputs'), ('docs/playbook/10_production.md', 'outputs/checkpoints'),
    ('tools/v1-tools/assemble.py', "r'/mnt/|/home/|/tmp/"), ('scripts/verify_release.py', ''),
]
EMAIL_ALLOW = {'you@example.com', 'mira@studio.io', 'noreply@github.com'}


class Report:
    def __init__(self): self.items = []
    def add(self, name, ok, detail=''):
        self.items.append({'check': name, 'ok': bool(ok), 'detail': detail}); return ok
    @property
    def ok(self): return all(i['ok'] for i in self.items)


def rd(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def parse_frontmatter(text):
    m = re.match(r'^---\n(.*?)\n---\n', text, re.S)
    if not m: return None, text
    try:
        import yaml  # type: ignore
        fm = yaml.safe_load(m.group(1))
    except ImportError:  # minimal parser for the flat + one nested map we use
        fm, cur = {}, None
        for line in m.group(1).splitlines():
            if not line.strip(): continue
            if line.startswith('  ') and cur is not None:
                k, v = line.strip().split(':', 1); fm[cur][k.strip()] = v.strip().strip('"')
            else:
                k, v = line.split(':', 1); k = k.strip(); v = v.strip()
                if v == '': fm[k] = {}; cur = k
                else: fm[k] = v.strip('"'); cur = None
    return fm, text[m.end():]


def check_frontmatter(rep, skill_md, folder_name):
    fm, body = parse_frontmatter(skill_md)
    if not rep.add('frontmatter present', isinstance(fm, dict)): return {}
    name, desc = str(fm.get('name', '')), str(fm.get('description', ''))
    rep.add('frontmatter: only spec fields', set(fm) <= ALLOWED_FRONTMATTER, ', '.join(sorted(set(fm) - ALLOWED_FRONTMATTER)))
    rep.add('name: 1-64 chars, a-z0-9 and single hyphens, no leading/trailing hyphen',
            bool(re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', name)) and len(name) <= 64, name)
    rep.add('name: no reserved words (claude, anthropic)', 'claude' not in name and 'anthropic' not in name, name)
    rep.add('name matches skill folder', name == folder_name, f'{name} vs {folder_name}')
    rep.add('description: 1-200 chars (claude.ai upload limit; spec max 1024)', 0 < len(desc) <= 200, f'{len(desc)} chars')
    rep.add('description: no XML tags', not re.search(r'<[^>]+>', desc))
    if 'compatibility' in fm: rep.add('compatibility: 1-500 chars', 0 < len(str(fm['compatibility'])) <= 500, f"{len(str(fm['compatibility']))} chars")
    if 'metadata' in fm: rep.add('metadata: string to string map', isinstance(fm['metadata'], dict) and all(isinstance(k, str) and isinstance(v, str) for k, v in fm['metadata'].items()))
    lines = body.count('\n') + 1; approx_tokens = int(len(body) / 3.6)
    rep.add('SKILL.md body < 500 lines', lines < 500, f'{lines} lines')
    rep.add('SKILL.md body < ~5000 tokens (estimate)', approx_tokens < 5000, f'~{approx_tokens} tokens')
    return fm


def referenced_paths(text):
    refs = set()
    for tok in re.findall(r'`([^`\n]+)`', text):
        for part in re.split(r'[\s,()]+', tok):
            part = part.strip('"\'').rstrip('.:;')
            part = re.sub(r'^"?\$H"?/', '', part)
            if re.fullmatch(r'\d\d_[a-z0-9_]+\.md', part): part = 'docs/playbook/' + part
            if part in ('START_HERE_V2.md', 'SKILL.md', 'THIRD_PARTY_NOTICES.md', 'LICENSE', 'VERSION', 'CHANGELOG.md'):
                refs.add(part)
            if re.match(r'(docs|tools|templates|runtime-v2|kits|fonts|LICENSES|references)/', part) and '<' not in part:
                refs.add(part.split('#')[0].split('§')[0])
    for link in re.findall(r'\]\(([^)#\s]+)', text):
        if not link.startswith(('http', '../', '#', 'mailto:')): refs.add(link)
    return refs - {'docs/brief.md', 'docs/reference.md'}


def scan_text(rep, files, base):
    hits = []
    for f in files:
        if not f.endswith(TEXT_EXT) or os.path.getsize(os.path.join(base, f)) > 3_000_000 and 'cinematic-' not in f: continue
        try: s = open(os.path.join(base, f), encoding='utf-8').read()
        except (UnicodeDecodeError, OSError): continue
        allowed = [sub for af, sub in ALLOW if af == f]
        if f == 'scripts/verify_release.py': continue
        for pat, what in SECRET_PATTERNS + PATH_PATTERNS:
            for m in re.finditer(pat, s):
                line = s[s.rfind('\n', 0, m.start()) + 1: s.find('\n', m.end())]
                if any(sub and sub in line for sub in allowed): continue
                hits.append(f'{f}: {what}: {line.strip()[:100]}')
        for e in set(re.findall(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z0-9.-]*[A-Za-z]{2,}', s)):
            if e not in EMAIL_ALLOW and not e.endswith(('@example.com', '@users.noreply.github.com')) and '.' in e.split('@')[1]:
                if re.search(r'\.(js|ts|json|md|py)$', e): continue
                hits.append(f'{f}: email address: {e}')
    rep.add('no secrets, personal paths or email addresses in text files', not hits, '; '.join(hits[:12]))


def syntax(rep, files, base):
    bad = []
    for f in files:
        p = os.path.join(base, f)
        if f.endswith('.py'):
            r = subprocess.run([sys.executable, '-c', 'import ast,sys; ast.parse(open(sys.argv[1]).read())', p], capture_output=True, text=True)
            if r.returncode: bad.append(f)
    rep.add('Python files parse', not bad, ', '.join(bad))
    node = shutil.which('node')
    if not node:
        rep.add('JS tools pass node --check (skipped: node not found)', True, 'skipped'); return
    bad = [f for f in files if f.startswith(('tools/', 'kits/', 'templates/')) and f.endswith(('.js', '.mjs'))
           and subprocess.run([node, '--check', os.path.join(base, f)], capture_output=True).returncode]
    rep.add('JS tools, kits and template pass node --check', not bad, ', '.join(bad))


def integrity(rep, base):
    man = json.load(open(os.path.join(base, 'runtime-v2', 'MANIFEST.json')))
    ok = all(sha(os.path.join(base, 'runtime-v2', f['file'])) == f['sha256'] and os.path.getsize(os.path.join(base, 'runtime-v2', f['file'])) == f['bytes'] for f in man['files'].values())
    rep.add('runtime-v2 files match MANIFEST hashes and sizes', ok)
    rep.add('engine hash is the frozen hash for its version', FROZEN_ENGINES.get(man['version']) == man['files']['engine']['sha256'],
            f"{man['version']} {man['files']['engine']['sha256'][:16]}")
    kman = json.load(open(os.path.join(base, 'kits', 'MANIFEST.json')))
    rep.add('kits match MANIFEST hashes', all(sha(os.path.join(base, 'kits', k['file'])) == k['sha256'] for k in kman['kits'].values()), f"{len(kman['kits'])} kits")
    eng = open(os.path.join(base, 'runtime-v2', 'cinematic-engine.js'), encoding='utf-8').read(2000)
    rep.add('engine bundle keeps the three.js MIT notice', 'three.js' in eng and 'MIT License' in eng)
    return man['version']


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--smoke', action='store_true'); ap.add_argument('--json', action='store_true')
    a = ap.parse_args(); rep = Report()

    missing = [f for f in REQUIRED if not os.path.exists(os.path.join(ROOT, f))]
    rep.add('required repository files present', not missing, ', '.join(missing))
    rep.add('license texts present for redistributed components', all(os.path.exists(os.path.join(ROOT, f)) for f in LICENSE_FILES),
            ', '.join(f for f in LICENSE_FILES if not os.path.exists(os.path.join(ROOT, f))))

    eng_ver = integrity(rep, ROOT)
    if os.path.exists(os.path.join(ROOT, 'runtime-v1', 'MANIFEST.json')):
        m1 = json.load(open(os.path.join(ROOT, 'runtime-v1', 'MANIFEST.json')))
        rep.add('runtime-v1 (1.0.0) files match MANIFEST hashes', m1['version'] == FROZEN_V1 and all(
            sha(os.path.join(ROOT, 'runtime-v1', f['file'])) == f['sha256'] for f in m1['files'].values()))

    ver = rd('VERSION').strip(); skill_md = rd('SKILL.md')
    fm = check_frontmatter(rep, skill_md, br.SKILL_NAME)
    md = fm.get('metadata', {}) if isinstance(fm, dict) else {}
    top = re.search(r'^## \[([^\]]+)\]', rd('CHANGELOG.md'), re.M)
    rep.add('VERSION is SemVer (pre-release allowed)', bool(re.fullmatch(r'\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?', ver)), ver)
    rep.add('VERSION = SKILL.md metadata.skill-version = heading = CHANGELOG top entry',
            md.get('skill-version') == ver and f'skill {ver}' in skill_md and top and top.group(1) == ver,
            f"VERSION {ver}, metadata {md.get('skill-version')}, changelog {top.group(1) if top else None}")
    rep.add('SKILL.md engine-version = runtime-v2 MANIFEST version', md.get('engine-version') == eng_ver and f'engine {eng_ver}' in skill_md,
            f"{md.get('engine-version')} vs {eng_ver}")

    tmp = tempfile.mkdtemp(prefix='cdh-verify-')
    try:
        m = br.build(os.path.join(tmp, 'dist'))
        skill_dir = os.path.join(tmp, 'dist', 'skill', br.SKILL_NAME)
        skill_files = [os.path.relpath(os.path.join(d, n), skill_dir).replace(os.sep, '/') for d, _, ns in os.walk(skill_dir) for n in ns]
        texts = rd('SKILL.md') + rd('START_HERE_V2.md') + ''.join(rd(os.path.join('references', f)) for f in os.listdir(os.path.join(ROOT, 'references')))
        refs = referenced_paths(texts)
        import glob
        missing_refs = sorted(r for r in refs if not (glob.glob(os.path.join(skill_dir, r)) if '*' in r else os.path.exists(os.path.join(skill_dir, r))))
        rep.add('every harness path referenced by SKILL.md, START_HERE_V2.md and references/ exists in the Skill', not missing_refs,
                f"{len(refs)} paths; missing: {', '.join(missing_refs)}")
        leaked = sorted({x for f in skill_files for x in SKILL_MUST_NOT_CONTAIN if f == x or f.startswith(x)})
        rep.add('Skill excludes development and maintainer material', not leaked, ', '.join(leaked))
        r2 = Report(); integrity(r2, skill_dir)
        rep.add('Skill copy: runtime and kit hashes intact', r2.ok)
        zpath = os.path.join(tmp, 'dist', f'{br.SKILL_NAME}-skill-v{ver}.zip')
        with zipfile.ZipFile(zpath) as z:
            names = z.namelist()
            rep.add('Skill ZIP: every entry under cinematic-design-harness/', all(n.startswith(br.SKILL_NAME + '/') for n in names))
            rep.add('Skill ZIP: cinematic-design-harness/SKILL.md present', f'{br.SKILL_NAME}/SKILL.md' in names)
            rep.add('Skill ZIP: no absolute or parent paths', not any(n.startswith('/') or '..' in n.split('/') for n in names))
            unc = sum(i.file_size for i in z.infolist())
            rep.add('Skill uncompressed size < 30 MB (Claude API limit)', unc < 30 * 1024 * 1024, f'{unc / 1048576:.2f} MB uncompressed, {os.path.getsize(zpath) / 1048576:.2f} MB zipped, {len(names)} entries')
        spath = os.path.join(tmp, 'dist', f'{br.STANDALONE_NAME}-standalone-v{ver}.zip')
        with zipfile.ZipFile(spath) as z:
            names = z.namelist()
            rep.add('standalone ZIP: START_HERE_V2.md, SKILL.md, references/ and runtime present',
                    all(f'{br.STANDALONE_NAME}/{x}' in names for x in ('START_HERE_V2.md', 'SKILL.md', 'references/WORKFLOWS.md', 'runtime-v2/cinematic-engine.js')))
            rep.add('standalone ZIP: no CLAUDE.md (repository-only)', f'{br.STANDALONE_NAME}/CLAUDE.md' not in names)
            rep.add('standalone ZIP: no STATE.json, .jobs or logs', not any(n.endswith(('STATE.json', '.log', '.out')) or '/.jobs/' in n for n in names))

        repo_files = br.tracked_files()
        scan_text(rep, repo_files, ROOT)
        syntax(rep, repo_files, ROOT)

        if a.smoke:
            smoke(rep, skill_dir, tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    if a.json:
        print(json.dumps({'ok': rep.ok, 'checks': rep.items}, indent=1, ensure_ascii=False))
    else:
        for i in rep.items:
            print(f"[{'PASS' if i['ok'] else 'FAIL'}] {i['check']}" + (f"  — {i['detail']}" if i['detail'] else ''))
        print('RESULT', 'PASS' if rep.ok else 'FAIL', f"({sum(i['ok'] for i in rep.items)}/{len(rep.items)})")
    sys.exit(0 if rep.ok else 1)


def smoke(rep, skill_dir, tmp):
    """Run the harness from the packaged Skill copy, read-only, as a user would."""
    h = os.path.join(tmp, 'ro-skill'); shutil.copytree(skill_dir, h)
    for d, _, ns in os.walk(h):
        for n in ns: os.chmod(os.path.join(d, n), 0o444 if not n.endswith(br.EXECUTABLE) else 0o555)
    py = sys.executable; env = dict(os.environ, HARNESS_CHECKPOINT_DIR=os.path.join(tmp, 'ckpt'))
    run = lambda *c: subprocess.run(list(c), capture_output=True, text=True, env=env, cwd=tmp)
    r = run(py, os.path.join(h, 'tools', 'env_check.py'), '--json')
    try: envj = json.loads(r.stdout)
    except ValueError: envj = {}
    rep.add('smoke: env_check runs from the packaged Skill and reports integrity OK', envj.get('integrity', {}).get('ok') is True,
            ', '.join(f'{k}={v}' for k, v in envj.get('tiers', {}).items()))
    p = os.path.join(tmp, 'projects', 'smoke')
    r1 = run(py, os.path.join(h, 'tools', 'harness.py'), 'init', p, '--title', 'Smoke')
    r2 = run(py, os.path.join(h, 'tools', 'harness.py'), 'build', p)
    html = os.path.join(p, 'out', 'presentation.html')
    rep.add('smoke: init + build of the starter from a read-only Skill copy', r1.returncode == 0 and r2.returncode == 0 and os.path.exists(html),
            (r2.stdout + r2.stderr)[-300:].strip().replace('\n', ' | ') if r2.returncode else f'{os.path.getsize(html) / 1048576:.2f} MB HTML')
    if os.path.exists(html):
        rec = os.path.join(tmp, 'rec', 'src', '00_presentation.js')
        r3 = run(py, os.path.join(h, 'tools', 'extract_presentation.py'), html, '-o', rec)
        same = r3.returncode == 0 and open(rec, 'rb').read() == open(os.path.join(p, 'presentation.js'), 'rb').read()
        rep.add('smoke: extract_presentation recovers the exact presentation source', same)
        r4 = run(py, os.path.join(h, 'tools', 'harness.py'), 'checkpoint', p)
        rep.add('smoke: checkpoint honours HARNESS_CHECKPOINT_DIR', r4.returncode == 0 and os.listdir(os.path.join(tmp, 'ckpt')), (r4.stdout + r4.stderr)[-200:].strip())
    if envj.get('tiers', {}).get('korean'):
        k = os.path.join(tmp, 'projects', 'korean'); os.makedirs(os.path.join(k, 'src'))
        starter = open(os.path.join(h, 'templates', 'starter.js'), encoding='utf-8').read()
        open(os.path.join(k, 'src', '00_presentation.js'), 'w', encoding='utf-8').write(
            starter + "\n/* smoke: Korean glyphs */ var __ko = '시네마틱 하네스 한글 서브셋 검사';\n")
        run(py, os.path.join(h, 'tools', 'harness.py'), 'init', k)
        r5 = run(py, os.path.join(h, 'tools', 'harness.py'), 'build', k)
        info = {}
        try: info = json.load(open(os.path.join(k, 'out', 'presentation.html.assemble.json')))
        except (OSError, ValueError): pass
        kr = info.get('korean') or info.get('kr') or {}
        rep.add('smoke: Korean text builds with the renamed Pretendard subset ("CE Sans KR")',
                r5.returncode == 0 and 'CE Sans KR' in open(os.path.join(k, 'out', 'presentation.html'), encoding='utf-8').read(),
                json.dumps(kr, ensure_ascii=False)[:160] if kr else (r5.stdout + r5.stderr)[-200:])


if __name__ == '__main__':
    main()
