# CINEMATIC PLAYBOOK V2 — index

V2 keeps the V1 method (argument → metaphor → identity → storyboard → beats → build → QA) and adds what V1 lacked:
a look-development gate with engine-rendered hero frames, numeric guides for exposure and accessibility, the visual-craft
items that make work feel authored (hook, surprise, diversity, kinetic type, composition, match cuts, hero frames, rhythm),
a QA split into technical / visual / audio / performance, and a resumable production pipeline.

Read only the module the current stage needs.

| Stage (harness `STATE.json`) | Read | Output | Gate |
|---|---|---|---|
| brief | 01_direction.md §1 | `docs/brief.md`: claim, audience, length, language | — |
| direction | 01_direction.md, 02_visual_craft.md | 3 divergent directions, metaphor table, anti-cliché check | user picks one |
| storyboard | 02_visual_craft.md, 05_2d3d_and_camera.md | scene/beat tables, continuity map, rhythm curve | — |
| lookdev | 03_lookdev.md, 04_exposure_and_materials.md | hero frame per scene **rendered by the engine** (`harness.py lookdev`) | user approves the look |
| build | 10_production.md, ENGINE_API_V2.md, KITS.md | `src/*.js` → `presentation.js` → HTML | — |
| qa / refine | 09_qa.md, 08_accessibility.md, 07_sound.md | QA report, exceptions with reasons, ≥ 2 refinement passes | — |
| deliver | 10_production.md | HTML (primary), optional MP4 / PNG frames, report with unverified items | — |

Numeric guides in these modules are **guides and QA warnings, not rules**. A deliberate departure is allowed when the art
direction needs it; record it in `qa/exceptions.json` with the reason (for example a paper-white editorial scene is
"too bright" by the generic guide on purpose).

The V1 documents (`CINEMATIC_PLAYBOOK.md`, `ENGINE_API.md`) remain valid for everything V2 does not change; V2 is a
superset and runs V1 presentations unchanged (golden-frame regression, max difference 0/255).
