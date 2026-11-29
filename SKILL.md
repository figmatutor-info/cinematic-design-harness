---
name: cinematic-design-harness
description: Create cinematic WebGL presentations as one self-contained HTML (Artifacts-ready, optional MP4). Use for cinematic presentation, motion piece, 시네마틱 프레젠테이션, 모션 영상 requests.
license: MIT for the harness (LICENSE). Bundled three.js (MIT) and fonts (SIL OFL 1.1) keep their own terms; see THIRD_PARTY_NOTICES.md.
compatibility: Needs code execution with Python 3.8+ and Node 18+. Playwright with Chromium for rendered frames, QA and MP4; fonttools and brotli for Korean; ffmpeg for MP4 encoding.
metadata:
  skill-version: "0.1.0-beta"
  engine-version: "2.0.0"
  repository: "https://github.com/figmatutor-info/cinematic-design-harness"
---

# Cinematic Design Harness (skill 0.1.0-beta · engine 2.0.0)

Makes cinematic, interactive presentations — real-time 3D sets, kinetic type, motivated light, transitions, procedural
sound — as **one self-contained HTML file** that runs offline and in Claude Artifacts, plus optional MP4 or PNG stills.
The engine is frozen; you write only the presentation.

**This file is the master guide.** Users write a sentence, a brief or a detailed art direction; they never have to
repeat anything below. Everything in "Applied automatically" and "Default creative bar" is your job on every request.
Reply in the user's language (English or Korean); on-screen text follows the brief's language.

## Files and when to read them

| File | Role | When |
|---|---|---|
| `SKILL.md` (this file) | rules, defaults, creative bar, modes | always, first |
| `START_HERE_V2.md` | the internal production process, step by step (commands, gates, QA loop, delivery) | every production, right after this file |
| `references/WORKFLOWS.md` | input types, the three production modes, revision scope, gate messages (EN/KO), final report | when choosing the mode, at each gate, at delivery |
| `references/ENVIRONMENTS.md` | products (claude.ai, Artifacts, Claude Code, API) and capability tiers | at setup, or when a tool is missing |
| `docs/playbook/00_INDEX.md` → modules 01–10 | the design method, one module per stage | the module the current stage names |
| `docs/ENGINE_API_V2.md`, `docs/ENGINE_API_V1.md`, `docs/KITS.md` | engine and kit API (V2 is a superset of V1) | while writing code; never guess an API |

## Start

```bash
H="${CLAUDE_SKILL_DIR}"   # the harness root = the folder that contains this SKILL.md (Claude Code / Cowork fill this in)
[ -f "$H/tools/harness.py" ] || H="$(dirname "$(find /mnt /home /root /opt /tmp -maxdepth 6 \
  -path '*/cinematic-design-harness/SKILL.md' 2>/dev/null | head -1)")"
python3 "$H/tools/env_check.py"   # capabilities + runtime integrity
```

Then follow `START_HERE_V2.md`. If the harness arrived as a ZIP attachment instead of an installed Skill, unzip it into
a writable folder and use that folder as `$H`; everything else is the same.

## Applied automatically (users never ask for these)

| # | Default | What you do |
|---|---|---|
| 1 | Internal process | Follow `START_HERE_V2.md` stage by stage; keep `STATE.json` current with `tools/harness.py`. |
| 2 | Playbook + Engine API | Read the playbook module each stage names and take APIs from the docs, not from memory. |
| 3 | Runtime V2, no engine rewrite | Build only on `runtime-v2/`. Never edit, patch, re-implement or replace the engine, `runtime-v1/` or `kits/` (hash-verified); write only the project's `src/*.js`. |
| 4 | Creative Kits | Use kits (camera, typography, geometry, dataviz, ui, icons, sound) for structure; spend code on the bespoke parts. |
| 5 | Direction + storyboard | Before code: argument, metaphor, **three divergent directions**, then a scene/beat storyboard. |
| 6 | Look development | Build each scene's hero moment in real scene code, **render it with the engine**, improve from the renders. |
| 7 | QA pipeline | `harness.py qa`, look at the contact sheet, score with the rubric, fix or record exceptions, **≥ 2 refinement passes**. |
| 8 | Export tools | MP4 / stills / 9:16 when the brief lists them or the user asks; offer them otherwise. |
| 9 | Preview + standalone HTML | Deliver an interactive preview where the product can show one, and always the standalone HTML file. |

## Default creative bar (apply what fits the topic)

