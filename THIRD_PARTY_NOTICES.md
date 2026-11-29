# Third-party notices

The harness (engine source, tools, documentation, templates, kits) is MIT-licensed (see `LICENSE`). This file lists the
third-party components that are **redistributed** in this repository or its release archives, and the tools it only
**uses** at run time. Full license texts are in `LICENSES/`, `fonts/LICENSES/` and `examples/*/licenses/`.

## Redistributed components

| Component | Version | License | Where | Modified? |
|---|---|---|---|---|
| three.js | r187 (npm `three` 0.187.0) | MIT | bundled inside `runtime-v1/cinematic-engine.js` and `runtime-v2/cinematic-engine.js`; the MIT notice is kept at the top of each bundle; text in `LICENSES/three.js-MIT.txt` | bundled (minified by esbuild), not altered |
| Inter | 4.001 | SIL OFL 1.1 | `runtime-v1/` and `runtime-v2/cinematic-fonts.js` (base64 WOFF2: 300, 400, 400 italic, 600, 800) | no — latin subset files as published by Google Fonts / Fontsource 5.3.0 |
| Fraunces | 1.000 | SIL OFL 1.1 | same font pack (300, 300 italic, 400, 400 italic, 600, 900) | no — latin subsets, Fontsource 5.3.0 |
| IBM Plex Mono | 2.3 | SIL OFL 1.1 | same font pack (400, 500) | no — latin subsets, Fontsource 5.3.0 |
| Arimo | 1.341 | SIL OFL 1.1 | same font pack (400, 700) | no — latin subsets, Fontsource 5.3.0 |
| Pretendard | 1.3.9 | SIL OFL 1.1, Reserved Font Name "Pretendard" | `fonts/pretendard/*.woff2` (9 weights) | no — files as published in npm `pretendard@1.3.9` (`dist/web/static/woff2/`) |
| EB Garamond | Fontsource 5.3.0 latin subset | SIL OFL 1.1 | `examples/from-ink-to-intelligence/src/01_assets.js` (base64 WOFF2 and glyph outlines flattened to polylines for the demo) | outlines derived for rendering inside the demo document |
| JetBrains Mono | Fontsource 5.3.0 latin subset | SIL OFL 1.1 | same file (base64 WOFF2) | no |

### How the fonts were checked for this release

- Each of the 15 WOFF2 files embedded in `runtime-v2/cinematic-fonts.js` (identical to `runtime-v1/cinematic-fonts.js`)
  was decoded and compared byte-for-byte (SHA-256) with the latin subset files in the npm packages
  `@fontsource/inter`, `@fontsource/fraunces`, `@fontsource/ibm-plex-mono` and `@fontsource/arimo` version 5.3.0:
  all 15 match. The license texts in `LICENSES/` are the ones shipped in those packages.
- The 9 Pretendard files in `fonts/pretendard/` match the files in npm `pretendard@1.3.9` byte-for-byte.

### Reserved Font Names

- **Pretendard** declares the Reserved Font Name "Pretendard". When `tools/assemble_v2.py` subsets it (default
  `--ko auto` / `subset`), the subset is a Modified Version, so every name-table record containing "Pretendard" is
  renamed to **"CE Sans KR"** before embedding. `--ko full` embeds the unmodified files under their original name.
- **IBM Plex** fonts are published upstream with the Reserved Font Name "Plex". The files here are the unmodified
  subsets distributed by Google Fonts / Fontsource; the harness does not modify or rename them. If you modify these files
  (for example re-subset them), you must rename them as the OFL requires.
- Inter, Fraunces and Arimo declare no Reserved Font Name in the license texts shipped with these files.

### Fonts inside generated presentations

An HTML file produced by the harness embeds the font files it uses (the font pack above and, for Korean text, a
"CE Sans KR" subset or the unmodified Pretendard files). The SIL OFL permits embedding fonts in documents; the assembler
writes the copyright and license notice for the Korean font into the generated file. Keep `LICENSES/` and
`fonts/LICENSES/` with any redistribution of the harness itself.

## Tools used but not redistributed

These are installed by the user (or present in the environment) and are not included in the release archives.

| Tool | License | Used for |
|---|---|---|
| Node.js | MIT | syntax check, QA and export scripts |
| Playwright + Chromium | Apache-2.0 / BSD-style (Chromium) | headless rendering for lookdev, QA, export |
| fontTools, brotli (Python) | MIT | Korean subsetting, WOFF2 |
| Pillow, NumPy (Python) | HPND / BSD-3-Clause | frame metrics, contact sheets |
| ffmpeg | LGPL-2.1+ / GPL (build-dependent) | MP4 encoding, called as an external program |
| esbuild 0.25.4 (maintainers only) | MIT | rebuilding the engine from `engine-src/` (`build/`) |

## Not included

- No third-party reference presentation (its code, images, audio or text) is included in the repository or the release
  archives. The engine and method were inspired by [The Last Boring Slide](https://claude.ai/artifact/Cy2d8Vn63CnzCtonA1LSah), a hand-crafted WebGL
  presentation analysed as the quality benchmark and implemented independently (cited in `README.md`, `README.ko.md`
  and `docs/CINEMATIC_PLAYBOOK_V1.md` §0); it is cited, not bundled.
- No audio samples: all sound is synthesized at run time by the engine.
- No icon sets: `kits/icons.js` draws its icons from its own geometry.
