# CINEMATIC_PLAYBOOK: making presentations that feel like cinema with this engine

This is a standalone method for a Claude instance (or a person) building a **new** cinematic presentation on the frozen
engine. It needs no other context.
- Engine mechanics: `ENGINE_API.md`.
- A working skeleton: `template/presentation.js`.

The method is style-agnostic. It works for sophisticated motion graphics, editorial design, abstract data visualization,
photographic or cinematic 3D environments, and spatial typography, alone or in combination. The worked example ("Leave
Room", §15) is **one** answer to **one** brief, so don't reuse its calendar, wall, sunlight, warm palette or ending.

The method in one line: **argument → metaphor with a consequence → persistent objects → motivated light, camera,
transitions and sound → measured QA.** The engine is not the bottleneck; judgment is.

---

## 0. The bar, and the gap to close

This engine was inspired by a 13-scene, hand-crafted WebGL presentation
([The Last Boring Slide](https://claude.ai/artifact/Cy2d8Vn63CnzCtonA1LSah)), analysed as a benchmark and implemented independently. Measured against it, the engine
reaches technical parity: pixel-matched portals, per-glyph type, post stack, procedural audio, seekable beats. A first
original benchmark built on it reached parity in **method**: argument, metaphor, continuity, motivated light, pacing.
It did **not** reach parity in **craft density**:

| Craft dimension | What the reference does | What a first attempt typically does |
|---|---|---|
| Type as a character | Text is selected, deleted, retyped, bent, extruded, sampled into particles; the interface itself narrates | Type is captions: correct but passive |
| Style density | One idea is re-art-directed in ~10 distinct visual languages within seconds (a montage of treatments) | One visual language per scene |
| Bespoke props and models | Hand-tuned geometry, materials and shaders per scene | Box-built props that read as low-poly up close |
| Camera rides the data | Camera keys carry a "follow the data" channel; log-space dollies; x/y/look/fov on separate curves | One rail, uniform easing |
| Music grows out of the UI | Interaction sounds are pitched into the score's key; a figure densifies with each click | Sound design and music are separate layers |
| Callbacks across scenes | Snapshots of earlier scenes reappear as objects later | Each scene stands alone |
| Variety of worlds | Office → tower → ocean → swarm …, each with its own grade and grammar | Two or three worlds |

**Close the gap deliberately.**
- Budget time per scene for bespoke props and shaders.
- Give at least one scene a style montage.
- Let type *do* things.
- Pitch your sound effects to your pads' key.
- Plan one callback.

The engine supports all of these (§11).

---

## 1. Understand the topic

Before any visual idea, write down:

1. **Audience:** who will watch, and what do they already believe?
2. **Setting:** live talk with a presenter (manual beats, notes) or self-running (autoplay holds)? Screen size? Sound on?
3. **Length:** about 30–60 s of autoplay per idea; a full talk chains several ideas.
4. **Raw material:** the facts, numbers, quotes, product, data series. Collect the real ones. Never invent statistics
   or quotes and present them as real; if numbers are illustrative, label them so.
5. **Constraints:** brand colours, fonts, language (Korean, Japanese or Chinese text needs the `systemCJK` tokens), and
   accessibility (no rapid flashing; captions readable at 1280×720).

If the user gives only a topic, infer reasonable answers, state them in one short paragraph, and proceed. Ask only when
an answer would change the whole concept.

## 2. Define the central argument

A cinematic sequence is **a claim made physical**. Write the claim in one sentence that a sceptic could disagree with:
- Weak: "Our platform's features."
- Strong: "Most of our users' time is spent waiting, not working."

Then write:
- **The conventional version:** how the claim would normally be shown (bar chart, bullet list, product screenshot).
  This is often your opening, because the sequence earns its spectacle by leaving the expected place. It is not
  mandatory: a piece can open cold, in the middle of the metaphor.
- **The reversal (at most one):** the moment the audience re-reads what they saw. A second reversal turns the piece
  into a trick.
- **The payoff:** the single image and line you want remembered.

**Test:** if you can describe the sequence without saying what it argues ("a cool space with particles"), there is no
argument yet.

## 3. Develop original visual metaphors

### 3.1 Find the metaphor in the information's shape, not its topic
Good metaphors come from what the data already *looks* like, so the audience recognizes the change without
explanation.

| Shape of the information | Candidate metaphors (pick none blindly) |
|---|---|
| grid of rectangles (calendar, table, dashboard) | masonry, shelving, city blocks, windows, keyboard, pixels |
| line over time | ridge, coastline, skyline, tide line, wire, contrail, crack |
| tree / hierarchy | delta, roots, wiring, lightning, coral |
| funnel / conversion | hourglass, canyon, sieve, lens |
| percentage / fill | water in a vessel, light in a room, sand, charge, eclipse |
| queue / backlog | pile, sediment, overflow, traffic, a stack that topples |
| network | constellations, mycelium, transit map, weave |
| comparison of two | scale, tug of war, shadow vs object, reflection |
| text itself | type as material: carved, stacked, poured, typed, erased, sampled into particles |

### 3.2 Write the metaphor as a mapping table, and test it under action
`X = A · Y = B · Z = C`. For every operation in your story ask "what physically happens to A?". If an operation has
no physical meaning, the metaphor will break mid-sequence.

### 3.3 Demand a consequence, not just a likeness
"A calendar looks like a wall" is decoration. "So no light gets in" is an argument. Good consequence carriers are things
everyone already knows how to read: **light, gravity, water, heat, sound, growth, decay, balance, pressure.**

### 3.4 Generate, then cut
Produce 5–8 candidate metaphors in a list, score each from 1 to 5 on: recognizable from the data's shape · has a
consequence · can be acted on · fits a distinct visual style · buildable in the engine. Pick one.

**Reject a metaphor if:**
- it needs a caption to be understood;
- it is a stock image (lightbulb, rocket, puzzle, handshake, gears);
- nothing can happen to it;
- you are mixing two at once.

**Originality rule:** do not recreate an existing presentation, film or game: its storyline, assets, characters or signature
look. Do not re-skin this package's examples.

## 4. Design a coherent visual identity

Choose a **style family** first, then make every decision serve it. The engine has no house style.

| Style family | Typical engine tools | Notes |
|---|---|---|
| **Motion graphics** (flat or 2.5D, bold colour, kinetic shapes) | `SharedDrawing` (Canvas2D), `Quad`, per-glyph `animate`, `spatial.*`, transitions `flaps`, `slam`, `line`, `tear` | Rhythm and easing are the craft: overshoot (`ease.outBack`, `spring`), stagger, hard cuts on beats |
| **Editorial design** (grid, serif/sans pairing, whitespace, print feel) | `ctx.text` with `maxWidth`, `leading`, `tracking`; rich runs; `fold`, `wash`; `post` with grain and low contrast | Typography carries it; restraint; one accent colour |
| **Abstract data visualization** | `dataviz.*` in `SharedDrawing`, `InstancedField`, `geometry.ribbon` and `tube`, custom `gfx.pass` fields | Every mark must encode data; motion = change in data |
| **Cinematic environments** | `litMaterial` with `light`/`fog`, custom passes (volumetrics, sky), `Rail`, `PlanarReflection`, `MotionBlur`, `post` with bloom, halation, grain | One motivated key light; HDR plus a shoulder tone curve; darkness with a floor |
| **Spatial typography** | `TextBlock.in3D`, depth-tested glyphs, `spatial.onPath`, ribbons, raymarched SDF passes | Words are objects in space; the camera reads them like a reader |

**Identity sheet** (write it before coding; keep it in the storyboard):
- **Palette.** 3–5 colours with roles (ground, ink, accent, light). One colour should *travel* across scenes and carry
  meaning.
- **Typography.** At most two families plus one mono for data. The register shift (e.g. "tool" font → "voice" font) can
  mark the reversal. The embedded families are Inter, Fraunces, IBM Plex Mono and Arimo (Arial-metric); for other faces,
  embed woff2 data URLs via `fontFiles`.
- **Materials.** One per idea. Quiet surfaces, loud light; or flat fills with crisp edges for graphic styles.
- **Lighting.** A single motivated source per scene (sun, lamp, screen, projector); for 2D, a value structure.
- **Camera grammar.** Locked, drifting, craning or tracking. Speeds and heights.
- **Grade.** The `ctx.post.run` settings per scene: tone curve, contrast, temperature, grain.
- **Sound palette.** Room tone, the event sounds' material (glass, paper, stone, synth), and the musical key.

## 5. Create a scene-by-scene storyboard

Use a few scenes (3–5 per idea); each scene is one world with one visual language. A useful default arc:

1. **Convention or cold open.** Establish the expected, or drop straight into the world.
2. **Turn.** The frame is revealed to be something else (often a pixel-matched portal).
3. **Consequence.** Something *happens* to the metaphor that makes the argument visible. Give it about half the runtime.
4. **Payoff.** One resolving image plus a short line. It can be 2D, 3D, typographic, silent: whatever lands it.

Other valid arcs: a montage of treatments that converges on a line; one continuous camera move; a data story that
zooms from overview to individual; a typographic monologue.

**Storyboard format** (one table per scene):

| Beat | dur / hold | Composition (subject, framing, palette) | Motion | Type | Sound | Transition out |
|---|---|---|---|---|---|---|

Also write a **continuity map**: the list of objects that persist across scenes and how they change. Example form:
"rectangles: tiles → blocks → holes → light patches → highlighted cells".

## 6. Plan beat-level choreography

- **One idea per beat.** A beat is one change the audience can name. Several simultaneous motions are fine if they
  express the same change.
- **Choreograph in seconds** inside beats with `s.win(i, t0, t1, ease)`: write a cue sheet ("0.4–1.2 title rises;
  1.0 tick; 1.6–3.0 line draws").
- **Tension accelerates, release decelerates:**
  - Repeated events get closer together (1.0 → 0.8 → 0.6 s).
  - Before the decisive event, hold still (1–2 s).
- **Silence and stillness are beats.** A held frame after a big event is where understanding happens.
- **Hold the payoff** for 3–4 s with nothing new.
- **Exact end states:** at `p = 1` every element must be in its final state (needed for portals and seeking).
- **Autoplay holds** (`hold`) set the reading time. Captions need about 0.3 s per word plus 1 s.

## 7. Select motivated transitions

A transition is a sentence in the argument, not punctuation. Default to `fade` or a hard cut (beats inside one scene);
use a designed transition only when its physical meaning matches the story beat.

| Transition | Means | Use when | Avoid when |
|---|---|---|---|
| `portal` / `portal-in` | "this was always a surface in a world" | 2D → 3D reveal; the slide becomes an object | nothing of the old frame exists in the new world |
| `portal-out` | the new frame appears as a surface inside the old world | zooming *into* a screen, a window or a page | the old world is finished |
| `daybreak` | light overwhelms, then condenses | a world's light *becomes* the next page; resolution | the next scene is dark or tense |
| `fold` | paper is handled and placed | documents, letters, maps, the frame becomes an object that lands (`anchor`) | lit 3D scenes (reads as papercraft) |
| `wash` | wet media, dissolution, cleansing | memory, softening, time | hard data |
| `flaps` | mechanical information display | departures, counts, status, rhythm | intimate moments |
| `slam` | impact, interruption | a hard fact lands; reversal | calm passages |
| `line` | collapse to essence, then reopen | reduction, signal, "it comes down to…" | when nothing is reduced |
| `tear` | rupture with the previous frame | breaking from a convention | gentle progressions |
| `fade` | time passes, no relation | chapter breaks | anything you want to feel connected |

- **Motivate transitions with an in-world event:** a click, the sun reaching full glare, a hand turning a page. Put a
  sound cue on the transition's peak.
- **Use two or three designed transitions per piece, not all of them.** A tour of transitions is the most common
  failure of engine-made decks.

## 8. Design spatial typography

- **Text has a role.** It is either **narrator** (2D layer after `post.run`, ungraded, in a fixed zone) or **world**
  (inside a `SharedDrawing` or `in3D`, lit and graded with the scene). Never mix the two in the same zone.
- **Captions are spoken:** at most 7 words, sentence case, one per beat, arriving 0.3–0.6 s *after* the image event.
  Captions that describe the image mean the image failed.
- **The type zone needs calm.** Check every keyframe: a dark or flat area behind captions. Move the camera, not the
  caption.
- **Reveal speed matches meaning:** by word at speaking pace; by glyph only for a title that deserves the moment;
  `type` style for interfaces.
- **Type as material (closes the craft gap):** per-glyph `animate` (dx, dy, rot, blur, clip, colour), `spatial.lens`,
  `spatial.disperse`, `spatial.onPath`, text in 3D, text sampled into instanced particles (draw a word into a canvas, sample
  its pixels, feed an `InstancedField`), SDF text raymarched in a `gfx.pass`, interface metaphors (caret, selection box,
  retyping with `E.typed`/`E.erased`).
- **Keep the "conventional" slide's type ordinary** (`arial` tokens, default sizes) when the subversion depends on a
  believable convention.

## 9. Create high-quality geometry, materials and lighting

**Composition (every frame):**
- **One subject.** One brightest, sharpest, highest-contrast element per frame. Squint at a thumbnail to check.
- **Negative space.** At least ~30% of a key frame calm.
- **Thirds in 3D, considered symmetry in 2D.** Centred 3D reads as a tech demo.
- **Depth layers.** A foreground object, a midground subject and a background in 3D shots. Without a foreground, 3D
  reads as a backdrop.

**Geometry:**
- **Silhouette first.** Props must read as silhouettes before they are lit.
- **Bevel and break edges.** Pure boxes read as placeholders. Use `geometry.extrude` with a profile, `lathe`, `tube`,
  `merge` of several parts, `deform` for organic variation, instancing for multitudes.
- **Detail at camera scale.** Seams, edge darkening and floor mottling matter at eye height; micro-detail drowns in
  grain.

**Materials:**
- **One material per idea.** Values (albedo) mid-to-dark; let light do the contrast.
- **Fake what matters in `surface`:** edge wear (`dot(n, v)`), grime (`fbm2(vW.xz)`), emissive accents, procedural stripes
  (`fract(vUv.x * k)`).

**Lighting:**
- **One motivated key.** Direction and colour are story decisions.
- **The amount of light can be the data.** Map a quantity to light, opening, bloom or haze; every frame then carries
  information.
- **Darkness needs a floor.** Ambient around 0.015–0.03 linear and one readable edge; pure black reads as a broken
  frame.
- **Volumetrics only through apertures.** A shaft through a gap is a story; haze everywhere is fog.
- **HDR, then shoulder.** Let lights exceed 1.0 and use `tone: 'shoulder'` or `'aces'`. Lower the bloom when a large
  bright area fills the frame.

**Camera:**
- **The camera is a person.** Walking speeds (0.3–1 m/s), eye height (1.4–1.7 m) for environments. Orbits and
  fly-throughs read as a "3D demo" unless the style is explicitly graphic.
- **Move only to reveal the next subject**; a hold after a move is a full stop.
- **Ease out longer than in.** Dolly distance in **log space**. Put x, y, look and fov on separate curves.
- **Ride the data** when there is data: offset the camera by the value it is reading.
- **Handheld only as breath** (≤ 1–2 cm), and zero at pixel-matched hand-offs.
- **Stay inside your set.** One-sided walls vanish from behind; clamp rails to the set's bounds.
- **Every aspect ratio.** `framing.fovForAspect`, fill `view.x0..x1`, and re-layout in `resize`.

## 10. Design sound and motion rhythm

- **Plan the sound arc in the storyboard**, mirroring the image arc (e.g. busy → silent → harmonious).
- **Every physical event gets a sound with weight** (a stone grind, a thud far away). UI events get dry, small sounds.
- **Musical events are earned.** E.g. one note per success, a chord that completes on the payoff. Pitch tonal sound
  effects to the pad's key (`ctx.sfx(name, { pitch })` with just-intonation ratios: 1, 9/8, 5/4, 3/2, 5/3, 2).
- **Room tone, always.** A quiet bed (`dsp.loopNoise`, `loopPad`) under every scene; true digital silence sounds broken.
- **Sync:** sounds fire through `Cues` at the visual event, and transition cues are pre-synced by `soundPack()`.
- **Rhythm:** alternate density and air. A sequence that never pauses has no accents.

## 11. Implement scenes using the existing engine

Work **only** in the presentation file. The engine is frozen.

1. Start from `template/presentation.js` (copy it). It contains a working 2D scene, a pixel-matched portal into a 3D
   scene (custom pass, instanced GPU-animated geometry, spatial type, rail camera, post), a typographic end scene, and an
   audio design.
2. Replace the content scene by scene. Keep the mechanics:
   - set state from `s` in `update`;
   - fire one-shots through `Cues`;
   - finish 3D with `post.run`;
   - follow the portal recipe exactly (`ENGINE_API.md` §10).
3. Put art-direction tokens at the top (palette, K, fonts) and shared drawing functions in one place, so the persistent
   objects are drawn by the same code everywhere.
4. Derive geometry from data (one data array → 2D drawing, 3D blocks, captions), never from copies.
5. **Recipes that close the craft gap:**
   - **Style montage:** one scene, N beats, each beat re-draws the same word or object in a different treatment
     (different `SharedDrawing` function or per-glyph animation), with hard cuts on the beats.
   - **Particles from text or shape:**
     1. Draw a word into an offscreen canvas.
     2. Sample the filled pixels into positions.
     3. Build an `InstancedField` and lerp from scattered to formed with `s.win`.
   - **Callback:** read `ctx.snapshots['earlier-scene']` as a texture on an object in a later scene.
   - **Raymarched hero object:** `gfx.pass` + `E.SDF` + `E.CAMERA_RAY` + `E.DEPTH`, depth-composited with raster
     geometry (`ENGINE_API.md` §7).
   - **Data-riding camera:** `rail.sample(...)`, then `pose.pos.y += valueAt(head) * k`.
   - **UI as narrator:** caret blink (`Math.floor(s.t * 2) % 2`), selection box (a `Quad` with `radius`, animated
     `set`), `E.typed`/`E.erased`, and a `key` sound per character via `Cues`.
6. Assemble often (`python3 tools/assemble.py presentation.js -o out.html`) and run the self-test after every scene.

## 12. Perform visual and technical QA

Run every pass; record findings and fixes in a short QA log.

**Technical:**
1. **Assembler lint:** no imports, no TypeScript, `node --check` passes.
2. **Self-test (`?selftest`):** zero errors; every portal `pixelMatched` (≤ 2/255); no unintended blank frames.
3. **Simulated real autoplay** (`node tools/smoke-test.mjs out.html --autoplay`): it runs to the end and stops. Seeks
   jump to final states, so **mid-beat bugs appear only here.**
4. **Aspect ratios:** 16:9, 4:3 and portrait (`?headless&size=450x800`). Is the content inside the frame? Is the
   camera inside the set?
5. **Back navigation** through every transition (← key) lands on the previous scene.

**Visual** (contact sheet: `--frames dir`, then look at every frame):

6. **Squint test per keyframe.** One subject? Calm caption zone? Readable at 1280×720?
7. **Story-by-captions test.** Read only the captions and keyframes: is the argument clear?
8. **Pacing.** Watch at real speed and imagine 2× speed. Holds long enough? Is the payoff held?
9. **Sound pass with eyes closed.** Can the story be followed by ear? (Headless tests can't judge this; say so.)
10. **At least two refinement passes:** fix, re-capture, compare.

**Failure patterns checklist:**

| Pattern | Symptom | Fix |
|---|---|---|
| Feature tour | every transition and effect appears once | keep the 2–3 that carry meaning |
| Spectacle without argument | beautiful, but nobody can say what it meant | write the claim; cut beats that don't serve it |
| Explaining captions | text describes the picture | rewrite as consequence, or delete |
| Swapped objects | the 3D scene uses look-alikes of the 2D content | derive both from one data module / drawing function |
| Hand-off pop | one-frame jump at a portal | same key/function; nothing in front; `amount: 0`; ramp with `enter` |
| Demo camera | orbits, centred 3D, constant speed | eye height, thirds, ease-out, purpose per move |
| Black frames | darkness reads as broken | ambient floor plus one readable edge |
| Bloom soup | everything glows | lower the bloom when bright areas are large |
| Everything moves | no calm area | negative space; one subject per beat |
| Placeholder props | boxes read as low-poly | bevels, merges, profiles, surface detail, or keep them in silhouette |
| Camera leaves the set | slivers of void at frame edges | clamp rails to bounds |
| Seek-only testing | crashes during real playback | `--autoplay` |
| Payoff too short | the end leaves before it is read | hold ≥ 3 s |
| Style monotony | every scene looks the same | one style family per world; a montage beat |

**Honesty in reporting.** State what was verified and how:
- local headless browser with software WebGL;
- emulated artifact viewer;
- real artifact runtime;
- real GPU;
- listening.

Never claim a level you did not test.

---

## 13. Deliverable checklist for each new presentation

- [ ] One-sentence argument, conventional version, reversal, payoff
- [ ] Metaphor mapping table, plus the rejected alternatives
- [ ] Identity sheet (palette roles, type, materials, light, camera, grade, sound)
- [ ] Storyboard tables plus continuity map
- [ ] `presentation.js` (only file written), assembled HTML
- [ ] Self-test report, autoplay result, contact sheet
- [ ] QA log with at least two refinement passes
- [ ] List of unverified behaviour

## 14. Engine facts worth remembering

- **Design space** 1920×1080, y down; the visible area grows on other aspects.
- **Linear HDR in 3D → `post.run` → sRGB.** 2D layers after it are ungraded.
- **Portals:** same drawing key and function · `viewSurface` · `fillDistance` · unlit · `amount: 0` at `enter = 0` ·
  nothing in front · `portal.in` with `FULL_QUAD` at `enter <= 0`.
- **litMaterial hooks:** vertex hooks use `iData`; fragment hooks use `vData`/`vInst`.
- **Beat 0 runs during the incoming transition.** Gate hand-off-sensitive motion with `s.enter`, or give beat 0 a `delay`.
- **`in3D` groups carry their size in `scale`.** Multiply it, never overwrite it.
- **GLSL ES 3.00:** no samplers in ternaries; constant loop bounds.
- **Fonts:** Latin-only embedded families. CJK text renders with system fonts via `systemCJK`; check the result on the
  target machine.
- **Performance:** software rendering is many times slower than a GPU. Scale raymarch steps with `s.q`; prefer
  half-resolution targets (`gfx.target({ scale: 0.5 })`) for volumetrics.

---

## 15. Worked example (illustrative only): "Leave Room"

**Do not reuse.** This shows the method applied once.

- **Claim.** A fully booked week lets nothing in.
- **Convention.** A stock team calendar fills itself to "100% · Fully booked ✓".
- **Metaphor.** calendar = wall · meeting = block · free time = window · thinking = a lit empty chair. Consequence
  carrier: **light**.
- **Turn.** A portal reveals the calendar was a projection on a wall made of the meeting blocks. The projector clicks off
  and the room goes dark.
- **Consequence.** Cancelled meetings are pushed out of the wall; sunlight enters through each hole (volumetric shafts,
  floor patches); the last, biggest block's beam lands on an empty desk.
- **Payoff.** A daybreak transition into the same week rewritten, the freed slots in amber: "Leave room."
- **Continuity.** The same 33 rectangles throughout: tiles → blocks → holes → floor patches → amber cells.
- **Sound.** Office tone → silence after the click → stone grind and distant thud per block, each opening adding one
  just-intonation note until the chord completes.
- **Timing.** 11 s / 4.6 s portal / 22 s / 3.2 s daybreak / 6 s ≈ 44 s.

**QA findings that generalize:**
- Furniture stood in front of the projected wall at the hand-off and broke the pixel match → nothing in front of the
  surface.
- A crash only in real mid-beat playback (an array-length mismatch) → simulated autoplay.
- The camera rail exited the room's one-sided walls → clamp rails.
- Frame seams glowed like doors → restrict effects to the meaningful region.

**Remaining weaknesses:**
- primitive props;
- blown-out holes with no exterior detail;
- type only as narration;
- one crowded moment.

These are the craft-density gaps of §0. Source: `reference/examples/leave-room/` (TypeScript; read it for technique,
not content).