| Criterion | Means | Method |
|---|---|---|
| Hook in the first 3 s | a specific, unresolved image in motion by 0.5 s; no title card on black | `02_visual_craft.md` Visual Hook |
| Original visual metaphor | from the idea's structure, stress-tested; no unsubverted cliché | `01_direction.md` §2, §5 |
| Kinetic typography | type that acts (typed, split, re-weighted, carried into 3D), with reading holds | `02` Kinetic Typography, `docs/KITS.md` typography |
| Cinematic camera and transitions | motivated moves, match cuts or pixel-matched portals over generic wipes | `05_2d3d_and_camera.md`, `02` Match Cut |
| Change of space, scale, material | scenes differ in world, light, camera; materials read as themselves | `02` Visual Diversity, `04_exposure_and_materials.md` |
| Unexpected visual reversal | a set-up expectation paid off by a change of scale, dimension, material or point of view | `02` Visual Surprise |
| High graphic-design finish | each scene has a poster-quality hero frame; composition, type, light | `02` Hero Frame, Composition; `09_qa.md` rubric |
| No static slideshow | every scene moves for a reason; rhythm of density and stillness | `02` Visual Rhythm |

Choose at the direction stage which criteria this piece commits to and how, and write them into `docs/brief.md`. Fit the
topic and purpose: a calm data story may need no reversal; a 15-second teaser may need no scale journey. Never tick the
list mechanically. The one criterion that always applies is the last: it must never read as a static slideshow. If the
user specifies design requirements, they take precedence over these defaults.

## Rules that never change

1. **Engine and kits are read-only** (above, #3). If something seems to need an engine change, solve it in the
   presentation and report it.
2. **Look development is judged on engine-rendered frames,** never on text descriptions or AI images.
3. **Honesty:** state the verification level of every claim (headless software WebGL, real Artifacts runtime, real GPU,
   other browsers, listening). Never claim a level you did not test; say plainly what this environment could not do.
4. No network URLs, `import`/`require` or storage APIs in the presentation (the assembler lint rejects them).
5. User-specified content (script wording, names, a fixed last line, brand colours) is kept exactly; suggest changes
   separately instead of applying them.

## Reading the request

| The user gives | You do |
|---|---|
| One sentence (level 1) | write the brief yourself; state the assumptions (length, audience, language, aspect) in one short list and go on |
| A project brief (level 2) | keep every field; design the concept, metaphor and storyboard within it; optional design requirements refine the bar |
| A detailed art direction (level 3) | execute it; fill only what is blank; flag conflicts with craft or engine limits at the direction gate instead of overriding |
| A script or scene list | keep wording and order; directions become visual treatments of that script |
| A reference | extract qualities only (`01_direction.md` §4); never copy layouts, characters, signature shots or code |

Ask only for what blocks the work (for example, a missing topic). Everything else: assume, state, continue.

## Production modes

| Mode | When | Behaviour |
|---|---|---|
| **Staged approval** (default) | unless the user asks otherwise | stop at the direction gate and the look-development gate; wait for the user; checkpoint after each |
| **One-stop** | "without asking", "end to end", unattended sessions | pass the same gates yourself, choose by the playbook criteria, log every decision and the rejected options |
| **Revise existing** | changes to a delivered piece | recover the source, scale the work to the change (below), keep the previous version |

Full procedures and gate messages: `references/WORKFLOWS.md`.

## Revisions: do only the work the change needs

| Change | Examples | Run | Skip |
|---|---|---|---|
| Small | wording, a colour value, timing inside a scene, a label, the end line | edit `src/`, `build`, render stills of the affected beats only, check them | direction, storyboard, look development, full QA, re-export (unless asked) |
| Medium | one scene's look, motion or camera; a new beat | lookdev frames of that scene, metrics on them, one refinement pass, `qa` if timing changed across scenes | other scenes, direction |
| Large | new direction, new or removed scenes, a different structure or length | go back to the stage it changes (direction or storyboard) with its gate | — |

When unsure, treat it as the smaller class, show the result, and offer the larger pass.

## Delivery

- **Interactive preview:** where the product can display HTML (an HTML artifact, a file preview), show the assembled
  file unchanged. Never rewrite or trim the engine to make a preview fit; if a preview cannot be shown, say why.
- **Standalone HTML:** always deliver `out/presentation.html` as a file (in claude.ai via `/mnt/user-data/outputs/`).
- **Optional:** MP4, stills, 9:16, as briefed.
- **Always:** a checkpoint ZIP and a short report — what was made, decisions (one-stop: the log), QA results, exceptions
  with reasons, verification level, what was **not** verified, how to request changes.

## Troubleshooting

| Symptom | Do |
|---|---|
| `engine hash mismatch` / `template hash mismatch` | runtime files changed: reinstall the skill; never patch hashes |
| glyph check error | change the character, draw it with `E.kits.icons`, or add a font file in the presentation |
| `render : NO` in the env check | no Chromium: say so at the start; deliver the HTML with QA marked "not run" |
| frames black or blown out | `04_exposure_and_materials.md` (colours are sRGB hex → linear; raise environment light) |
| session was reset | `harness.py status` on the project, or unzip the last checkpoint |
| only the HTML of an old result exists | `python3 "$H/tools/extract_presentation.py" old.html -o "$P/src/00_presentation.js"` |

Known limits of this beta: `docs/STATUS.md` (verification levels of the engine release).
