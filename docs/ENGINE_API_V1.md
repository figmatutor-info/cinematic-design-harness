# ENGINE_API: cinematic engine v1.0.0, plain-JavaScript reference

This is the public API of the frozen engine bundle `runtime/cinematic-engine.js` (three.js r187 included). Every name
below exists at runtime: the list was taken from the bundle itself, and every snippet follows code that has been run and
tested (`template/presentation.js`).

**What ships where:**
- The upload zip (`cinematic-runtime.zip`) contains `runtime/`, `tools/`, `template/`, `demo/`, `reference/types`,
  `reference/engine-src`, `reference/examples` and these docs.
- The full package adds `dist/` (player and demo HTML), `maintainer/` and `reference/history/`.

**Exhaustive detail:**
- `reference/types/**/*.d.ts` holds exact signatures (generated from the source).
- `reference/engine-src/` holds the TypeScript source.
- `reference/examples/` holds three complete decks (TypeScript; optional reading).

---

## 0. The runtime contract (read this first)

You write **one plain-JavaScript file** that assigns a factory function:

```js
window.CinematicPresentation = function (E) {      // E === window.CinematicEngine (the whole API below)
  var THREE = E.THREE;                              // three.js r187: never load another copy
  return {
    title: 'My talk',                               // optional; sets document.title and the loading text
    scenes: [sceneA, sceneB],                       // required, in order
    audio: myAudioDesign,                           // optional; merged over E.soundPack()
    transitions: { slowFold: E.transitions.fold(4.5) },          // optional; added to E.transitionLibrary()
    fonts: { brand: { family: 'Inter', weight: 800 } },          // optional; added to the embedded font tokens
    fontFiles: [/* { family, url: 'data:font/woff2;base64,…', descriptors } */],  // optional extra fonts
  };
};
```

`tools/assemble.py` inlines, in this order:
1. The engine (verbatim, SHA-256 checked).
2. The font pack (`window.CinematicFonts`).
3. Your file.
4. The boot script.

The boot script fills the defaults, validates the scene list and the transition names, and calls the engine's own
`E.createPresentation(config)`. That call builds the canvas, loads the fonts, compiles every shader behind a loading bar,
and attaches the playback controls.

