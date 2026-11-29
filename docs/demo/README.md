# Demo: "From Ink to Intelligence" (look development)

A 60–90 s English piece in progress, made with this harness to test it on a real brief. Direction A, "The Third Matrix":
*intelligence is not a rupture in visual communication; it is the same idea cast in a new material.* The object system
runs punch (intention) → matrix (medium) → sort / pixel / token (unit) → forme / raster / field.

Every frame below was **rendered by the engine** (`harness.py lookdev`, 1920×1080, headless Chromium with software
WebGL) from the presentation source in [`examples/from-ink-to-intelligence`](../../examples/from-ink-to-intelligence/README.md).
They are look-development frames, not a finished piece: the full 82-second build, QA and refinement stages were not run.

| | |
|---|---|
| ![Punch macro](hero_01_punch_macro.jpg) **1 · Punch.** A hardened-steel punch for lowercase *a*, cut in reverse, strip-lit on a black void. | ![Cursor becomes steel](hero_02_cursor_becomes_steel.jpg) **2 · Cursor becomes steel.** The opening's text cursor turns into the punch shank. |
| ![Matrix](hero_03_matrix.jpg) **3 · Matrix.** The punch struck once into copper. "Cut once." | ![Cast plate](hero_04_cast_plate.jpg) **4 · Cast.** The hand mould drawn as a copperplate section; sorts multiply. "Cast a million times." |
| ![Physical type](hero_05_physical_type.jpg) **5 · Line.** Twelve sorts set in reverse spell *Intelligence*. "Every word, built from pieces." | ![Forme to light](hero_06_forme_to_light.jpg) **6 · Forme to light.** The forme becomes a subpixel raster. "Then the pieces became light." |

## Files attached to the release (not stored in the repository)

| File | What | How it is made |
|---|---|---|
| `demo-opening-prototype.html` | the playable ~9 s opening (cursor → punch → strike → matrix), one self-contained HTML | built from the example source by the release workflow (`build_release.py --demos`) |
| `demo-lookdev-worlds.html` | the five look-development worlds in one playable HTML | same |
| `demo-opening-prototype-1080p.mp4` | 1080p30 recording of the opening | `harness.py export`, uploaded by hand |
| `demo-lookdev-worlds-1080p.mp4` | 1080p30 recording of the five worlds (≈ 42 s) | `harness.py export`, uploaded by hand |

The two HTML files are byte-identical to the look-development deliverables they were first made as: building the
example from the repository reproduces them exactly. Download a demo HTML and open it in a browser (← / → or click).

## Rebuild

See [`examples/from-ink-to-intelligence/README.md`](../../examples/from-ink-to-intelligence/README.md).
