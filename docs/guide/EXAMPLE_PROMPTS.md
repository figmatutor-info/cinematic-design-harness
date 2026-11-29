# More example prompts · 추가 예시 프롬프트

The three request levels and the three production modes are explained, with templates, in
[README.en.md](../../README.en.md#3-write-your-request-three-levels) and [README.md](../../README.md#3-요청-작성하기-세-가지-레벨).
This page adds prompts for other situations. All of them are **prompt examples**: none has been produced as a finished
piece. Copy them and replace the parts in angle brackets.

레벨 1·2·3 입력 방식과 세 가지 제작 모드는 README에 템플릿과 함께 정리되어 있습니다. 이 문서는 다른 상황의 예시를
더합니다. 모두 **프롬프트 예시**이며 완성 작품으로 제작하지 않았습니다.

## 1. Your own script · 내 대본으로

**EN**
```
Make a cinematic presentation from my script. Keep my wording and scene order; suggest edits separately.
Length: <seconds>. Language: English.

<script or scene list>
```

**KO**
```
아래 대본으로 시네마틱 프레젠테이션을 만들어 줘. 문구와 장면 순서는 그대로 두고, 고칠 점은 따로 제안해 줘.
길이: <초>. 화면 언어: 한국어.

<대본 또는 장면 목록>
```

## 2. From a reference · 레퍼런스에서 특성만

**EN**
```
Make a cinematic presentation about <topic>, <seconds> seconds.
Use the attached reference for its qualities only (light, palette relationships, camera rhythm, type behaviour);
do not copy its layouts, characters or signature shots.
```

**KO**
```
<주제>에 대한 <초>초짜리 시네마틱 프레젠테이션을 만들어 줘.
첨부한 레퍼런스는 특성만 참고해 줘(조명, 색 관계, 카메라 리듬, 타이포 움직임). 레이아웃, 캐릭터, 대표 장면은 따라 하지 마.
```

## 3. Korean on-screen text · 한국어 화면 텍스트

**KO**
```
"좋은 인터페이스는 보이지 않는다"는 주장을 40초짜리 시네마틱 프레젠테이션으로 만들어 줘.
화면 텍스트는 한국어, 대상은 신입 디자이너, 16:9, 산출물은 HTML.
```

## 4. Vertical video for social · 세로 영상(릴스·쇼츠)

**EN**
```
Make a 20-second cinematic piece about <topic> for Instagram Reels.
Aspect ratio 9:16, designed for vertical (not a cropped 16:9). Deliverables: HTML and a 1080x1920 MP4.
```

**KO**
```
<주제>로 인스타그램 릴스용 20초짜리 시네마틱 영상을 만들어 줘.
화면 비율 9:16, 16:9를 자른 게 아니라 세로 구도로 설계해 줘. 산출물: HTML과 1080x1920 MP4.
```

## 5. Data story · 데이터 스토리

**EN**
```
Make a 45-second cinematic data story: <one-sentence finding>.
Data (use exactly these numbers): <year: value, year: value, ...>.
Audience: <audience>. Keep the numbers legible; the camera and transitions should follow the data.
```

**KO**
```
45초짜리 시네마틱 데이터 스토리를 만들어 줘: <한 문장 결론>.
데이터(이 숫자를 그대로 사용): <연도: 값, 연도: 값, ...>.
대상: <대상>. 숫자는 읽히게 하고, 카메라와 트랜지션이 데이터를 따라가게 해 줘.
```

## 6. Stills and posters · 스틸·포스터

**EN**
```
From the presentation you just made, export the hero frame of each scene as a 3840x2160 PNG.
```

**KO**
```
방금 만든 프레젠테이션에서 장면마다 히어로 프레임을 3840x2160 PNG로 뽑아 줘.
```

## 7. Environment check · 환경 점검

```
Use the cinematic-design-harness skill to check this environment and show the output of tools/env_check.py.
cinematic-design-harness 스킬로 현재 환경을 점검하고 tools/env_check.py 결과를 보여 줘.
```
