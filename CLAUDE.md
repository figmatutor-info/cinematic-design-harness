# CLAUDE.md — working in this repository with Claude Code

This repository is both the Cinematic Design Harness Skill (`SKILL.md` at the root) and its source. This file is only
for Claude Code sessions opened inside the repository; it is not part of the Skill or the standalone ZIP.

## Making a presentation from here
- Follow `SKILL.md`, then `START_HERE_V2.md`. Create projects outside the repository (for example `~/cdh-projects/<slug>`).

## Rules for changes
- Never edit `runtime-v1/`, `runtime-v2/` or `kits/` by hand; the assembler and `scripts/verify_release.py` check their hashes.
- Engine changes go through `engine-src/` → `build/freeze.sh <version>` → `tests/release_check.sh`, with a new engine
  version and an "Engine" entry in `CHANGELOG.md`. Keep engine, packaging and documentation changes in separate commits.
- File roles: `README.md` (Korean, the default on GitHub) / `README.en.md` = user guide (same content in both languages); `SKILL.md` = master guide for the
  AI; `START_HERE_V2.md` = internal production process; `references/` = on-demand detail for the AI; `docs/guide/` = Korean
  guides; `docs/playbook/` = the design method (do not change it as part of packaging work).
- No personal data, API keys, tokens or machine-specific paths in commits.

## Before committing and releasing
```bash
python3 scripts/verify_release.py --smoke     # must print RESULT PASS
python3 scripts/build_release.py --demos      # dist/: Skill ZIP, standalone ZIP, demo HTML, checksums
```
Release: update `VERSION`, the `SKILL.md` heading and `metadata.skill-version`, and `CHANGELOG.md`; push the tag
`vX.Y.Z[-beta]`; the `release` workflow publishes the assets; upload demo MP4s by hand (`gh release upload`).
