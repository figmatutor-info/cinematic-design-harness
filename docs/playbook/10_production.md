# 10 · Production: harness, checkpoints, size, export

## Project driver
```
python3 tools/harness.py init <project> --title "..."     # src/00_presentation.js from templates/starter.js, STATE.json
python3 tools/harness.py build <project>                   # src/*.js sorted -> presentation.js -> node --check -> out/presentation.html
python3 tools/harness.py lookdev <project> --frames "scene:beat:time,..."
python3 tools/harness.py qa <project>                      # T + V + A, writes qa/ and STATE.json
python3 tools/harness.py export <project> --size 1920x1080 --fps 30
python3 tools/harness.py stage <project> lookdev approved --note "user approved hero frames"
python3 tools/harness.py checkpoint <project>              # zip to $HARNESS_CHECKPOINT_DIR, else outputs/checkpoints/ in Claude's sandbox, else ./checkpoints
python3 tools/harness.py status <project>                  # where am I, what next
```
Long commands: append `--bg` (runs through `tools/bg.sh` with a pid file) and poll `status`. Never `pkill -f` a pattern
that also matches your own shell command.

## Surviving tool-call limits and lost sessions
- `STATE.json` is updated by every command; `next` says what to run. Checkpoint at every gate (direction, lookdev,
  first build, each QA pass) — sandboxes can reset between turns, and background processes can die between turns.
- Split the presentation into `src/NN_name.js` parts (one per scene + shared modules); edit parts, rebuild.
- Long jobs are resumable: `export_video.mjs` keeps finished frames and fast-forwards; golden/QA runs are minutes.

## Less code, more design
Use kits for structure (UI, charts, icons, kinetic type, shapes, shots, pitched sound) and spend the code budget on the
bespoke parts. A V1 benchmark spent 32% of its 132 KB on hand-drawn UI mock-ups: that is what `E.kits.ui` replaces.

## Size and performance
HTML target ≤ 2 MB, recommended ceiling 5 MB (exceed only after checking the real runtime; never degrade the look to fit).
The assembler reports engine / fonts / kits / presentation bytes. Fonts are the lever: only used glyphs are embedded.
Software rendering in the sandbox is many times slower than a GPU (3D frames ~1–6 s at 960–1920 px); the quality governor
lowers resolution live on slow machines.

## Video and frames (optional; the HTML stays the deliverable)
`node tools/export/export_video.mjs page.html outDir --size 1920x1080 --fps 30` → `frames/`, `audio.wav`, `video.mp4`.
Frame-accurate: picture and sound are stepped at the same internal rate from the same autoplay. Resume by re-running.
9:16: `--size 1080x1920` (design the layout for it: content inside `view.x0..x1`). Stills for posters/lookdev:
`--stills "scene:beat:time,..." --size 3840x2160 --format png`. Without ffmpeg: frames + audio.wav + `encode.sh` are kept.
