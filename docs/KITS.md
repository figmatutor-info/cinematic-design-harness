# KITS (optional, engine 2.x)

Kits are reusable **functions**, not looks or scenes: they take the theme/colours/type from the presentation. Each file
sets `window.CinematicKitDefs[name] = function (E) { return api; }`; the assembler verifies its hash
(`kits/MANIFEST.json`) and inlines only the kits a presentation asks for (`// @kits: a, b`).

| Kit | Gives | Typical use |
|---|---|---|
| `icons` | `draw(g, name, x, y, size, { color, weight, fill })`, `richText(g, text, x, y, { font, size, color, iconColor })`, `symbol(ch)`, `names`, `define(name, fn)` | symbols the fonts lack (→ ✓ ★ ✦ …), UI glyphs |
| `typography` | `glyphFn(p, setter, { by, order, spread, ease })`, `local`, `order`; effects `wave`, `jitter`, `scatter`, `track`, `split`, `cascade`, `squash`, `blurIn`; text states `retype(from, to, p)`, `scramble(target, p)`, `typewriter`, `counter`; `fitSize(text, font, maxWidth)`; `hangul.{typed, typingFrames, decompose, compose}` | kinetic type, edits on screen, Korean IME-style typing |
| `geometry` | `panel(w, h, { radius, depth, bevel })` (UV 0..1 on the face), `roundedBox`, `roundedRectShape`, `poisson`, `ring`, `grid`, `phyllotaxis`, `edges`, `jitter`, `bounds` | props that read as made objects; placing many things; guard obstacles |
| `camera` | shots → E.CameraTrack definitions: `dolly`, `push`, `orbit`, `crane`, `topDown`, `dollyZoom`, `sequence`; `frameDistance`, `mm`, `fov`, `EYE`, `WALK` | motivated moves without hand-tuning keys |
| `dataviz` | `format(n, { style: 'short' | 'ko' | 'percent' })`, `counter`, `partialPath`, `drawLineProgress`, `treemap`, `waffle`, `stack`, `pie`, `drawDonut`, `drawBars`, `beeswarm`, `scale`, `ticks` | charts that draw on, Korean number units (만/억/조) |
| `ui` | `theme(tokens)` and components: `card`, `button`, `input`, `toggle`, `checkbox`, `avatar`, `badge`, `progress`, `skeleton`, `textLines`, `list`, `tabs`, `navBar`, `windowFrame`, `phoneFrame`, `cursor`, `text`, `roundRect`, `font` | scenes that show software; the theme carries the look |
| `sound` | `tone(freq, { voice })`, `scaleHits(prefix, { key, scale, voice, count })`, `ladder(prefix, i)`, `padEntry`, `padBed(sceneId, { key, chord, levels, open })`, `voices`, `defineVoice` | pitched UI sounds and beds in the presentation's key |

## Why Typography and Geometry kits (decision record)
- **Typography:** V1's craft gap analysis put "type as a character" first, and the engine's TextBlock offers per-glyph
  modifiers but no reusable behaviours; every project re-wrote retype/scramble/stagger logic. Korean adds IME-style
  composition, which needs Hangul decomposition. These are behaviours (no style), so they belong in a kit, not the core.
- **Geometry:** "placeholder props" was a recurring failure pattern; rounded/bevelled panels with clean UVs, organic
  jitter and even placement (Poisson, phyllotaxis) are needed by most 3D scenes and are pure geometry (no look).
Both stay outside the core so the frozen engine does not grow for features a presentation may not use.

## Glyphs
Kits do not add glyph requirements by scanning their source; a kit declares glyphs it renders with `// @glyphs: ...`.
When `typography` is loaded, the assembler adds the intermediate syllables Hangul typing shows.
