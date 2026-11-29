# Changelog

All notable changes to this project. Versions follow [Semantic Versioning](https://semver.org/) with pre-release tags.
The **release version** (this file, `VERSION`, Git tags `vX.Y.Z[-pre]`) is separate from the **engine version**
(`runtime-v2/MANIFEST.json`). A release can change the Skill, docs and tools while the engine stays the same; an engine
change is always called out under "Engine".

## [0.1.0-beta] — 2026-11-29

First public beta. Packages Cinematic Design Harness V2 as a Claude Skill and as a GitHub repository. The engine,
kits, fonts and design method are unchanged.

### Engine
- Engine **2.0.0**, unchanged (`runtime-v2/cinematic-engine.js` SHA-256 `5c4e57b5…7e9123`, 877,693 bytes).
- Engine 1.0.0 kept byte-identical in `runtime-v1/`. Kits 1.0.0 unchanged (7 kits, hashes in `kits/MANIFEST.json`).

### Added
- `SKILL.md` (Agent Skills format), the master production guide: defaults applied to every request (internal process,
  playbook and Engine API, Runtime V2 without engine rewrites, kits, direction and storyboard, engine-rendered look
  development, QA pipeline, export tools, interactive preview and standalone HTML), a default creative bar applied
  selectively per topic, three production modes (staged approval by default, one-stop, revise existing) and revision
  scoping so small changes do not rerun the full pipeline.
- `references/WORKFLOWS.md` (input levels 1–3, modes, revision scope, gate messages in English and Korean, report
  template) and `references/ENVIRONMENTS.md` (capability tiers per product, ZIP mode, preview delivery).
- `CLAUDE.md` for Claude Code sessions working inside the repository (not included in the Skill or standalone ZIP).
- `tools/env_check.py`: reports build / Korean / render / MP4 capabilities and verifies runtime and kit hashes.
- `tools/extract_presentation.py`: recovers `src` from a delivered HTML so an old result can be revised.
- Repository files: `README.md`, `README.ko.md`, `LICENSE` (MIT, copyright HuddlingClub), `THIRD_PARTY_NOTICES.md`, `VERSION`, guides in
  `docs/guide/` (install, usage, example prompts, update and maintenance, known limitations, release checklist),
  demo images in `docs/demo/`, the demo source in `examples/from-ink-to-intelligence/`, and a Reference section
  ("Inspired by" The Last Boring Slide).
- Release tooling: `scripts/verify_release.py`, `scripts/build_release.py` (`--demos` builds the demo HTML from the
  example source), GitHub Actions `ci.yml` and `release.yml`, issue templates (bug report, feature request) and a pull
  request template.

### Changed (packaging only)
- `tools/harness.py checkpoint`: the destination is `$HARNESS_CHECKPOINT_DIR` when set, otherwise
  `/mnt/user-data/outputs/checkpoints` in a Claude sandbox (same as before), otherwise `<project>/../checkpoints`.
  Previously the sandbox path was hard-coded and failed outside Claude's sandbox.
- `build/package.py`: default output is now `./cinematic-harness-v2.zip` instead of a sandbox path
  (release archives are built by `scripts/build_release.py`).
- `START_HERE_V2.md`: rewritten from a user prompt sheet into the internal production process for the AI (the entry
  point when the ZIP is attached); the long copy-paste prompts are replaced by one line plus the request.
- `README.md` / `README.ko.md`: user guide for non-developers with three request levels (one sentence, project brief,
  art direction; blank templates and filled examples), the three production modes with prompts, and both ways to start
  (Skill install, ZIP attachment).
- `docs/playbook/10_production.md`: sandbox-specific checkpoint path replaced with neutral wording.
- `docs/CINEMATIC_PLAYBOOK_V1.md` §0: "built from" changed to "inspired by", with the benchmark cited by title and link
  (analysed and implemented independently); the method text is otherwise unchanged.
- The standalone ZIP now also contains `SKILL.md` and `references/`, so ZIP users get the same defaults as Skill users.

### Removed from distribution
- `STATE.json` (development state of the harness project), `.jobs/` logs and other development intermediates.
- The Skill archive leaves out maintainer material (`engine-src/`, `build/`, `tests/`, `runtime-v1/`, V1 tools, the
  internal plan `docs/PLAN_V2.md`); the standalone archive and the repository keep them.

### Known limitations
- See `docs/guide/KNOWN_LIMITATIONS.md`.
