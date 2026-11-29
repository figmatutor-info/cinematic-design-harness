# 06 · Type (Korean and mixed scripts)

- **Fonts:** Latin families stay Inter / Fraunces / IBM Plex Mono. Korean is **Pretendard** (SIL OFL 1.1). The assembler
  subsets only the glyphs the presentation uses. Pretendard has the Reserved Font Name "Pretendard", so the subset is
  renamed **"CE Sans KR"** (a Modified Version may not use the reserved name); `--ko full` embeds the unmodified files
  under their own name (≈ 750 KB per weight). License: `fonts/LICENSES/Pretendard-OFL.txt`.
- **Tokens:** `ko`, `koThin`, `koExtraLight`, `koLight`, `koMedium`, `koSemiBold`, `koBold`, `koExtraBold`, `koBlack`
  (only the weights used are embedded). Every Latin token falls back to the Korean family per glyph, so mixed lines
  ("Inter 본문에 한글") render without extra work.
- **Glyph check:** assembly fails when a character in the presentation's strings has no embedded glyph. Symbols such as
  ✦ ⚡ ✔ are drawn with `E.kits.icons` (`richText` replaces them inline); declare such characters with
  `// @drawn-glyphs: ✦` so the check skips them.
- **Line breaking:** `maxWidth` wraps at spaces, i.e. by 어절 (keep-all). A single word longer than the width overflows;
  shorten it or reduce size (`E.kits.typography.fitSize`).
- **Rhythm:** body leading 1.4–1.6; display tracking −0.01 to −0.02 em, body 0 (Latin habits of strong negative tracking
  look cramped in Hangul); numbers in the Latin face are fine.
- **Animation:** reveals by glyph animate syllables; `E.kits.typography.hangul.typed(text, p)` shows IME-style
  composition (ㅎ → 하 → 한); the assembler adds the intermediate syllables to the subset automatically.
- **Language of on-screen text** follows the brief; provide the other language in the report when useful.
