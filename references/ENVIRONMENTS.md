# Environments

The harness needs code execution. What it can do depends on what the environment provides; run
`python3 "$H/tools/env_check.py"` first and act on the result.

## Capability tiers

| Tier | Needs | Enables | Without it |
|---|---|---|---|
| build | Python 3.8+, Node 18+ | `harness.py build` (syntax check + assembly) | Python only: run `tools/assemble_v2.py` directly |
| korean | `fonttools`, `brotli` (Python) | Pretendard subsetting for Hangul | avoid Hangul, or install them |
| render | Playwright + Chromium (Node) | `lookdev`, `qa`, `export`, `tools/qa/*.mjs` | no engine-rendered frames, no automated QA, no MP4: say so; deliver HTML with QA "not run" |
| visual metrics | Pillow, NumPy | `tools/qa/metrics.py`, `contact.py`, `compare.py` | review frames by eye only |
| mp4 | ffmpeg | MP4 encoding | frames + `audio.wav` + `encode.sh` are kept |

Install only when the environment allows network access and the user's setup permits it:
`pip install fonttools brotli pillow numpy` · `npm i -g playwright && npx playwright install chromium` (or point
`PLAYWRIGHT_PATH` at an existing install) · ffmpeg from the system package manager.

## Per product

**ZIP attached instead of an installed Skill.** Unzip it into a writable folder; that folder is `$H`. Read `SKILL.md`,
then `START_HERE_V2.md`; everything else is identical to Skill mode.

**claude.ai / Claude desktop chat (uploaded skill).** The skill folder is copied into the code-execution sandbox. Treat
it as read-only: copy it to a writable folder if you need `--bg`. Network access and pre-installed packages depend on
the user's and organisation's settings, so check rather than assume. Deliver files through `/mnt/user-data/outputs/`;
`harness.py checkpoint` writes to `/mnt/user-data/outputs/checkpoints/` there automatically. Sandboxes can reset
between turns: checkpoint at every gate and resume with `status`.

**Interactive preview and Artifacts.** The assembled HTML is built for the Artifacts runtime: one file, no network
requests, no storage APIs, fonts embedded. Where the product can show HTML (an HTML artifact or a file preview), show the
file unchanged as the interactive preview, and deliver the same file for download. Typical sizes are 1.3–1.6 MB. The
real Artifacts runtime behaviour of V2 output has not been fully verified (see `docs/STATUS.md`); report what you saw.
In Claude Code, give the file path and how to open it (`open out/presentation.html` on macOS).

**Claude Code / Cowork.** Install the skill folder at `~/.claude/skills/cinematic-design-harness/` (or a project's
`.claude/skills/`). `${CLAUDE_SKILL_DIR}` resolves to it. Projects can live in the user's repository or a work folder.
Checkpoints go to `$HARNESS_CHECKPOINT_DIR` if set, otherwise next to the project (`<project>/../checkpoints`).

**Claude API (Skills).** Code execution containers have no network access and only pre-installed packages; the render
tier may be unavailable. Build the HTML and report the missing tiers.

## Paths and state

- `$H` (harness root) contains `runtime-v2/`, `kits/`, `fonts/`, `tools/`, `docs/`, `templates/`. Tools locate it from
  their own path; the working directory does not matter.
- Every project command updates `<project>/STATE.json` (`next` says what to run). Do not put projects inside `$H`.
- Background jobs: `tools/bg.sh` writes `.jobs/` inside `$H`; never `pkill -f` a pattern that matches your own shell.