**Rules for the presentation file**
- It is a classic script: no `import`, no `export`, no `require`, no TypeScript, no network URLs.
- Use only `E.*` (and `E.THREE`). Never paste or regenerate engine code.
- `class X extends E.Bed { … }` works (the engine's classes are real classes).

---

## 1. Mental model

```
CinematicPresentation(E) → { scenes } → E.createPresentation
  └─ Deck ── scenes[]   SceneDef → SceneInstance (created lazily; owns its GPU resources)
         ├─ beats        each scene is a pure function of its BeatState → seek, reverse and autoplay come for free
         ├─ transitions  the DESTINATION scene's `enterWith` picks one; it receives both frames AND both scenes
         ├─ gfx          render targets (owner-scoped, parked when far away), fullscreen passes, presenting
         ├─ post         bloom · halation · tone curve · grade · vignette · grain
         ├─ type         per-glyph text (instanced), in 2D or in 3D
         └─ audio        procedural sound bank, a bed per scene, cues per transition
```

The three laws:
1. **A scene renders into the target it is given** (`render(target, s)`), never to the screen.
2. **A scene derives everything from `s`** (`s.p[]`, `s.t`, `s.enter`, `s.exit`) and keeps no hidden timeline. Only then do
   back navigation, seeking, autoplay and the self-test work.
3. **The engine has no house style.** The look lives entirely in your scenes.

**Coordinates.** The 2D design space is **1920×1080, y down**. On other aspect ratios the visible area grows
(`ctx.view.x0..x1`, `ctx.view.y0..y1`, `ctx.view.w`, `ctx.view.h`), and the 1920×1080 area is always fully visible. Fill
the visible area, and keep essential content inside the design area.

---

## 2. Scenes

```js
var myScene = {
  id: 'intro',                     // unique, [a-z0-9-]; deep link #intro or #intro-2 (beat 2)
  title: 'Intro',                  // presenter UI
  enterWith: 'fade',               // transition INTO this scene (see §9); ignored for the first scene
  beats: [{ dur: 2, delay: 0, hold: 3, label: 'Title' }, { dur: 4, hold: 2 }],
  notes: ['speaker note for beat 0', 'beat 1'],
  create: function (ctx) {          // called once, lazily; build everything here
    return {
      init: function () {},          // optional, may return a Promise (async loading)
      enter: function (s) {},        // optional, scene became current
      exit: function (s) {},         // optional
      resize: function () {},        // optional: aspect or resolution changed → re-layout (view-dependent geometry!)
      update: function (s) {},       // every frame: set ALL state from s
      render: function (target, s) {},   // draw into target
      portal: { in: function (s) {}, out: function (s) {} },   // optional (§10)
      anchor: function (s) { return { x: 1560, y: 230, size: 260, angle: 0.08 }; },  // optional landing spot for 'fold'
      dispose: function () {},
    };
  },
};
```

### The context `ctx` (EngineContext)

| member | what |
|---|---|
| `ctx.THREE` | three.js r187 (same as `E.THREE`) |
| `ctx.gfx` | GPU helper: `target(opts)`, `pass(glsl, uniforms)`, `draw(scene, cam, target, {clear, color, alpha})`, `copy(src, dst)`, `aspect`, `W`, `H` (internal size), `parkedCount()` |
| `ctx.view` | visible design-space extents: `x0 y0 x1 y1 w h`; `fromClip(x, y) → [vx, vy]` |
| `ctx.layer()` | a new 2D layer (`Layer2D`): `.add(...items)`, `.render(target)` |
| `ctx.text(str or runs, opts)` | a new `TextBlock` (§5) |
| `ctx.post` | the shared post stack: `ctx.post.run(srcLinear, target, opts)` (§8) |
| `ctx.sfx(name, {gain, pitch, pan})` | play a one-shot hit (fire only through `Cues`!) |
| `ctx.audio.param(name, v)` | continuous value → the current scene's `Bed.onParam` |
| `ctx.type` | the type engine; `ctx.type.css(token, px)` gives a CSS font string for Canvas2D |
| `ctx.snapshots[id]` | 640×360 target holding the last frame of a scene you have left |
| `ctx.deck` | `info()`, `advance()`, `back()`, `jump(id, beat)`, `snapshot(id)`, `time` |
| `ctx.mouse`, `ctx.headless` | pointer in view units; true in test mode |

---

## 3. Beats: seekable, reversible time

`BeatDef = { dur, delay?, hold?, label? }`.
- `dur`: seconds for the beat's progress to go 0 → 1.
- `delay`: seconds before that progress starts.
- `hold`: autoplay pause after the beat completes (default 3).

| `s.` | meaning |
|---|---|
| `p[i]` | progress 0..1 of beat i. Beats behind the current one catch up ×3; beats ahead rewind ×2.4 on back navigation |
| `at(i)` | seconds into beat i (`p[i]·dur`) |
| `win(i, t0, t1, ease?)` | eased 0..1 inside the window [t0, t1] seconds of beat i. **The main choreography tool** |
| `since(i)` | real seconds since beat i was triggered (unclamped; ambient motion) |
| `t`, `dt` | scene clock and frame delta (dt = 0 while paused or seeking) |
| `enter`, `exit` | 0..1, driven by *linked* transitions; choreograph against your own entrance |
| `beat`, `n`, `dir` | current beat, number of beats, +1 / −1 navigation direction |
| `q` | adaptive quality 0.5..1; scale expensive loops (raymarch steps) with it |
| `seeking` | true while state comes from a seek: one-shots must not fire |

**Beat 0 runs during the incoming transition.** A scene's beat 0 is triggered when its entry transition *starts*, so
its clock (`s.at(0)`, `s.win(0, …)`) advances while `s.enter` goes 0 → 1. For example, with the 4.6 s `portal`, a 2 s beat 0
is finished halfway through the portal. Anything that must stay still during a hand-off (portals especially) should be gated
by `s.enter` (e.g. multiply by `E.smooth(E.invLerp(0.82, 1, s.enter))`), or give beat 0 a `delay` of about the transition's
duration.

**Final states must be exact.** For a drawing whose memo key depends on progress, use
`var k = s.p[1] >= 1 ? 1 : s.win(1, 0, 2.6)`, so that a seek to "beat done" produces exactly the final drawing.

**One-shots** (sounds, any side effect) go through `Cues` only:

```js
var cues = new E.Cues();
// enter: function () { cues.reset(); }
// update(s):
cues.at('impact', s.at(1) > 2.4, s, function () { ctx.sfx('thud', { gain: 0.6 }); });
```

Cues fire once when the condition becomes true during forward playback. They never fire on seek, rewind, pause or warm-up.

Text helpers: `E.typed(text, t, t0, cps)` and `E.erased(text, t, t0, cps)` return substrings for typewriter effects.
`E.script(...)` sequences them.

Math: `E.clamp, lerp, invLerp, remap, smooth, smoother, damp, mixHex(a, b, t), hexToRgb, srgbToLinear, TAU`.
Easing (`E.ease.*`): `linear, inQuad, outQuad, inOutQuad, inCubic, outCubic, inOutCubic, outQuart, inOutQuart, outQuint,
outExpo, inOutExpo, inOutSine, outBack, spring`, plus `E.stagger`.
Random: `E.rng(seed) → () ⇒ [0,1)`, `E.hash1(x)`, `E.noise1(x)`.
Splines: `E.monotone`, `E.hermite`.

---

## 4. 2D: layers, quads and shared drawings

```js
var layer = ctx.layer();
var bg = new E.Quad({ color: '#101114', order: -10 });          // also: map (texture), radius, x, y, w, h
layer.add(bg);
// update: bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);   ← cover any aspect ratio
// render: layer.render(target);
```

`Quad` has `.set(x, y, w, h, rot?)`, `.alpha(a)`, `.color(hex)` and `.map(texture)`. Items draw in ascending `order`.

**`SharedDrawing`** is a Canvas2D drawing over the full visible area at the internal render resolution, memoised by key.
Two scenes that call it with the same function, key and arguments get identical pixels; this is the basis of the portal.

```js
var draw = new E.SharedDrawing(ctx.gfx, ctx.view);              // { mips: true } when used as a 3D texture
var bg = new E.Quad({ map: draw.texture, order: -10 });
// update:
draw.draw('chart' + k.toFixed(3), function (g, v) {              // g: CanvasRenderingContext2D in view units
  g.fillStyle = '#16181d'; g.fillRect(v.x0, v.y0, v.w, v.h);
  g.font = '300 96px "Fraunces"';                               // embedded families: Inter, Fraunces, IBM Plex Mono, Arimo
  g.fillText('Title', 150, 330);
});
```

Use a CSS font string with an **embedded family and weight** (see §5 tokens), or `ctx.type.css('serifLight', 96)`.

**Data visualisation** (`E.dataviz`): `linearScale(domain, range)`, `logScale`, `bandScale(n, range)`, `niceTicks(a, b, n)`,
`resample(xs, ys, n)`, `morph(A, B, t)`, `drawAxis(g, scale, side, pos, {grid, font})`, `drawArea(g, pts, baseY, fill)`,
`drawLine(g, pts, {color, width}, reveal)`.

---

## 5. Typography

```js
var t = ctx.text('Up and to the right.', { x: 150, y: 172, size: 66, font: 'serif', color: '#26262b',
  align: 'left' /* center right */, valign: 'baseline' /* top middle bottom */, maxWidth: 900, leading: 1.2, tracking: -0.01, order: 0 });
layer.add(t);
t.show(s.win(0, 0, 1.5), { style: 'rise', by: 'word', stagger: 0.45, exit: s.win(2, 0, 1), exitStyle: 'drift' });
```

- **Reveal styles:** `rise`, `fade`, `blur`, `type`, `drift`, `scatter` and `settle`, by `glyph`, `word` or `line`.
- **Properties:** `t.alpha`, `t.x`, `t.y` and `t.glyphs` (each glyph has `ch, n, ci, line, word, x, y, cx, adv, size`).
- **Rich runs:** `ctx.text([{ t: 'Bold ', font: 'sansBold' }, { t: 'accent', color: '#d9572b' }], opts)`.

**Custom per-glyph animation.** Write into `m`: `dx, dy, rot, scale, sx, sy, skew, blur, alpha, clip, r, g, b`.

```js
t.alpha = 1;
t.animate(function (g, m) { m.dy += Math.sin(g.cx * 0.02 - s.t * 3) * 12; m.blur = g.n === 0 ? 4 : 0; });
```

**Composition.** Combine `t.revealFn(p, opts)` with the `E.spatial` effects:
- `wave(t, amp, freq, speed)`
- `lens(x, y, radius, gain)`
- `disperse(t, dist, spin)`
- `breathe(t, amount, freq)`
- `onPath(fn)`
- `ramp(colA, colB, block)`

```js
t.animate(E.spatial.all(t.revealFn(p, { style: 'rise', by: 'glyph' }), E.spatial.wave(s.t, 10, 0.03, 2.5)));
```

**Spatial typography: text inside a 3D world.** Per-glyph animation keeps working:

```js
var b = ctx.text('matters', { size: 140, font: 'serifItalic', color: '#ff7a45', align: 'center' });
var grp = b.in3D(0.006, 1.4);        // metres per design unit, HDR gain → returns a THREE.Group
b.mat.depthTest = true;              // let geometry occlude it
grp.position.set(-7, 3, -7); grp.rotation.y = 0.55; scene.add(grp);
// update: b.alpha = p > 0 ? 1 : 0; b.animate(b.revealFn(p, { style: 'rise', by: 'glyph' }));
```

**Labels that follow 3D points:**
`v.copy(p3).project(cam); var xy = ctx.view.fromClip(v.x, v.y); label.x = xy[0] + 14; label.y = xy[1];`

**More TextBlock members:**
- `t.set(text)` changes the text and re-lays it out (memoised: unchanged text costs nothing).
- `t.width` is the laid-out width in view units.
- Glyph colour channels `m.r, m.g, m.b` start at the glyph's own colour (0..1) on every frame: multiply them to tint, or
  assign them to recolour.

⚠ **`in3D` keeps its sizing in the returned group's `scale`** (units per design unit). Multiply it, never overwrite it:
`grp.scale.multiplyScalar(1.5)`. `grp.scale.setScalar(1)` makes the text larger by 1/unitsPerVirtual (about 170× for `in3D(0.006)`), and it then disappears
off-screen.

**Embedded font tokens** (for `font:` and `ctx.type.css`):
- `sans`, `sansLight`, `sansItalic`, `sansBold` (600) and `sansBlack` (800): Inter.
- `serif`, `serifLight`, `serifLightItalic`, `serifItalic`, `serifBold` (600) and `serifBlack` (900): Fraunces.
- `mono` and `monoMedium`: IBM Plex Mono.
- `arial` and `arialBold`: Arimo, metric-compatible with Arial. Use them for deliberately "default office" slides.
- `system`, plus `systemCJK` and `systemCJKBold`: system stacks, **not embedded**. Use them for Korean, Japanese or Chinese
  text; the embedded fonts are Latin-only, and CJK glyphs come from the viewer's operating system.

---

## 6. 3D: cameras, materials, geometry, instancing

```js
var rt = ctx.gfx.target({ depth: true, samples: 4 });   // owned by the scene; also depthTexture: true, scale: 0.5
var scene = new THREE.Scene();
var cam = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
// render(target, s): ctx.gfx.draw(scene, cam, rt, { color: 0x000000, alpha: 1 }); ctx.post.run(rt, target, {...});
```

**Camera rail.** Cubic Hermite with Catmull–Rom tangents; `hold` keys come to rest. Driven by beat progress, so it is
seekable and reversible.

```js
var rail = new E.Rail([
  { t: 0, pos: [0, 1.6, 3.2], look: [0, 1.6, 0], fov: 40, hold: true },
  { t: 1, pos: [4.5, 2.2, 8.5], look: [0.4, 1.5, -2], fov: 42, hold: true },
  { t: 2, pos: [-3.4, 2.3, 0.6], look: [-8.4, 2.1, -9], fov: 42, roll: 0.02, hold: true },
]);
var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
// update:
rail.sample(s.p[0] + s.p[1], pose);
E.handheld(pose, s.t, 0.012);                                         // subtle breathing; 0 at portal hand-offs
pose.fov = E.framing.fovForAspect(pose.fov, ctx.gfx.aspect);          // keep the horizontal fov on narrow screens
E.applyPose(cam, pose, ctx.gfx.aspect);
```

`Rail` keys are fixed at construction. If keys depend on the layout (aspect ratio), rebuild the `Rail` in `layout()` and
call that from `init` and `resize`.

`E.framing` also has `fillDistance(h, fov)`, `viewSurface(view, k, center)`, `projectQuad(corners, cam)`, `FULL_QUAD`,
`orbit(target, r, az, el)`, `dollyZoomDistance`, and `rayBasis` / `rayUniforms` (for raymarching).

**Materials.** `E.litMaterial(opts)` is a GLSL3 RawShaderMaterial. It outputs **linear HDR**, so always finish with
`ctx.post.run`.

```js
var mat = E.litMaterial({
  color: '#2a2d33', map: null /* sRGB texture */, emissive: '#000000',
  light: { dir: new THREE.Vector3(-0.5, 0.55, -0.65).normalize(), color: new THREE.Color(3.2, 2.4, 1.7),
           sky: new THREE.Color(0.08, 0.1, 0.16), ground: new THREE.Color(0.05, 0.04, 0.03), rim: 0.6, spec: 0.4, gloss: 48, wrap: 0.15 },
  fog: { color: new THREE.Color(0.05, 0.055, 0.07), density: 0.035, height: 0.08 },   // or false
  instanced: true, side: THREE.DoubleSide, transparent: false, depthWrite: true, unlit: false,
  uniforms: { uWave: { value: 0 } },                       // declared in GLSL automatically; uTime always exists
  deform: 'p = twist(p, 0.5);',                            // VERTEX, local space: twist bend taper wave inflate foldX foldY
  worldVertex: 'wp.y += sin(iData.x * 6.28 + uTime) * uWave;',   // VERTEX, world space; iPos iRot iColor iData available
  surface: 'emissive += vec3(1.0, 0.4, 0.1) * vData.y;',   // FRAGMENT: modify albedo, n, emissive, alpha; read vW vN vUv vL vInst vData
  prelude: '/* extra GLSL functions for the fragment shader */',
  post: 'col = pow(col, vec3(0.95));',                     // FRAGMENT: final linear col
});
mat.uniforms.uTime.value = s.t;
```

⚠ **Vertex vs fragment:**
- Instance attributes `iPos, iRot, iColor, iData` exist only in `deform` and `worldVertex`.
- In `surface` and `post` use the varyings `vInst` (= iColor) and `vData` (= iData), plus `vW` (world position),
  `vN`, `vUv` and `vL`.

Fragment order inside `litMaterial`:
1. `albedo = color × map` (decoded to linear) and `alpha = opacity × map.a`.
2. The instance colour mix.
3. **Your `surface` code**, which therefore sees the textured albedo.
4. Lighting (or `albedo + emissive` when unlit).
5. Fog.
6. Your `post` code.

`unlit: true` with `map` outputs the texture unmodified, which the portal recipe requires.

**Procedural geometry** (`E.geometry`). UVs: for `tube` and `ribbon`, `uv.x` runs 0 → 1 along the path and `uv.y` goes
around or across it, which is handy for reveal-by-`discard` (`if (vUv.x > uReveal) discard;`).  `tube(points, {radius})`, `ribbon(points, {width, segments})`,
`extrude(outline2D, depth)`, `heightfield(w, d, res, fn)`, `sheet(w, h, sx, sy)`, `lathe(profile)`, `merge(geos)`.

**Instancing:**

```js
var field = new E.InstancedField(new THREE.BoxGeometry(1, 0.62, 0.02), 420, mat /* instanced: true */);
field.each(function (i, o) { o.pos.set(x, y, z); o.scale = 0.5; o.quat.setFromEuler(e); o.color.set('#ff6633'); o.mix = 1; o.data.set(a, b, c, d); });
scene.add(field.mesh);    // call field.each again to update on the CPU, or animate on the GPU with worldVertex
```

**Reflections:**
- Material: `E.litMaterial({ uniforms: E.reflectUniforms(), prelude: E.REFLECT_GLSL, surface: 'emissive += planarReflection(vW, n, 0.02) * 0.4;' })`.
- Setup: `var refl = new E.PlanarReflection(ctx.gfx, { scale: 0.5 }); refl.hidden = [floorMesh];`
- In render: `refl.render(scene, cam, planeY, [mats]); refl.bind(floorMat);`

**Camera motion blur:**
```js
var mb = new E.MotionBlur(ctx.gfx);
mb.render(rtWithDepthTexture, blurredRT, cam, s.seeking ? 0 : 0.9 * (1 / 60) / Math.max(s.dt, 1e-4));
```
`E.DepthComposite` merges two depth-textured layers.

---

## 7. Custom GLSL3 passes

```js
var pass = ctx.gfx.pass(E.NOISE + E.COLOR +
  'uniform float uLook;\n' +
  'void main(){ float n = fbm2(vUv * 3.0 + uTime * 0.01); fragColor = vec4(vec3(n) * uLook, 1.0); }',
  { uLook: 0, uColor: new THREE.Vector3(1, 0.5, 0.2), tSrc: null });   // plain values or { value } objects
// render: pass.render(rt, true /* clear colour+depth first */); then ctx.gfx.draw(scene, cam, rt, { clear: false });
```

- **Every pass gets** `vUv`, `uRes`, `uTime` and the output `fragColor`.
- **GLSL chunks:**
  - `E.HASH`
  - `E.NOISE` (vnoise, fbm2)
  - `E.COLOR` (toLinear, toSRGB, luminance)
  - `E.SDF` (sdSphere, sdTorus, opSmoothUnion …)
  - `E.LIGHTING`, `E.FOG`, `E.SKY`
  - `E.CAMERA_RAY` (`cameraRay(vUv)`, `uCamPos`; fill it with `E.framing.rayBasis(cam, pass.uniforms)` and
    `E.framing.rayUniforms()`)
  - `E.DEPTH` (`worldDepth(p)` for raymarch/raster depth compositing)
  - `E.DEFORMERS`
- **Raymarch plus raster in one image:**
  1. Set `pass.material.depthTest = pass.material.depthWrite = true; pass.material.depthFunc = THREE.AlwaysDepth;`
  2. Write `gl_FragDepth = worldDepth(hit)` in the shader.
  3. Draw the raster scene with `{ clear: false }`.
- **GLSL ES 3.00 gotchas:**
  - Samplers can't sit in a ternary: sample both and `mix`.
  - Loop bounds must be constant (scale the work with a uniform plus `break`).
  - Declare `precision` only through the provided header (already included).

---

## 8. Post-processing

```js
ctx.post.run(sceneRT, target, {
  amount: 1,            // 0 = identity (linear → sRGB only): required at portal hand-offs; ramp the look in
  exposure: 0.1, tone: 'shoulder' /* 'aces' | 'none' */, knee: 0.85,
  bloom: 0.6, bloomThreshold: 1.2, bloomKnee: 0.5, halation: 0.3,
  contrast: 1.08, saturation: 1.05, temperature: 0.05,
  lift: [0.004, 0.006, 0.014], gamma: [1, 1, 1], gain: [1, 0.99, 0.97],
  vignette: 0.25, grain: 0.025, aberration: 0.01, time: s.t,
});
```

The scene renders linear HDR into its own target, and `post.run` writes display-referred sRGB into the deck's target.
2D layers rendered after `post.run` are not graded (use this for narrator captions).

---

## 9. Transitions

The **destination** scene picks one with `enterWith`. Transitions are pure functions of `p`: back navigation plays them
in reverse at 0.6× duration, and both ends are exact.

| name | what happens | scene hook |
|---|---|---|
| `fade` | cross-fade (not linked) | none |
| `portal` (4.6 s), `portal-in` (4 s) | old frame projected onto four corners inside the new scene | `portal.in(s)` on the destination |
| `portal-out` (3 s) | new frame projected into the old scene | `portal.out(s)` on the source |
| `fold` | old frame folds like paper and flies to a target | optional `anchor(s)` on the destination |
| `wash` | a water sheet sweeps across: refraction, foam, drying beads | none |
| `flaps` | split-flap board cascade | none |
| `slam` | new frame drops like a press plate: shadow, impact, dust | none |
| `daybreak` (3.2 s) | light rises, the old frame over-exposes, the new one condenses out of the glare | none |
| `line` | the picture collapses to a glowing line and reopens | none |
| `tear` | the frame tears along a frayed seam; the halves curl away | none |

- **Default durations (seconds):** fade 0.8 · portal 4.6 · portal-in 4 · portal-out 3 · fold 3 · wash 2.6 · flaps 2.6 ·
  slam 1.9 · daybreak 3.2 · line 2.4 · tear 2.8.
- **Custom timing:** factories are `E.transitions.fold(dur)`, `wash()`, `flaps()`, `slam()`, `daybreak(dur)`, `line()`,
  `tear()`, `portalIn(dur)` and `portalOut(dur)`. Register them as `transitions: { slowFold: E.transitions.fold(4.5) }` and
  use `enterWith: 'slowFold'`.
- **Writing your own:**

```js
var iris = { duration: 1.2, linked: true, create: function (ctx) {
  var pass = ctx.gfx.pass('uniform sampler2D tA, tB; uniform float p, uAsp;\n' +
    'void main(){ float r = length((vUv - 0.5) * vec2(uAsp, 1.0)); float k = smoothstep(p * 1.2 - 0.02, p * 1.2, r);\n' +
    '  fragColor = mix(texture(tB, vUv), texture(tA, vUv), k); }', { tA: null, tB: null, p: 0, uAsp: 1 });
  return { render: function (io) {
    if (io.p <= 0) return ctx.gfx.copy(io.from, io.out);           // exact ends are mandatory
    if (io.p >= 1) return ctx.gfx.copy(io.to, io.out);
    pass.uniforms.tA.value = io.from.texture; pass.uniforms.tB.value = io.to.texture;
    pass.uniforms.p.value = io.p; pass.uniforms.uAsp.value = ctx.gfx.aspect; pass.render(io.out);
  } };
} };
```

`io` also carries `fromScene`, `toScene`, `fromState`, `toState` and `time`. With `linked: true` the deck drives
`toState.enter` and `fromState.exit` with `p`.

---

## 10. Pixel-matched portals: a flat frame becomes a surface in a 3D world with no visible cut

The recipe (implemented in `template/presentation.js`; measured max error 1/255):

1. **One drawing function:** scene A's last frame and scene B's surface texture both come from `SharedDrawing.draw`
   with the **same function, key and arguments**. A's final frame must contain nothing *else* (2D text overlays included)
   that B's surface lacks.
2. **Surface size:** in B, `var surf = E.framing.viewSurface(ctx.view, K, center)` (its `corners` are TL, TR, BR, BL, the order `projectQuad` expects) (K = metres per design unit). Set the
   panel's position to `surf.center` and its scale to `(surf.w, surf.h)`. Recompute it in `init` **and** `resize`.
3. **Unlit surface:** `E.litMaterial({ map: draw.texture, color: '#ffffff', unlit: true, fog: false })`.
4. **Camera at the hand-off:** at `s.enter = 0` the camera is at `surf.center + (0, 0, fillDistance(surf.h, fov))`,
   looking straight at the centre, with no handheld motion and no aspect fov correction (blend those in with `enter`).
5. **No grade at the hand-off:** `ctx.post.run(rt, target, { amount: look })` with
   `look = E.smooth(E.invLerp(0.25, 0.95, s.enter))`. Ramp volumetrics, backdrop brightness and so on with `look` too.
6. **Nothing moves or stands in front of the surface at `enter = 0`** (beat 0 is already running; see §3): no geometry between the camera and the panel, and no 2D captions
   (show them only after `E.smooth(E.invLerp(0.82, 1, s.enter))`).
7. **The hook:**

```js
portal: { in: function (s) {
  var corners = s.enter <= 0 ? E.framing.FULL_QUAD : E.framing.projectQuad(surf.corners, cam);
  return { corners: corners, alpha: 1 - E.smooth(E.invLerp(0.06, 0.34, s.enter)) };
} }
```

8. **Verify:** `?selftest` reports `pixelMatched` (start-of-portal vs last frame of A, max ≤ 2/255).

---

## 11. Audio (everything synthesized at load; no audio files)

```js
var dsp = E.dsp;
var audio = {
  bank: {                                   // generators: run once, offline, in time slices (may be function* and yield)
    'pad.drone': { prio: 4, make: function () { return dsp.loopPad({ base: 55, partials: [[1, 1], [2, 0.6], [3, 0.3]], seconds: 10, seed: 3, drift: 0.3 }); } },
    'pad.air':   { prio: 4, make: function () { return dsp.loopNoise({ seconds: 6, seed: 5, lp: 1600, hp: 200 }); } },
    thud: { prio: 2, make: function () {
      var o = dsp.buf(0.8);                 // array of Float32Array channels (48 kHz); dsp.buf(sec, 2) for stereo
      dsp.sweep(o[0], { dur: 0.5, freq: function (u) { return 80 - 40 * u; }, env: function (u) { return (1 - u) * (1 - u); } });
      dsp.filteredNoise(o[0], dsp.noiseGen(3), { dur: 0.2, mode: 'lp', freq: function () { return 600; }, env: function (u) { return 1 - u; }, gain: 0.5 });
      dsp.partial(o[0], 220, 0.3, 0.4, { attack: 0.002 });   // modal partial: freq, amp, decay seconds
      return dsp.finish(o, 0.5);            // normalise to peak 0.5, fade, DC-block
    } },
  },
  hits: { thud: { variants: ['thud'], gain: 0.8, send: 0.3 /* reverb */, jitter: 0.05, gap: 0.1, bus: 'ui' } },
  beds: {                                   // one Bed per scene id: continuous sound driven by beats and params
    'my-scene': function (kit) {
      var B = class extends E.Bed {
        constructor(k) { super(k); this.drone = this.pad('pad.drone', { lowpass: 900, send: 0.5 }); this.drone.level(0.12, 2); }
        onBeat(b, fwd) { this.drone.level(b >= 1 ? 0.2 : 0.12, 2); }
        onParam(n, v) { if (n === 'depth') this.drone.cutoff(600 + 2400 * v, 0.5); }
        step(t) {}
      };
      return new B(kit);
    },
  },
  transitions: {},                          // optional custom transition sounds; the library ones are already synced
};
```

- `E.soundPack()` (always merged under yours) provides the hits `click`, `key`, `tick`, `whoosh`, `pop` and `chime`, plus a
  synchronized cue for every library transition, time-stretched and quieter in reverse.
- DSP: `buf, noiseGen, partial, filteredNoise (mode lp|hp|bp, q), sweep, SVF, loopPad, loopNoise, reverbIR, finish, resampleTo, SR`.
- Pad voices: `.level(gain, tau)`, `.cutoff(hz, tau)`, `.kill(release)`.
- Audio starts after the viewer's first click or key press (browser policy), and `M` toggles it.

---

## 12. Memory, snapshots, quality

- Targets created in `create`/`init` belong to the scene. Scenes more than one index from the current scene are parked:
  their targets shrink to 2×2 and are restored on approach.
- Leaving a scene stores a 640×360 snapshot in `ctx.snapshots[id]`; `ctx.deck.snapshot(id)` captures one on demand.
- An adaptive resolution ladder (1 → 0.85 → 0.72 → 0.6 → 0.5) is driven by frame time. Read `s.q`; `?q=N` forces a level.
  The canvas is capped at 2560×1440 and DPR ≤ 2.
- The warm-up renders every beat and every entry transition once behind the loading bar, so shaders compile before the
  show. `?quick` skips the bar.

---

## 13. Playback controls and URL options (built in)

| key | action |
|---|---|
| → / Space / click / swipe left | next beat or scene |
| ← / swipe right / right-click | back (beats and transitions play in reverse) |
| A | autoplay (uses the beats' `hold`) |
| P / K | pause / resume |
| R / Home | restart |
| F | full screen |
| M | sound on/off |
| B | black screen |
| H / ? | help overlay (notes, beat labels) |

| URL | effect |
|---|---|
| `#scene-id` / `#scene-id-2` | deep link (beat numbers start at 1) |
| `?quick` | no loading bar |
| `?q=2` | force quality level |
| `?selftest` | run the built-in self-test and show a report |
| `?headless&size=1280x720` | deterministic test mode (no live loop) |

---

## 14. Testing API (headless mode)

```js
await __deck.test.seek('my-scene', 1, 2.5);   // beat 1, 2.5 s in: exact, no stepping
await __deck.test.trans('my-scene', 0.4);     // the transition INTO my-scene at p = 0.4
__deck.test.step(1 / 60, 30);                 // simulate 30 frames of playback
var px = __deck.test.read();                  // RGBA pixels, bottom-up
__deck.info(); __deck.setAuto(true); __deck.update(1 / 60); __deck.render();
```

- `?selftest` uses this API and produces `window.__selftest = { ok, scenes[], transitions[], errors[], blankFrames }`.
- `tools/smoke-test.mjs` runs it headlessly and optionally simulates full autoplay (needs Playwright).
- ⚠ Seeks jump to exact states, so **bugs that only occur in the middle of a beat show up only in simulated real
  playback** (`--autoplay`).
- ⚠ Scenes with time-driven motion (grain, handheld, `s.t` waves) won't match a frame captured at a different time; that is
  expected. Only portals need pixel identity.

---

## 15. Rules that keep it correct

1. Set all state from `s` in `update`. Fire one-shots only through `Cues`.
2. Fill `view.x0..x1 × view.y0..y1`. Re-layout view-dependent geometry in `resize`. Use `framing.fovForAspect`.
3. 3D output is linear HDR, so always finish with `ctx.post.run`. 2D layers after it are ungraded.
4. Transitions must be exact at p = 0 and p = 1.
5. Scale expensive loops with `s.q`, and keep step counts as uniforms.
6. Keep cameras inside your set: walls built from one-sided planes vanish from behind.
7. Never edit or regenerate `cinematic-engine.js`. If the engine truly lacks something, write it in your presentation
   file using `E.THREE`, `ctx.gfx.pass` and `litMaterial` hooks.
