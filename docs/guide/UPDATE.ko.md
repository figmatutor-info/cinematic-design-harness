# 업데이트·유지보수 가이드

## 1. 버전 체계

| 버전 | 위치 | 언제 바뀌나 |
|---|---|---|
| 릴리스 버전 `0.1.0-beta` | `VERSION`, `CHANGELOG.md`, `SKILL.md`의 `metadata.skill-version`, Git 태그 `v0.1.0-beta` | Skill, 문서, 도구, 패키징이 바뀔 때마다 |
| 엔진 버전 `2.0.0` | `runtime-v2/MANIFEST.json`의 `version`, `SKILL.md`의 `metadata.engine-version` | `engine-src/`를 다시 빌드해 동결할 때만 |
| 키트 버전 `1.0.0` | `kits/MANIFEST.json` | 키트 파일이 바뀔 때만 |

릴리스 버전은 [SemVer](https://semver.org/lang/ko/)를 따릅니다. 베타 기간에는 `0.x.y-beta`를 쓰고, 0.x 동안에는
마이너 버전이 올라갈 때 사용법이 바뀔 수 있습니다. 엔진 버전이 바뀌는 릴리스는 CHANGELOG의 "Engine" 항목에 반드시 적습니다.

## 2. 기존 사용자 업데이트 방법

**claude.ai / 데스크톱 앱 Skill 사용자**

1. Releases에서 새 Skill ZIP을 받습니다.
2. 사용자 지정 → 스킬에서 기존 `cinematic-design-harness`를 끄거나 삭제한 뒤 새 ZIP을 업로드하고 켭니다.
   같은 이름으로 다시 올릴 때 덮어쓰기가 되는지는 이번 릴리스에서 확인하지 못했습니다. 두 개가 동시에 켜져 있지 않게 하세요.
3. 새 대화에서 "cinematic-design-harness 스킬로 환경 점검해 줘"를 보내 `engine 2.0.0`과 integrity OK를 확인합니다.

**Claude Code 사용자**

```bash
# ZIP으로 설치한 경우
rm -rf ~/.claude/skills/cinematic-design-harness
unzip cinematic-design-harness-skill-vX.Y.Z.zip -d ~/.claude/skills/
# 저장소를 클론한 경우
cd ~/.claude/skills/cinematic-design-harness && git pull && git checkout vX.Y.Z
```

**기존 `cinematic-harness-v2-core.zip` 사용자**

- 엔진(2.0.0), 키트, 폰트, 플레이북은 그대로입니다. 기존 프로젝트의 `src/*.js`는 수정 없이 다시 빌드됩니다.
- 바뀐 점: `START_HERE_V2.md`가 사용자용 프롬프트 모음에서 AI용 내부 제작 프로세스로 바뀌었습니다. ZIP을 첨부할 때는
  "첨부한 Cinematic Harness ZIP의 START_HERE_V2.md를 따라 제작해 줘." 한 줄과 요청만 쓰면 됩니다. 제작 규칙과 기본
  품질 기준은 `SKILL.md`에 있고 ZIP에도 들어 있습니다.
- `harness.py checkpoint`의 저장 위치를 `HARNESS_CHECKPOINT_DIR`로 바꿀 수 있습니다. Claude 샌드박스에서는 예전과
  같이 `/mnt/user-data/outputs/checkpoints/`에 저장됩니다. `tools/env_check.py`, `tools/extract_presentation.py`가
  추가되었습니다.
- 같은 방식으로 계속 쓰려면 standalone ZIP을, Skill로 쓰려면 Skill ZIP을 받으세요.

## 3. 유지보수 원칙

1. **GitHub 저장소가 원본입니다.** ZIP은 저장소에서 만들어지는 결과물이므로 ZIP을 직접 고치지 않습니다. 저장소를 고친 뒤
   `scripts/build_release.py`로 ZIP을 다시 만듭니다.
2. **동결 런타임은 손으로 고치지 않습니다.** `runtime-v2/`와 `kits/`의 해시가 `MANIFEST.json`과 다르면 빌드가 거부됩니다.
3. **엔진 변경과 패키징 변경을 섞지 않습니다.** 엔진을 바꾸는 PR은 엔진만 다룹니다.
4. 검증하지 않은 내용을 CHANGELOG나 README에 "검증됨"으로 적지 않습니다.

## 4. 릴리스 절차 (유지보수자)

```bash
# 1) 변경 반영 후 버전과 기록 갱신
echo "0.1.1-beta" > VERSION                      # SKILL.md metadata.skill-version과 제목도 같이 수정
$EDITOR CHANGELOG.md
# 2) 검증 (Chromium이 있으면 --smoke로 실제 빌드까지)
python3 scripts/verify_release.py --smoke
# 3) 배포 파일 생성: dist/ 아래 Skill ZIP, standalone ZIP, 데모 HTML, SHA256SUMS.txt, release-manifest.json
python3 scripts/build_release.py --demos
# 4) 커밋, 태그, 푸시 → GitHub Actions(release.yml)가 검증 후 Release를 만들고 ZIP을 올림
git commit -am "Release v0.1.1-beta" && git tag v0.1.1-beta && git push origin main --tags
# 5) 데모 MP4는 CI에서 렌더하지 않으므로 직접 올림
gh release upload v0.1.1-beta demo-opening-prototype-1080p.mp4 demo-lookdev-worlds-1080p.mp4
```

체크리스트 전체: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md)

## 5. 엔진을 바꿔야 할 때 (유지보수자)

1. `engine-src/`를 수정합니다.
2. `cd build && npm install && sh freeze.sh <새 엔진 버전>` → `runtime-v2/`와 `MANIFEST.json`이 갱신됩니다.
3. `tests/release_check.sh`(회귀, 자가 테스트, 오디오 재현성, 문서-API 일치, 역방향 이동, 내보내기 재개)를 통과시킵니다.
   V1 골든 기준선(`tests/golden/`, `tests/*-v1.html`)은 배포본에 포함되어 있지 않으므로 먼저 만들어야 합니다
   ([KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) 참고).
4. `SKILL.md`의 `engine-version`, `docs/STATUS.md`, CHANGELOG의 "Engine" 항목을 갱신합니다.
5. 하위 호환이 깨지면 엔진 메이저 버전을 올리고 릴리스 노트에 마이그레이션 방법을 적습니다.

## 6. 이슈 관리

- 버그: `bug_report` 양식(환경, 재현 절차, `env_check.py` 출력, 결과물 HTML 또는 체크포인트).
- 기능 요청: `feature_request` 양식(만들고 싶은 장면, 지금 안 되는 이유, 엔진 변경 필요 여부).
- 권장 라벨: `bug`, `enhancement`, `skill-trigger`, `engine`, `docs`, `korean`, `needs-repro`.
- 보안 문제는 공개 이슈 대신 `SECURITY.md`의 방법으로 알립니다.
