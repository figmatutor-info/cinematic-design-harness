# Cinematic Design Harness — standalone package (release 0.1.0-beta, engine 2.0.0)

Cinematic, interactive presentations delivered as one self-contained HTML file (Claude Artifacts compatible), made by
Claude from a plain-language request. This package is for attaching to a chat instead of installing the Skill.

## How to start

Attach this ZIP to a chat with code execution turned on, then write one line and your request:

```
Use the attached Cinematic Harness ZIP and follow its START_HERE_V2.md.
<your request: one sentence, a brief, or an art direction>
```

```
첨부한 Cinematic Harness ZIP의 START_HERE_V2.md를 따라 제작해 줘.
<요청: 한 문장, 브리프, 또는 아트 디렉션>
```

Request templates (three levels), production modes and examples: `README.ko.md` (Korean) and `README.en.md` (English)
in this package, and the repository https://github.com/figmatutor-info/cinematic-design-harness. Install, usage and
update guides: `docs/guide/`.

## For the AI

Start with `START_HERE_V2.md` (internal production process); it sends you to `SKILL.md` (master guide: rules, defaults,
creative bar, modes) first.

## Contents

| Path | What |
|---|---|
| `START_HERE_V2.md` | internal production process (entry point for the AI) |
| `SKILL.md`, `references/` | master production guide and its on-demand references |
| `docs/playbook/` | design method, modules 00–10 |
| `docs/ENGINE_API_V2.md`, `docs/ENGINE_API_V1.md`, `docs/KITS.md` | API (V2 additions, full V1 reference, kits) |
| `docs/STATUS.md` | what the engine release verified and did not verify (Korean) |
| `docs/PLAN_V2.md` | approved V2 plan and decisions (Korean, historical) |
| `docs/guide/` | install, usage, example prompts, update and maintenance, known limitations |
| `runtime-v1/` | frozen V1 engine, byte-identical to the original release |
| `runtime-v2/` | frozen V2 engine, font pack, template, MANIFEST (hashes) |
| `kits/` | optional kits + MANIFEST |
| `fonts/` | Pretendard sources + licenses (subset at assembly) |
| `templates/starter.js` | V2 starter presentation |
| `tools/` | `harness.py` driver, `assemble_v2.py` assembler, `qa/`, `export/`, `env_check.py`, `extract_presentation.py` |
| `engine-src/`, `build/` | V2 engine source and build (maintainers) |
| `tests/` | feature and kit verification decks, regression scripts (the V1 golden baseline is not included) |
| `LICENSE`, `THIRD_PARTY_NOTICES.md`, `LICENSES/` | MIT (copyright 2026 HuddlingClub); three.js (MIT) and fonts (SIL OFL 1.1) |
| `CHANGELOG.md`, `VERSION` | release history; the release version is separate from the engine version |
