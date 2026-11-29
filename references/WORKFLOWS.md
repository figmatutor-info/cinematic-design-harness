# Input types, production modes, gates

The stages, tools and playbook modules are the same in every case (`START_HERE_V2.md`). What changes is how much the
user specified (input type) and how gates behave (mode).

## Contents
1. Input types (levels 1–3)
2. Staged approval mode (default)
3. One-stop mode
4. Scripts and references
5. Revise existing mode
6. Gate message templates (EN / KO)
7. Final report template

---

## 1. Input types (levels 1–3)

| Level | What the user wrote | Freedom you have | What you must keep |
|---|---|---|---|
| 1 · one sentence | a topic, maybe a length | concept, metaphor, look, structure, length if absent | the topic and anything stated |
| 2 · project brief | topic, content, audience, language, length, aspect, style, deliverables, optional design requirements | concept, metaphor, storyboard, look within the brief | every field; design requirements override the default creative bar |
| 3 · art direction | the brief plus message, metaphor, storyboard, palette, type, objects, light, camera, motion, sound, references, interaction | only the blanks | every specified choice; raise conflicts (craft, engine limits, legibility) at the direction gate with a proposal, never silently |

Level 1: write the brief and state the assumptions in one short list before the directions (for example "Assumed: 45 s,
16:9, English on screen, general audience, HTML + no MP4"). Level 3: the "three directions" become three ways to realise
the given direction where it leaves room (or one confirmed plan if it leaves none) — say which.

## 2. Staged approval mode (default)

Stop and wait for the user at:

| Gate | Show | Record after the answer |
|---|---|---|
| Direction | 3 directions (mood, mapping row, hero-frame description, risk, creative-bar commitments), your recommendation | `stage direction approved --note "<choice + changes>"` |
| Look development | engine-rendered hero PNGs (+ contact sheet), metrics summary, what is not final | `stage lookdev approved --note "..."` |
| Final review (only if the user asked) | QA summary and contact sheet before the final export | `stage qa done --note "..."` |

Checkpoint right after each gate. If the user changes direction later, go back to that stage; do not patch another
direction onto a built look. A user who says "go ahead" at a gate approves that gate only.

## 3. One-stop mode

Use when the user asks to skip approvals ("end to end", "without asking", "중간 승인 없이") or the session is unattended.
The method does not get shorter: you are the approver, and every decision is logged.

- Still develop three directions and choose by the playbook criteria (argument fit, stress test, originality,
  feasibility); still render look-development frames and pass them against the rubric before the full build.
- Record each decision: `harness.py stage "$P" direction approved --note "auto: chose B — <reason>; rejected A, C — <reason>"`.
- Checkpoint at each gate; QA and at least two refinement passes; export what the brief lists.
- Stop only for decisions that cannot be reversed or that need the user's material (a missing script, brand assets,
  legal names).
- Final report: the decision log, rejected options in one line each, and how to ask for another direction.

## 4. Scripts and references

- **Script or scene list:** the user's words are content. Keep wording, order and scene split; suggest edits separately.
  Claim = the script's conclusion; durations from reading time (every readable line needs a hold ≥ 1.2 s) and any
  timing given. Directions become visual treatments of the same script.
- **Reference** (`01_direction.md` §4): study it (if you cannot open it, ask for stills or a description), write a
  translation sheet in `docs/reference.md` (reference quality → our expression: palette relationships, value structure,
  rhythm, light logic, camera grammar, type behaviour). Never reproduce characters, logos, layouts, signature shots, copy,
  music or code. Asked for a copy: explain that the harness translates qualities and offer that.

## 5. Revise existing mode

1. **Recover the source**, in this order:
   - the project folder (`src/*.js`, `STATE.json`) → `harness.py status`;
   - a checkpoint ZIP → unzip into a work folder → `status`;
   - only the delivered HTML → `harness.py init "$P"`, delete `src/00_presentation.js`, then
     `python3 "$H/tools/extract_presentation.py" old.html -o "$P/src/00_presentation.js"` and `build`;
   - none of these → say the piece cannot be edited without its source; offer to rebuild from a brief.
2. Restate the changes as a list by scene/beat. Classify each (scope table in `SKILL.md`):

| Class | Do | Do not |
|---|---|---|
| Small (text, colour value, timing inside a scene, a label, the end line) | edit the part, `build`, render stills of the affected beats (`harness.py lookdev ... --frames`), check them | rerun direction, storyboard, look development, full QA or the MP4 export unless asked |
| Medium (one scene's look, motion, camera; a new beat) | lookdev frames of that scene, `metrics.py` on them, one refinement pass; `qa` if timing changed across scenes | touch other scenes |
| Large (new direction, scenes added or removed, new structure or length) | return to the stage it changes, with its gate (staged mode) | patch it in as a small edit |

3. Staged mode: show before/after frames when the look changes; small text or timing edits need no gate.
4. Deliver the new HTML (and MP4 only if it was asked for or the old one is now wrong — say which) with a change log:
   scene/beat → what changed → how it was checked. Keep the previous version.

## 6. Gate message templates

Keep gate messages short; frames and tables carry the content.

**Direction — EN**
> Three directions for "<title>". They differ in world, palette, type, light, camera and sound.
> A — <name>: <one-line mood>. Hero frame: <description>. Commits to: <creative-bar items>. Risk: <risk>.
> B — … C — …
> I recommend <X> because <reason>. Reply with a letter (and any changes) to continue to look development.

**Direction — KO**
> "<제목>"의 방향 3안입니다. 세계관, 색, 서체, 조명, 카메라, 사운드가 모두 다릅니다.
> A — <이름>: <한 줄 무드>. 히어로 프레임: <설명>. 적용할 품질 기준: <항목>. 위험 요소: <위험>.
> B — … C — …
> <근거> 때문에 <X>안을 추천합니다. 선택(과 수정 사항)을 알려 주시면 룩 개발로 넘어갑니다.

**Look development — EN**
> Hero frames rendered by the engine (<size>, software WebGL). <n> scenes: <list>. Metrics: <summary>.
> Not final: <items>. Approve the look, or tell me what to change per frame.

**Look development — KO**
> 엔진으로 렌더링한 히어로 프레임입니다(<해상도>, 소프트웨어 WebGL). 장면 <n>개: <목록>. 지표: <요약>.
> 아직 확정되지 않은 부분: <항목>. 룩을 승인하시거나 프레임별로 수정할 점을 알려 주세요.

## 7. Final report template

1. Deliverables (HTML size, MP4 duration/resolution, stills) and how to open them (browser; → / Space / click to advance,
   ← to go back, A for autoplay, M for sound).
2. What it says: the claim, one line per scene.
3. Decisions (one-stop: the full log) and rejected options; creative-bar items applied and why.
4. QA: technical (errors, blank frames, portals), visual (rubric means, warnings fixed or excepted with reasons), audio.
5. Verification level and **not verified** (real GPU, other browsers, real Artifacts runtime, listening — whichever
   were not tested).
6. How to revise: which `src/` part holds each scene; the checkpoint ZIP; small changes are quick.
