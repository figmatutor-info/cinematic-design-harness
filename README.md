# Cinematic Design Harness

**Public beta 0.1.0-beta · engine 2.0.0** · [한국어](README.ko.md)

Describe a presentation in plain words and Claude builds it as a **cinematic, interactive piece**: real-time 3D scenes,
moving typography, camera moves, transitions and sound, all in **one HTML file** that opens in a browser. You do not
need to code or know how the harness works inside.

![Hero frames from the "From Ink to Intelligence" look development](docs/demo/hero_grid.jpg)

*Frames rendered by the engine for a demo made with this harness ([about the demo](docs/demo/README.md)).*

## Contents

1. [What it makes](#1-what-it-makes)
2. [Get started](#2-get-started)
3. [Write your request: three levels](#3-write-your-request-three-levels)
4. [Production modes](#4-production-modes)
5. [What you receive](#5-what-you-receive)
6. [Demo](#6-demo)
7. [Questions](#7-questions)
8. [For developers](#8-for-developers)
9. [Status, limitations, feedback](#9-status-limitations-feedback)
10. [Reference](#10-reference) · [License](#license)

## 1. What it makes

- **One HTML file.** Double-click it and it plays in a modern browser, offline, with nothing to install. It can also run
  inside Claude as an Artifact.
- **Real-time and interactive.** Press → / Space or click to move forward, ← to go back (scenes play in reverse), A to
  autoplay, M for sound.
- **Video and stills too.** The same file can be exported to MP4 (16:9 or 9:16) and to high-resolution images.
- **Built with a method, not a template.** Every piece gets its own concept, look and storyboard.

**What Claude does for you automatically.** You never need to write any of this in your request; it is built into the
Skill:

- follows the harness's internal production process and design method (playbook) and its engine documentation
- builds on the frozen engine (Runtime V2) and never rewrites it; uses the ready-made kits for charts, interfaces,
  icons, typography, camera and sound
- proposes creative directions and a storyboard before building anything
- renders key frames with the real engine and improves the look from those images
- runs automatic checks (technical, visual, audio) and at least two rounds of refinement
- exports video or images when you ask, and delivers an interactive preview plus the standalone HTML file

It also aims at a default quality bar, chosen to fit your topic: a strong hook in the first 3 seconds, an original
visual metaphor, kinetic typography, cinematic camera and transitions, changes of space, scale and material, an
unexpected visual reversal, a high graphic-design finish, and never a static slideshow.

## 2. Get started

### Option A — Install the Claude Skill (recommended)

**claude.ai or the Claude desktop app**

1. Download `cinematic-design-harness-skill-v0.1.0-beta.zip` from [Releases](https://github.com/figmatutor-info/cinematic-design-harness/releases). Do not unzip it.
2. Settings → Capabilities: turn on **code execution** (file creation). The Skill needs it.
3. Customize → Skills → **+** → Upload a skill → choose the ZIP, then switch the skill on.
4. Open a new chat and type a request (examples below). That is all.

**Claude Code**

```bash
mkdir -p ~/.claude/skills
unzip cinematic-design-harness-skill-v0.1.0-beta.zip -d ~/.claude/skills/
# or: git clone https://github.com/figmatutor-info/cinematic-design-harness.git ~/.claude/skills/cinematic-design-harness
```

### Option B — Attach the standalone ZIP (no install)

1. Download `cinematic-harness-v2-standalone-v0.1.0-beta.zip` from Releases.
2. Open a chat with code execution turned on and attach the ZIP.
3. Start with one line, then add your request:

```
Use the attached Cinematic Harness ZIP and follow its START_HERE_V2.md.
<your request: one sentence, a brief, or an art direction>
```

Both options produce the same results. Option A needs no first line and works in every new chat; Option B needs the ZIP
attached each time.

More detail: [install guide (Korean)](docs/guide/INSTALL.ko.md).

## 3. Write your request: three levels

Pick the level that matches how much you want to decide yourself. Every example below is a code block: copy it, then
replace the parts in angle brackets.

| Level | You write | Claude decides | Freedom for Claude | Your control | Good for |
|---|---|---|---|---|---|
| 1 · One sentence | a topic, maybe a length | concept, metaphor, look, structure, length if missing | highest | lowest | exploring, a quick first version |
| 2 · Project brief (recommended) | topic, content, audience, language, length, ratio, style, deliverables | concept, metaphor, storyboard, look, within your brief | high | medium | most projects |
| 3 · Art direction | the brief plus message, metaphor, storyboard, colours, type, materials, light, camera, motion, sound, references, interaction | only what you leave blank; it flags conflicts instead of overriding you | low | highest | when you already have a clear vision or a brand to follow |

**Design requirements are optional.** They let you steer the result more precisely. Leave them out and the built-in
quality bar still applies.

> Examples marked "prompt example" show what to type. They have not been produced as finished pieces. Verified results
> are in the [Demo](#6-demo) section.

### LEVEL 1 — One sentence

No knowledge of the harness needed. *Prompt example:*

```
Make a 30-second cinematic interactive presentation that shows the change of scale, from the microscopic world to the vastness of the universe.
```

Claude writes the brief itself, tells you what it assumed (audience, language, ratio), and shows three directions.

### LEVEL 2 — Project brief (recommended)

**Blank template — copy and fill in:**

```
Make a cinematic interactive presentation.

Project brief
- Topic:
- Content:
- Audience:
- Language:
- Length:
- Aspect ratio:
- Style:
- Deliverables:

Design requirements (optional)
-
-
-

Process
- Propose the creative direction first, and move to the next production stage after I approve it.
```

**Filled example — The Scale of Everything** *(prompt example):*

```
Make a cinematic interactive presentation.

Project brief
- Topic: The Scale of Everything
- Content: The change of scale, from the microscopic world to the vast universe
- Audience: Product designers
- Language: English
- Length: 30 seconds
- Aspect ratio: 16:9
- Style: Experimental graphic design and cinematic 3D motion
- Deliverables: Interactive HTML presentation, MP4

Design requirements
- A strong visual hook in the first 3 seconds
- An original visual metaphor
- Dramatic changes of scale and space
- Kinetic typography
- An unexpected visual reversal
- Cinematic camera work and transitions
- A high level of graphic-design finish

Make real-time, interactive cinematic content that the viewer controls, not a PowerPoint or a static slideshow.
Plan the concept and staging independently, using the harness's design method.
Propose the creative direction first in English, and move to the next production stage after I approve it.
```

The design requirements here repeat items of the built-in bar to show how to emphasise them; you can write your own or
leave the section out.

### LEVEL 3 — Expert art direction

**Blank template — copy and fill in (leave any line empty to let Claude decide it):**

```
Make a cinematic interactive presentation.

Project brief
- Topic:
- Content:
- Audience:
- Language:
- Length:
- Aspect ratio:
- Style:
- Deliverables:

Art direction
- Core message:
- Visual metaphor:
- Storyboard (per scene: time, what we see, on-screen text):
  1.
  2.
  3.
- Color palette:
- Typography:
- Objects and materials:
- Lighting:
- Camera framing and movement:
- Motion and transitions:
- Sound:
- References (qualities to take, not to copy):
- Interaction:

Process
- Check this art direction for conflicts first, then show me look-development frames before the full build.
```

**Filled example — The Scale of Everything, directed** *(prompt example):*

```
Make a cinematic interactive presentation.

Project brief
- Topic: The Scale of Everything
- Content: The change of scale, from the microscopic world to the vast universe
- Audience: Product designers
- Language: English
- Length: 30 seconds
- Aspect ratio: 16:9
- Style: Experimental graphic design and cinematic 3D motion
- Deliverables: Interactive HTML presentation, MP4

Art direction
- Core message: Every design decision is made at a scale. Change the scale and the problem changes.
- Visual metaphor: A single pixel is the doorway. The camera dives into it, then pulls back through every scale to a galaxy, which turns out to be pixels again.
- Storyboard:
  1. 0-3 s, Hook: black; one white pixel pulses at the centre, labelled "1 px". The camera rushes in and the pixel splits into three RGB subpixel bars that fill the frame.
  2. 3-9 s, Micro: through the green subpixel into a lattice of silicon atoms; a scale counter runs from 10^-6 m to 10^-10 m; the word SMALL is assembled atom by atom.
  3. 9-17 s, The long pull-back: one continuous dolly out, atoms to chip to phone screen to hand to desk to a city grid at dusk; the counter climbs to 10^4 m; every power of ten changes material (glass, aluminium, wood, concrete).
  4. 17-25 s, Macro: city lights become the night side of a planet, then orbits drawn as hairlines, then a galaxy of particles; the word LARGE grows past the edges of the frame.
  5. 25-30 s, Reversal: the galaxy's particles snap into a perfect pixel grid; the universe was on a screen all along. End line: "Every design decision has a scale."
- Color palette: deep space #05060A (background), signal white #F2F1EC (type and the pixel), subpixel red #FF3B30, green #34C759, blue #0A84FF (scenes 1 and 5 only), city amber #FFB547 (scene 3 only), hairline grey #8A8F98 (labels, orbits)
- Typography: Inter ExtraBold for SMALL and LARGE, Inter Light for captions, IBM Plex Mono for labels and the scale counter
- Objects and materials: pixel as an emissive square; subpixels as glowing glass bars; atoms as soft specular spheres; phone in brushed aluminium and glass; city as blocks with lit windows; planet with procedural night lights; galaxy as a particle field
- Lighting: one cool key light in the micro world; only practical light in the middle (screen glow, windows); no lights in space, only glowing objects
- Camera framing and movement: one continuous log-scale dolly as the spine of the piece, always on the centre axis; narrow lens in the micro world, wide in space; a slight roll only in scene 4
- Motion and transitions: no cuts except one pixel-matched portal at 25 s (galaxy to pixel grid); the counter ticks continuously; ease out longer than in
- Sound: a low drone that rises in pitch with the scale; a soft tick on each power of ten, in the drone's key; half a second of silence before the reversal, then one chime
- References: Powers of Ten (Charles and Ray Eames, 1977) for the continuous zoom by a constant factor; Swiss typographic posters for the strict grid and mono labels. Do not copy their shots or layouts.
- Interaction: right arrow, Space or click moves to the next scene; left arrow plays the zoom backwards; A autoplays all 30 seconds; the pointer tilts the camera slightly

Process
- Check this art direction for conflicts with the engine first, then show me look-development frames for scenes 1, 3 and 5 before the full build.
```

## 4. Production modes

| Mode | What happens | How to ask |
|---|---|---|
| **Staged approval** (default) | Claude stops twice for your decision: after the three creative directions, and after the look-development frames. | nothing special, or say "wait for my approval" |
| **One-stop** | Claude goes from brief to finished piece without stopping, chooses the direction itself and logs why. | "without stopping for approval", "end to end" |
| **Revise an existing result** | Claude changes only what you ask and redoes only the work that change needs. | describe the change; in a new chat, attach the checkpoint ZIP or the HTML |

**Staged approval** *(prompt example):*

```
Make a 45-second cinematic presentation about how maps changed the way we find our way.
Show me three directions first, then the look-development frames, and wait for my approval at each step.
```

At each stop, reply with a choice and any changes, for example: `Go with B, but use A's colours.`

**One-stop** *(prompt example):*

```
Make a 30-second cinematic presentation about the history of the color blue.
Go end to end without stopping for approval: choose the direction yourself and log why,
run QA with at least two refinement passes, and deliver the HTML and a 1080p MP4.
```

**Revise — a small change in the same chat** *(prompt example):*

```
In the presentation you just made, change the last line to "Design is choosing a scale."
and make scene 2 one second shorter.
```

**Revise — a bigger change in a new chat** *(prompt example; attach the checkpoint ZIP or the HTML):*

```
Here is the checkpoint ZIP of a presentation made with Cinematic Design Harness.
Scene 3: turn the city into a coastline at night. Show me before and after frames first.
```

Claude sizes the work to the change. Text, colours or timing are rebuilt and checked on the affected frames only, with
no full re-render. A new look for one scene re-renders that scene. A new direction or structure goes back to the
direction stage and asks you again.

## 5. What you receive

| File | What it is | How to use it |
|---|---|---|
| `presentation.html` | the finished piece, one self-contained file | open in Chrome, Edge, Safari or Firefox; → / ← / A / M |
| Interactive preview | the same file shown inside Claude, where the app supports it | click through it in the chat |
| `video.mp4` (if asked) | 16:9 or 9:16 recording, picture and sound in sync | share or edit like any video |
| Look-development frames | PNG key frames rendered by the engine | review the look before the full build |
| Report | decisions, quality checks, what was and was not verified | read before you share the piece |
| Checkpoint ZIP | the project source and state | attach it to a new chat to make changes later |

## 6. Demo

**From Ink to Intelligence — look development** *(verified result).* Five worlds of a 60–90-second English piece on how
type turned into light, rendered by the engine: the six frames at the top of this page, two playable HTML files and two
MP4 recordings attached to the [release](https://github.com/figmatutor-info/cinematic-design-harness/releases), and the
full source in [`examples/from-ink-to-intelligence`](examples/from-ink-to-intelligence/README.md). It shows the
look-development stage, not a finished piece. Details: [docs/demo](docs/demo/README.md).

## 7. Questions

**Why does Claude stop and ask me things?** Staged approval is the default, so you can steer before time goes into the
build. Ask for one-stop mode if you prefer not to be asked.

**How long does it take?** It depends on the length and on the environment. Frames are rendered in software inside
Claude's sandbox, so look development, checks and video export take a while. Claude runs long steps in the background
and saves checkpoints, so work can continue in the next message.

**Claude says it cannot render frames here.** Some environments lack the headless browser the renders need. Claude
checks this at the start, still builds the HTML, and tells you which steps it skipped. Claude Code on your own computer
has the full pipeline.

**Can the text be in Korean?** Yes. Korean is set in Pretendard, with only the characters you use embedded.

**Will it look the same on every computer?** It was verified in headless Chromium with software rendering. Real-GPU
performance, Safari and Firefox have not been verified yet; please report what you see.

**Can I change it later?** Yes. Keep the checkpoint ZIP (or at least the HTML) and use the revise mode.

## 8. For developers

| Capability | Needs |
|---|---|
| Build the HTML | Python 3.8+, Node 18+ |
| Korean text | `fonttools`, `brotli` |
| Engine-rendered frames, QA, MP4 | Playwright + Chromium |
| MP4 encoding | ffmpeg |

`python3 tools/env_check.py` reports what the current environment supports and verifies the frozen runtime.

**File roles**

| File | For | Role |
|---|---|---|
| `README.md`, `README.ko.md` | people | install and usage guide (same content in English and Korean) |
| `SKILL.md` | Claude | master production guide: defaults, quality bar, modes, delivery |
| `START_HERE_V2.md` | Claude | internal production process, step by step; the entry point when the ZIP is attached |
| `references/` | Claude | input types, modes, gate messages, environments |
| `CLAUDE.md` | Claude Code | only for sessions working inside this repository (maintenance); not in the Skill or ZIP |
| `docs/playbook/`, `docs/ENGINE_API_*.md`, `docs/KITS.md` | Claude and developers | design method and API |
| `docs/guide/` | people | install, usage, update and maintenance guides (Korean), example prompts, known limitations |

**Repository layout**

| Path | What |
|---|---|
| `runtime-v2/` | frozen engine 2.0.0 (bundles three.js r187), font pack, Artifacts template, `MANIFEST.json` hashes |
| `runtime-v1/` | frozen engine 1.0.0, kept byte-identical for compatibility and regression |
| `kits/` | optional kits: camera, typography, geometry, dataviz, ui, icons, sound (hash-verified) |
| `fonts/`, `LICENSES/` | Pretendard sources and all font / three.js licenses |
| `templates/starter.js` | starter presentation |
| `tools/` | `harness.py` driver, `assemble_v2.py` assembler, `qa/`, `export/`, `env_check.py`, `extract_presentation.py` |
| `engine-src/`, `build/`, `tests/` | engine source, build and verification decks (maintainers) |
| `scripts/` | release packaging (`build_release.py`) and verification (`verify_release.py`) |
| `examples/` | source of the demo |

Releases are built from this repository: `python3 scripts/verify_release.py --smoke`, then
`python3 scripts/build_release.py --demos`. See [update and maintenance (Korean)](docs/guide/UPDATE.ko.md) and the
[release checklist](docs/guide/RELEASE_CHECKLIST.md).

## 9. Status, limitations, feedback

This is a **beta**. Verified: the frozen runtime's regression and self-tests in headless Chromium with software WebGL
(`docs/STATUS.md`), and this release's packaging checks (structure, hashes, paths, builds from the packaged Skill). Not
yet verified: real-GPU performance, Safari and Firefox, full behaviour in the Artifacts runtime, and Skill triggering
across products. Known limits: [docs/guide/KNOWN_LIMITATIONS.md](docs/guide/KNOWN_LIMITATIONS.md).

Report problems with the [bug report](https://github.com/figmatutor-info/cinematic-design-harness/issues/new?template=bug_report.yml)
form and ideas with the [feature request](https://github.com/figmatutor-info/cinematic-design-harness/issues/new?template=feature_request.yml) form.

## 10. Reference

Inspired by **[The Last Boring Slide](https://claude.ai/artifact/Cy2d8Vn63CnzCtonA1LSah)**, a 13-scene, hand-crafted
WebGL presentation. The engine and the method were developed by analysing it as a quality benchmark and implementing
them independently (see `docs/CINEMATIC_PLAYBOOK_V1.md` §0). No code, images, audio or text from it are included in this
repository.

## License

The harness is released under the [MIT License](LICENSE), copyright 2026 HuddlingClub. Bundled third-party components
keep their own licenses: three.js (MIT) and the fonts Inter, Fraunces, IBM Plex Mono, Arimo, Pretendard (SIL Open Font
License 1.1). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
