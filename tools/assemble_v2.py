#!/usr/bin/env python3
"""Assemble a V2 presentation into one self-contained HTML file.

  python3 tools/assemble_v2.py presentation.js -o out.html [--kits icons,typography] [--glyphs "extra chars"]
                               [--ko auto|subset|full|none] [--allow-missing] [--title T]

- Verifies the frozen engine, font pack and kits against their MANIFEST hashes and inlines them verbatim.
- Kits: from --kits or a `// @kits: a, b` line in the presentation.
- Korean: Pretendard (OFL, Reserved Font Name "Pretendard"). Default `auto` subsets only the glyphs used and renames the
  subset family to "CE Sans KR" as the OFL requires for modified versions; `full` embeds unmodified Pretendard files
  under their own name (larger). Tokens ko, koLight, koMedium, koSemiBold, koBold, ... are added, and the family is
  registered as a per-glyph fallback so every Latin token renders Hangul in Pretendard.
- Glyph check: every character in the presentation's (and kits') string literals must be covered by an embedded font.
- Compatibility check: no import/export/require, no network URLs, no storage APIs; size report against the
  2 MB target and the 5 MB recommended ceiling. Writes <out>.assemble.json.
"""
import argparse, base64, hashlib, io, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RT = os.path.join(ROOT, 'runtime-v2')
KR_FAMILY = 'CE Sans KR'
KR_WEIGHTS = {100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black'}
KR_TOKENS = {100: 'koThin', 200: 'koExtraLight', 300: 'koLight', 400: 'ko', 500: 'koMedium', 600: 'koSemiBold', 700: 'koBold', 800: 'koExtraBold', 900: 'koBlack'}

def sha(b): return hashlib.sha256(b).hexdigest()

def js_strings(src):
    """Contents of string and template literals (static parts), skipping comments and regex-free code."""
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c == '/' and i + 1 < n and src[i + 1] == '/':
            j = src.find('\n', i); i = n if j < 0 else j; continue
        if c == '/' and i + 1 < n and src[i + 1] == '*':
            j = src.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c in '"\'`':
            q, j, buf = c, i + 1, []
            while j < n and src[j] != q:
                if src[j] == '\\' and j + 1 < n:
                    nx = src[j + 1]
                    if nx == 'u' and src[j + 2:j + 3] == '{':
                        k = src.find('}', j); buf.append(chr(int(src[j + 3:k], 16))); j = k + 1; continue
                    if nx == 'u':
                        try: buf.append(chr(int(src[j + 2:j + 6], 16))); j += 6; continue
                        except ValueError: pass
                    if nx == 'n': buf.append('\n')
                    else: buf.append(nx)
                    j += 2; continue
                if q == '`' and src[j] == '$' and j + 1 < n and src[j + 1] == '{':
                    depth, j = 1, j + 2
                    while j < n and depth:
                        depth += {'{': 1, '}': -1}.get(src[j], 0); j += 1
                    continue
                buf.append(src[j]); j += 1
            out.append(''.join(buf)); i = j + 1; continue
        i += 1
    return out

CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
VSPLIT = {9: 8, 10: 8, 11: 8, 14: 13, 15: 13, 16: 13, 19: 18}          # compound vowel index -> first vowel
TSPLIT = {3: 1, 5: 4, 6: 4, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8, 14: 8, 15: 8, 18: 17}   # compound final -> first final
def ime_intermediates(ch):
    k = ord(ch) - 0xAC00; l, v, t = k // 588, (k % 588) // 28, k % 28
    syl = lambda l, v, t=0: chr(0xAC00 + (l * 21 + v) * 28 + t)
    out = CHO[l] + syl(l, VSPLIT.get(v, v)) + syl(l, v)
    if t: out += syl(l, v, TSPLIT.get(t, t))
    return out

def cmap_of(data):
    from fontTools.ttLib import TTFont
    f = TTFont(io.BytesIO(data)); return set(f.getBestCmap().keys())

def subset_kr(path, chars, family):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    font = TTFont(path)
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']; opts.notdef_outline = True
    sub = subset.Subsetter(opts); sub.populate(unicodes=[ord(c) for c in chars]); sub.subset(font)
    for rec in font['name'].names:   # OFL: a Modified Version may not use the Reserved Font Name "Pretendard"
        try:
            t = rec.toUnicode()
            if 'Pretendard' in t: rec.string = t.replace('Pretendard', family)
        except Exception: pass
    buf = io.BytesIO(); font.flavor = 'woff2'; font.save(buf); return buf.getvalue()

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('presentation'); ap.add_argument('-o', '--out', required=True)
    ap.add_argument('--kits', default=None); ap.add_argument('--glyphs', default='')
    ap.add_argument('--ko', default='auto', choices=['auto', 'subset', 'full', 'none'])
    ap.add_argument('--ko-weights', default=None, help='e.g. 400,700 (default: weights of the tokens the presentation uses)')
    ap.add_argument('--allow-missing', action='store_true'); ap.add_argument('--title', default=None)
    a = ap.parse_args()
    rep = {'errors': [], 'warnings': []}
    man = json.load(open(os.path.join(RT, 'MANIFEST.json')))
    eng = open(os.path.join(RT, man['files']['engine']['file']), 'rb').read()
    if sha(eng) != man['files']['engine']['sha256']: sys.exit('engine hash mismatch: runtime-v2 was modified')
    fonts_js = open(os.path.join(RT, man['files']['fonts']['file']), 'rb').read()
    if sha(fonts_js) != man['files']['fonts']['sha256']: sys.exit('font pack hash mismatch')
    tpl = open(os.path.join(RT, man['files']['template']['file']), encoding='utf-8').read()
    if sha(tpl.encode()) != man['files']['template']['sha256']: sys.exit('template hash mismatch')
    pres = open(a.presentation, encoding='utf-8').read()
    # kits
    kits = [k.strip() for k in (a.kits.split(',') if a.kits else (re.search(r'//\s*@kits:\s*(.+)', pres) or [None, ''])[1].split(',')) if k.strip()]
    kman = json.load(open(os.path.join(ROOT, 'kits', 'MANIFEST.json'))) if kits else {'kits': {}}
    kit_src = []
    for k in kits:
        if k not in kman['kits']: sys.exit(f'unknown kit "{k}". Available: {", ".join(kman["kits"])}')
        b = open(os.path.join(ROOT, 'kits', kman['kits'][k]['file']), 'rb').read()
        if sha(b) != kman['kits'][k]['sha256']: sys.exit(f'kit "{k}" hash mismatch')
        kit_src.append(b.decode())
    # compatibility lint
    for label, code in [('presentation', pres)] + [(f'kit:{k}', s) for k, s in zip(kits, kit_src)]:
        for pat, msg in [(r'^\s*import\s', 'import statement'), (r'^\s*export\s', 'export statement'), (r'\brequire\s*\(', 'require()'),
                         (r'https?://', 'network URL'), (r'\b(localStorage|sessionStorage|indexedDB)\b', 'browser storage API'), (r'document\.cookie', 'cookies')]:
            for m in re.finditer(pat, code, re.M):
                line = code.count('\n', 0, m.start()) + 1
                (rep['errors'] if label == 'presentation' and msg != 'network URL' or msg in ('import statement', 'export statement', 'require()') else rep['warnings']).append(f'{label}:{line}: {msg}')
    if 'window.CinematicPresentation' not in pres: rep['errors'].append('presentation must set window.CinematicPresentation')
    # glyphs
    # glyph requirements: the presentation's string literals (+ --glyphs). Kit sources are not scanned (their tables
    # are data, e.g. the icon kit's symbol map); a kit declares glyphs it renders with a `// @glyphs: ...` line.
    text = ''.join(js_strings(pres)) + a.glyphs + ''.join(m for s in kit_src for m in re.findall(r'//\s*@glyphs:\s*(.+)', s))
    drawn = set(''.join(re.findall(r'//\s*@drawn-glyphs:\s*(.+)', pres)).replace(' ', ''))   # drawn as vector icons, not text
    if 'typography' in kits:   # Hangul IME-style typing shows intermediate syllables and lone initial consonants
        text += ''.join(ime_intermediates(c) for c in set(text) if 0xAC00 <= ord(c) <= 0xD7A3)
    chars = sorted(set(ch for ch in text if ord(ch) >= 0x20 and ch not in '\u200b\ufeff' and ch not in drawn))
    hangul = [c for c in chars if 0xAC00 <= ord(c) <= 0xD7A3 or 0x1100 <= ord(c) <= 0x11FF or 0x3130 <= ord(c) <= 0x318F]
    fsrc = fonts_js.decode(); fonts_obj = json.loads(fsrc[fsrc.rindex('window.CinematicFonts =') + len('window.CinematicFonts ='):].strip().rstrip(';'))
    covered = set()
    for f in fonts_obj['files']:
        covered |= cmap_of(base64.b64decode(f['url'].split(',', 1)[1]))
    extra_js, kr_info = '', None
    use_ko = a.ko in ('subset', 'full') or (a.ko == 'auto' and hangul)
    if use_ko:
        if a.ko_weights: weights = sorted({int(w) for w in a.ko_weights.split(',')})
        else:
            used = set(re.findall(r"""['"]((?:sans|serif|mono|arial|ko|system|default)[A-Za-z]*)['"]""", pres))
            tab = {**fonts_obj['table'], **{v: {'weight': k} for k, v in KR_TOKENS.items()}}
            weights = sorted({min(KR_WEIGHTS, key=lambda w: abs(w - int(str(tab[t]['weight']).replace('normal', '400').replace('bold', '700')))) for t in used if t in tab} or {400, 700})
        files, table = [], {}
        base = (set(chr(c) for c in range(0x20, 0x7f)) | set(chars)) if a.ko != 'full' else None
        for w in weights:
            src = os.path.join(ROOT, 'fonts', 'pretendard', f'Pretendard-{KR_WEIGHTS[w]}.woff2')
            if a.ko == 'full': data, fam = open(src, 'rb').read(), 'Pretendard'
            else: data, fam = subset_kr(src, base, KR_FAMILY), KR_FAMILY
            covered |= cmap_of(data)
            files.append({'family': fam, 'url': 'data:font/woff2;base64,' + base64.b64encode(data).decode(), 'descriptors': {'weight': str(w)}})
            table[KR_TOKENS[w]] = {'family': fam, 'weight': w}
        fam = 'Pretendard' if a.ko == 'full' else KR_FAMILY
        extra_js = ('\n/* V2 Korean: Pretendard (SIL OFL 1.1, Copyright (c) 2021 Kil Hyung-jin, Reserved Font Name "Pretendard"). '
                    + ('Unmodified files.' if a.ko == 'full' else f'Subset of the glyphs used, renamed "{KR_FAMILY}" as the OFL requires for Modified Versions.') + ' */\n'
                    + f'window.CinematicFonts.files = window.CinematicFonts.files.concat({json.dumps(files)});\n'
                    + f'Object.assign(window.CinematicFonts.table, {json.dumps(table)});\n'
                    + f'window.CinematicFonts.fallback = {json.dumps([fam])};\n')
        kr_info = {'mode': a.ko, 'family': fam, 'weights': weights, 'bytes': sum(len(f['url']) for f in files), 'hangul_glyphs': len(hangul), 'tokens': list(table)}
    missing = [c for c in chars if ord(c) not in covered and c not in '\t\n\r']
    rep['glyphs'] = {'distinct': len(chars), 'hangul': len(hangul), 'missing': missing}
    if missing:
        msg = 'glyphs not covered by any embedded font: ' + ' '.join(f'{c}(U+{ord(c):04X})' for c in missing[:40]) + ' — draw them as paths (kits/icons) or embed a font that has them'
        (rep['warnings'] if a.allow_missing else rep['errors']).append(msg)
    if rep['errors']:
        print(json.dumps(rep, ensure_ascii=False, indent=1)); sys.exit('assembly failed: ' + '; '.join(rep['errors'][:5]))
    title = a.title or (re.search(r"title:\s*['\"]([^'\"]+)['\"]", pres) or [None, 'Presentation'])[1]
    fonts_all = fonts_js.decode() + extra_js
    html = (tpl.replace('@@TITLE@@', re.sub(r'[<>&]', '', title)).replace('@@VERSION@@', man['version'])
               .replace('/*@@ENGINE@@*/', eng.decode()).replace('/*@@FONTS@@*/', fonts_all)
               .replace('/*@@KITS@@*/', '\n'.join(kit_src) or '/* no kits */').replace('/*@@PRESENTATION@@*/', pres))
    out = html.encode()
    open(a.out, 'wb').write(out)
    size = len(out)
    rep.update({'out': a.out, 'bytes': size, 'budget': 'ok (<= 2 MB target)' if size <= 2 * 1024 * 1024 else ('over target, within 5 MB recommended ceiling' if size <= 5 * 1024 * 1024 else 'over the 5 MB recommended ceiling: verify in the real runtime'),
                'parts': {'engine': len(eng), 'fonts': len(fonts_all.encode()), 'kits': sum(len(s.encode()) for s in kit_src), 'presentation': len(pres.encode())},
                'kits': kits, 'korean': kr_info, 'engine_sha256': sha(eng), 'engine_verbatim': out.count(eng) == 1, 'html_sha256': sha(out), 'engine_version': man['version']})
    if size > 2 * 1024 * 1024: rep['warnings'].append(f'HTML is {size / 1048576:.2f} MB (target 2 MB, recommended ceiling 5 MB)')
    json.dump(rep, open(a.out + '.assemble.json', 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: rep[k] for k in ('bytes', 'budget', 'parts', 'kits', 'korean', 'glyphs', 'warnings', 'engine_verbatim')}, ensure_ascii=False))

if __name__ == '__main__': main()
