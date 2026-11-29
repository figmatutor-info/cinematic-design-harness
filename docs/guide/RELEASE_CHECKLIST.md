# Release checklist

Run from the repository root. `scripts/verify_release.py` automates the items marked (auto).

## Before tagging

- [ ] `VERSION`, the `SKILL.md` heading and `metadata.skill-version`, and the top entry of `CHANGELOG.md` agree (auto)
- [ ] `SKILL.md` `metadata.engine-version` equals `runtime-v2/MANIFEST.json` `version` (auto)
- [ ] Runtime and kit hashes match their manifests; engine bytes unchanged unless the release says so (auto)
- [ ] `SKILL.md` frontmatter: `name` = folder name, lowercase/digits/hyphens, ≤ 64 chars, no "claude"/"anthropic";
      `description` ≤ 200 chars (claude.ai) and ≤ 1024 (spec); body < 500 lines (auto)
- [ ] Every path mentioned in `SKILL.md` and `references/*.md` exists in the Skill archive (auto)
- [ ] No personal data, API keys, tokens or internal work paths in text files (auto scan; review the allowlist)
- [ ] License files present for every redistributed component (auto); `THIRD_PARTY_NOTICES.md` updated if a component changed
- [ ] Python tools compile; `node --check` passes for JS tools (auto)
- [ ] Smoke build from the packaged Skill folder: `init` + `build` of the starter (auto with `--smoke`)
- [ ] `CHANGELOG.md` lists every user-visible change, and engine changes under "Engine"
- [ ] `docs/guide/KNOWN_LIMITATIONS.md` reflects what was and was not verified

## Build and publish

- [ ] `python3 scripts/build_release.py --demos` → `dist/` (Skill ZIP, standalone ZIP, demo HTML, `SHA256SUMS.txt`, `release-manifest.json`)
- [ ] `unzip -l dist/cinematic-design-harness-skill-v*.zip | head` shows `cinematic-design-harness/SKILL.md`
- [ ] Tag `vX.Y.Z[-beta]` and push; the `release` workflow builds and attaches the assets as a pre-release
- [ ] Upload the demo MP4 recordings by hand: `gh release upload vX.Y.Z[-beta] demo-*.mp4`
- [ ] Manual: upload the Skill ZIP to claude.ai, run the checks in `docs/guide/INSTALL.ko.md` §2, note the result in the release notes
- [ ] Manual (if the engine changed): `tests/release_check.sh` passes; real-GPU and Artifacts checks recorded in `docs/STATUS.md`
