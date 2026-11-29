# START HERE (V2) — internal production process

For the AI that produces a piece. Users do not need to read or paste this file: an installed Skill (`SKILL.md`) or a
one-line prompt with the ZIP attached brings you here.

**Read `SKILL.md` first** (in this folder). It holds the rules, the defaults applied to every request, the creative bar,
the production modes and the delivery standard. They apply whether the harness came as a Skill or as a ZIP.

## 0. Setup

1. Harness root `$H`: the folder with `SKILL.md` and `tools/`. ZIP attached: unzip it into a writable folder first.
   Installed Skill: see `SKILL.md` "Start". If `$H` is read-only and you need background jobs, `cp -r "$H" ~/cdh`.
2. `python3 "$H/tools/env_check.py"`. Tell the user up front what this environment cannot do (no Chromium → no
   engine-rendered frames, automated QA or MP4 here) and continue with what it can.
3. Choose the mode (staged by default; one-stop if asked; revise for changes) and read `references/WORKFLOWS.md` for it.
4. Project folder outside `$H`:
   ```bash
   P=~/cdh-projects/<slug>
   python3 "$H/tools/harness.py" init "$P" --title "<title>"
   ```
   Revise mode: recover the source instead (`references/WORKFLOWS.md` §5) and jump to the stage the change needs.

## 1. Brief — `docs/playbook/01_direction.md` §1

Write `"$P/docs/brief.md"`: claim (one sentence a stranger could repeat), audience, length, on-screen language, aspect,
deliverables (HTML always; MP4, stills, 9:16 if asked), fixed content, design requirements given by the user, the mode.
Level 1 requests: fill it yourself and state the assumptions to the user in a short list.

## 2. Direction — `01_direction.md`, `02_visual_craft.md`

Metaphor from the idea's structure (mapping table, stress test), then **three directions that differ on every axis**
(world, palette, type, light, camera, sound): one-line mood, mapping row, hero-frame description, risk, and which items of
the creative bar (`SKILL.md`) each one commits to. Anti-cliché check.
Gate — staged: present them (template in `references/WORKFLOWS.md` §6) and wait. One-stop: choose, log the reason.
Record: `python3 "$H/tools/harness.py" stage "$P" direction approved --note "..."`, then `checkpoint`.

## 3. Storyboard — `02_visual_craft.md`, `05_2d3d_and_camera.md`

Scene × beat table with durations and holds, continuity map (persistent objects), diversity table, rhythm curve; name
the hook (first 3 s), the setup and payoff of each surprise, the match cuts, the callback.

## 4. Look development — `03_lookdev.md`, `04_exposure_and_materials.md`

Build each scene's hero moment in real scene code (`src/NN_name.js`), then:
```bash
python3 "$H/tools/harness.py" build "$P"
python3 "$H/tools/harness.py" lookdev "$P" --frames "<sceneId>:<beat>:<sec>,..." --size 1920x1080
python3 "$H/tools/qa/metrics.py" "$P/lookdev"
```
Look at the PNGs, score them with the rubric (`09_qa.md`), fix and re-render until they hold. Gate — staged: show the
frames and wait. One-stop: approve yourself against the rubric and log it. Record with `stage ... lookdev approved`.

## 5. Build — `10_production.md`, `docs/ENGINE_API_V2.md` (+ `ENGINE_API_V1.md`), `docs/KITS.md`

Extend the approved look to every beat. Start from `templates/starter.js`; one file per scene plus shared modules and
`99_config.js`; declare kits with `// @kits: ...`; Korean text → `06_type_korean.md`. `harness.py build` after each part.
HTML target ≤ 2 MB, ceiling 5 MB; never degrade the look to save bytes.

## 6. QA and refinement — `09_qa.md`, `08_accessibility.md`, `07_sound.md`

```bash
python3 "$H/tools/harness.py" qa "$P"          # self-test, golden frames, metrics, contact sheet, offline audio
```
Look at `qa/contact.jpg` and the frames; score every scene with the rubric; fix warnings or record them in
`qa/exceptions.json` with a reason; re-render only affected beats and compare with the previous pass. At least two
refinement passes. Long jobs: append `--bg` and poll `status`.

## 7. Export — `10_production.md` (when the deliverables include video or stills)

```bash
python3 "$H/tools/harness.py" export "$P" --size 1920x1080 --fps 30        # MP4 (resumable), 9:16: --size 1080x1920
node "$H/tools/export/export_video.mjs" "$P/out/presentation.html" "$P/stills" --stills "<sceneId>:<beat>:<sec>" --size 3840x2160 --format png
```

## 8. Delivery

Interactive preview (where the product can show HTML) + the standalone `out/presentation.html` file + optional MP4/stills
+ checkpoint ZIP + report (template in `references/WORKFLOWS.md` §7). `python3 "$H/tools/harness.py" stage "$P" deliver done`.

## Checkpoints and resuming

Every `harness.py` command updates `"$P/STATE.json"`; `harness.py status "$P"` says what to run next. Checkpoint at every
gate and after each QA pass (`harness.py checkpoint "$P"`; destination `$HARNESS_CHECKPOINT_DIR`, else
`outputs/checkpoints/` in Claude's sandbox, else next to the project). Sandboxes can reset between turns.

## Environment needs

Node 18+ with Playwright + Chromium (`npm i -g playwright && npx playwright install chromium`, or set `PLAYWRIGHT_PATH`),
Python 3 with `fonttools` and `brotli` (Korean subsetting), optionally `ffmpeg` (MP4). Rebuilding the engine (maintainers
only): `cd build && npm install && sh freeze.sh <version>`.
