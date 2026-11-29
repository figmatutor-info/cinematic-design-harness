# 02 · Visual craft: what makes it feel authored

Each item: what it is → how to build it → how it fails → what QA looks at. All are guides; record deliberate departures.

## Visual Hook (first 3 seconds)
- **What:** within 3 s the frame shows something that is *specific* and *unresolved*: an object mid-action, a contradiction,
  a striking scale, an interface doing something it shouldn't.
- **How:** start in motion (beat 0 delay ≤ 0.4 s), one subject, a question implied by the image, sound within the first
  second. No title card unless the title itself is the hook.
- **Fails:** logo/title on black, slow fade-in, explaining text first.
- **QA:** frames at 0.5 s, 1.5 s, 3 s: is there a subject by 0.5 s? Is something changing? (`harness.py qa` samples beat 0.)

## Visual Surprise (break the expectation)
- **What:** at least one moment where the audience's prediction is visibly wrong: the flat becomes deep, the small is huge,
  the object is something else, time reverses, the UI becomes a place.
- **How:** set up the expectation for ≥ 2 beats, then pay it with a change of **scale, dimension, material or point of
  view**. Surprises are earned by the setup; place the strongest in the middle third.
- **Fails:** random effects (surprise without setup), every scene "surprising" (no baseline).
- **QA:** name the setup beat and the payoff beat for each surprise in the storyboard.

## Visual Diversity (a world per scene)
- **What:** scenes differ in world, grade, light model or camera language, while sharing the identity's constants (accent,
  type, sound key).
- **How:** a diversity table: scene × (world, palette key, light, camera, texture). No two adjacent scenes share more than
  two columns. One **style montage** beat (one idea re-art-directed several ways in quick succession) is a strong tool.
- **Fails:** every scene is "dark 3D with bloom".
- **QA:** contact sheet thumbnails at 160 px: can each scene be told apart instantly?

## Kinetic Typography
- **What:** type acts: it is typed, deleted, retyped, scrambled, split, re-weighted, carried into 3D, or becomes the
  interface. Captions that only sit there are the exception.
- **How:** TextBlock `show` / `animate` with the typography kit (`glyphFn`, `retype`, `scramble`, `hangul.typed`, `wave`,
  `cascade`, `split`); type in 3D with `in3D`; type as data (counters).
- **Fails:** every line fades in; motion that fights reading (hold ≥ 1.2 s per readable line).
- **QA:** every text has a reading hold; reading order is unambiguous.

## Cinematic Composition
- **What:** one subject, deliberate negative space, depth layers in 3D, motivated light, a camera that moves for a reason.
- **How:** thirds in 3D, considered symmetry in 2D; ~30% calm area (guide); foreground/mid/background; key light
  direction as a story choice; camera at eye height or a deliberate departure; ease out longer than in.
- **Fails:** centred 3D tech demo, everything lit, camera wandering.
- **QA:** squint test per hero frame; metrics `center_dark`, `clip` warnings.

## Creative Match Cut
- **What:** a transition where **form and meaning** connect: a circle becomes a lens, a line becomes a horizon, a
  cursor becomes a light. Prefer a match cut or a pixel-matched portal over a generic wipe.
- **How:** plan the outgoing last frame and the incoming first frame together (same shape, position, colour); use
  `portal` / shared drawings for exact continuity; library transitions only when they carry meaning.
- **Fails:** a different transition every time (feature tour).
- **QA:** golden frames at T50/T90 for every transition; portals pixel-matched (≤ 2/255).

## Hero Frame Quality
- **What:** each scene has one frame that works as a poster on its own: composition, type, light, material.
- **How:** design it first (lookdev), render it with the engine at final resolution (`harness.py lookdev`), approve it,
  then animate toward and away from it.
- **Fails:** frames that only work in motion; the "best" frame is a transition.
- **QA:** hero frames rendered at 1920×1080 and reviewed with the rubric (09_qa.md).

## Visual Rhythm
- **What:** alternation of density and air, speed and stillness, loud and quiet.
- **How:** draw a rhythm curve in the storyboard (density 0–3 per beat); after every peak a hold; the payoff held ≥ 3 s;
  silence before the important sound.
- **Fails:** constant medium density; no holds; uniform beat lengths.
- **QA:** autoplay strip at 1 s; beat-length variance; holds present after peaks.
