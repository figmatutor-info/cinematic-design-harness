## What changes · 변경 내용

## Type · 종류
- [ ] Packaging / Skill instructions
- [ ] Docs / examples
- [ ] Tools (build, QA, export)
- [ ] Kits (new kit version and MANIFEST)
- [ ] Engine (`engine-src/` → `build/freeze.sh`; new engine version)

## Checks · 확인
- [ ] `python3 scripts/verify_release.py` passes (`--smoke` if Node is available)
- [ ] `runtime-v1/`, `runtime-v2/`, `kits/` not edited by hand
- [ ] `CHANGELOG.md` updated (engine changes under "Engine")
- [ ] No personal data, keys or internal paths; third-party material listed in `THIRD_PARTY_NOTICES.md`
- [ ] Engine changes only: `tests/release_check.sh` result attached
