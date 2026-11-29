# Known limitations and unverified items · 알려진 제한과 미검증 항목 (0.1.0-beta)

## Not verified in this release · 이번 릴리스에서 검증하지 못한 것

| Item | Status |
|---|---|
| Uploading the Skill ZIP to claude.ai / desktop and automatic triggering | Not tested. The ZIP layout and frontmatter were checked against the Agent Skills spec and the claude.ai upload rules (top-level folder, `name`, 200-character description). Upload limits for claude.ai are not documented; the Claude API limit is 30 MB uncompressed and the Skill is about 8.1 MB uncompressed (7.1 MB zipped). Follow the check steps in `INSTALL.ko.md` §2. · claude.ai 업로드와 자동 호출은 직접 확인 필요 |
| Whether claude.ai accepts the optional frontmatter fields `license`, `compatibility`, `metadata` | They are defined by the Agent Skills spec; claude.ai acceptance not tested. If the upload is rejected, remove those three fields and report it. |
| Skill behaviour in Claude Code / Cowork | Not tested end to end. The skill folder was built and the harness run from the packaged copy (starter build) in a sandbox. |
| Real GPU performance, Safari, Firefox | Not tested (engine verified in headless Chromium with software WebGL; see `docs/STATUS.md`). |
| Full behaviour of V2 output inside the Artifacts runtime | Not formally tested for V2 (V1 was). |
| Listening tests | Audio verified by offline metrics only. |
| `?record` in-browser recording quality | Smoke-tested only. |

## Limitations · 제한 사항

- **Needs code execution.** The Skill cannot work in chats without code execution. · 코드 실행이 필요합니다.
- **Render tier needs Chromium.** Without Playwright + Chromium there are no engine-rendered lookdev frames, automated
  QA or MP4; the HTML can still be built. · Chromium이 없으면 프레임 렌더, 자동 QA, MP4가 불가합니다.
- **Software rendering is slow** (≈ 1–6 s per 3D frame at 960–1920 px); long exports should run in the background and
  may need several turns. · 소프트웨어 렌더링은 느립니다.
- **Uploaded skill folders may be read-only;** copy the harness to a writable folder before using background jobs.
- **Regression baseline not shipped.** `tests/run_regress.sh` needs `tests/demo-v1.html`, `tests/ag-v1.html` and
  `tests/golden/{demo,ag}-v1/`, which were excluded from the original package. Regenerate them from
  `tests/*-presentation.js` with `runtime-v1` and `tests/run_golden_v1.sh` before an engine change. ·
  엔진 회귀 기준선은 배포본에 없습니다.
- **Engine limits** (from `docs/STATUS.md`): no shadow maps (contact shadows instead), no MSAA with depth texture,
  screen-space refraction only, no forced break for a single word wider than `maxWidth`, 9:16 composition must be
  designed by the presentation.
- **Glyph coverage:** characters outside the embedded fonts fail the build by design; symbols must be drawn with the
  icon kit or the text changed.
- **HTML size:** 2 MB target, 5 MB recommended ceiling; very rich pieces may exceed it.

## Decisions recorded for the first public release · 첫 공개 전 결정 사항

- Project license: MIT, copyright HuddlingClub (`LICENSE`).
- Reference: "Inspired by" The Last Boring Slide, cited by title and link in `README.md`, `README.en.md`,
  `THIRD_PARTY_NOTICES.md` and `docs/CINEMATIC_PLAYBOOK_V1.md` §0 (analysed as a benchmark, implemented independently;
  a code comparison for this release found no reused code).
