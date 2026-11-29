# 설치 가이드 (0.1.0-beta)

## 1. 어떤 파일을 받을까

| 상황 | 받을 파일 |
|---|---|
| claude.ai 웹·데스크톱 앱에서 Skill로 쓰기 | `cinematic-design-harness-skill-v0.1.0-beta.zip` |
| Claude Code에서 Skill로 쓰기 | 같은 Skill ZIP, 또는 이 저장소 클론 |
| 예전처럼 대화에 ZIP을 올려서 쓰기 | `cinematic-harness-v2-standalone-v0.1.0-beta.zip` |

[GitHub Releases](https://github.com/figmatutor-info/cinematic-design-harness/releases) 페이지에서 받습니다. 저장소 메인 화면의 "Code → Download ZIP"으로 받은 파일은 폴더 이름이
`cinematic-design-harness-main`이 되어 Skill ZIP으로 쓸 수 없습니다. 반드시 Releases의 Skill ZIP을 쓰세요.

받은 뒤 체크섬을 확인하려면:

```bash
shasum -a 256 -c SHA256SUMS.txt      # macOS
sha256sum -c SHA256SUMS.txt          # Linux
```

## 2. claude.ai / Claude 데스크톱 앱

**사전 조건**

- 사용 중인 플랜과 조직 설정에서 Skills와 코드 실행을 쓸 수 있어야 합니다. 메뉴가 보이지 않으면 조직 관리자 설정을
  확인하세요.
- 설정 → 기능(Capabilities)에서 **코드 실행(파일 생성)** 을 켭니다. 이 Skill은 코드 실행 없이는 동작하지 않습니다.

**설치**

1. 사용자 지정(Customize) → 스킬(Skills)로 이동합니다.
2. **+** → 스킬 업로드(Upload a skill)를 누르고 Skill ZIP을 고릅니다.
3. 목록에 `cinematic-design-harness`가 보이면 켭니다.

Team·Enterprise 플랜에서는 스킬 화면의 공유(Share) 또는 조직에 게시(Publish to org)로 팀원에게 배포할 수 있습니다.

**설치 확인 (직접 해 보셔야 하는 절차)**

이 릴리스는 패키지 구조와 Skill 형식은 검사했지만, claude.ai에 실제로 업로드해 호출되는지는 확인하지 못했습니다.
아래 순서로 확인해 주세요.

1. 업로드가 오류 없이 끝나는지 확인합니다. 오류가 나면 메시지 전문을 버그 리포트에 붙여 주세요.
2. 새 대화에서 다음을 보냅니다.
   ```
   cinematic-design-harness 스킬로 현재 환경을 점검해 줘. tools/env_check.py 결과를 그대로 보여 줘.
   ```
   기대 결과: Claude가 스킬을 불러오고(사고 과정 또는 도구 호출에 SKILL.md 읽기가 보임) `runtime + kits integrity : OK`가
   포함된 결과를 보여 줍니다. 각 항목의 yes/NO가 그 환경에서 가능한 기능입니다.
3. 스킬 이름을 말하지 않고 보냅니다.
   ```
   커피의 역사를 60초짜리 시네마틱 프레젠테이션으로 만들어 줘. 먼저 방향 3안만 보여 줘.
   ```
   기대 결과: 스킬이 자동으로 선택되고 방향 3안을 제시한 뒤 멈춥니다. 스킬이 선택되지 않으면 결과를 알려 주세요
   (description 문구를 조정해야 합니다).
4. 3안 중 하나를 고르고 룩 개발까지 진행해, 엔진이 렌더한 PNG 프레임이 나오는지 확인합니다. `render`가 NO로 나온
   환경에서는 프레임 대신 그 사실을 알리는 것이 정상 동작입니다.

## 3. Claude Code

```bash
# 방법 1: Skill ZIP
mkdir -p ~/.claude/skills
unzip cinematic-design-harness-skill-v0.1.0-beta.zip -d ~/.claude/skills/

# 방법 2: 저장소 클론 (폴더 이름이 스킬 이름과 같아야 합니다)
git clone https://github.com/figmatutor-info/cinematic-design-harness.git ~/.claude/skills/cinematic-design-harness
```

의존성 설치(한 번):

```bash
pip install fonttools brotli pillow numpy
npm i -g playwright && npx playwright install chromium
# MP4가 필요하면 ffmpeg (macOS: brew install ffmpeg)
python3 ~/.claude/skills/cinematic-design-harness/tools/env_check.py
```

확인: `claude`를 실행하고 `/cinematic-design-harness`를 입력하거나, 위 2절의 확인 프롬프트를 보냅니다.
프로젝트 폴더는 스킬 폴더 밖(예: `~/cdh-projects/`)에 만들어집니다. 체크포인트 위치는 `HARNESS_CHECKPOINT_DIR`
환경 변수로 바꿀 수 있습니다.

## 4. 독립 실행형 (Skill 없이)

1. 코드 실행이 켜진 새 대화에 `cinematic-harness-v2-standalone-v0.1.0-beta.zip`을 올립니다.
2. 첫 줄만 붙이고 요청을 이어서 씁니다. 하네스 사용법을 길게 적을 필요가 없습니다.
   ```
   첨부한 Cinematic Harness ZIP의 START_HERE_V2.md를 따라 제작해 줘.
   <요청: 한 문장, 브리프, 또는 아트 디렉션>
   ```
3. Claude가 ZIP을 풀고 `SKILL.md`(총괄 지침)와 `START_HERE_V2.md`(내부 제작 프로세스)를 읽은 뒤, Skill 설치 방식과
   같은 과정으로 진행합니다.

기존 `cinematic-harness-v2-core.zip`에서 쓰던 긴 프롬프트는 더 이상 필요하지 않습니다. 차이는
[업데이트 가이드](UPDATE.ko.md)를 보세요.

## 5. 문제 해결

| 증상 | 확인할 것 |
|---|---|
| 업로드가 거부됨 | ZIP 맨 위에 `cinematic-design-harness/` 폴더가 있고 그 안에 `SKILL.md`가 있는지(`unzip -l`로 확인). Releases의 Skill ZIP인지 |
| 스킬이 자동 선택되지 않음 | 요청에 "시네마틱 프레젠테이션", "cinematic presentation"을 넣거나 스킬 이름을 직접 말하기. 결과를 이슈로 알려 주기 |
| `render : NO` | 그 환경에 Chromium이 없음. HTML은 만들 수 있지만 룩 개발 프레임·자동 QA·MP4는 불가. Claude Code나 Chromium이 있는 환경에서 진행 |
| `Korean subsetting : NO` | `pip install fonttools brotli` (네트워크가 허용된 환경에서) |
| `engine hash mismatch` | 런타임 파일이 바뀐 것. Skill ZIP을 다시 설치 |
