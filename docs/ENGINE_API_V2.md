# ENGINE_API V2 — additions to engine 1.0 (read ENGINE_API.md for everything else)

Engine 2.x is a superset of 1.0: every 1.0 presentation runs unchanged (golden-frame regression: V1 demo and the
After Generation benchmark render identically, max difference 0/255). New features are opt-in; defaults are V1 behaviour.
`E.VERSION` gives the engine version.

## Materials
```js
E.litMaterial({
  blend: 'normal' | 'add' | 'premultiplied' | 'multiply' | 'opaque',   // omit = V1 (transparent → premultiplied over; unlit+transparent → additive)
  varyings: { vSeed: 'float' },             // write in deform/worldVertex, read in surface/post
  instanceAttributes: { iHue: 1 },          // instanced only; read in deform/worldVertex (pass to a varying for the fragment)
  instanceScale3: true,                     // per-instance vec3 scale attribute iScale (with InstancedField { scale3: true })
  defines: { MY_FLAG: '1' },
});
// always available in litMaterial fragments: aaStep, aaLine, aaGrid, aaFade (anti-aliased procedural detail),
// envRadiance(dir, roughness) (procedural environment from the light: sky, ground, key softbox)
E.surfaceMaterial({ color, roughness: 0.5, metalness: 0, reflect: 1, light, fog });
E.metalMaterial(o); E.plasticMaterial(o); E.paperMaterial({ fibre: 0.06, ... });
E.screenMaterial({ map, exposure: 0.9, glare: 0.12 });                 // readable content stays under 1.0 linear
E.glassMaterial({ tint, roughness, ior: 1.5, body: 0.08, edge, edgeWidth: 0.02, edgeGain: 0.6, bend: 0.035, refraction });
var refr = new E.ScreenRefraction(gfx, { scale: 1 });                   // refr.capture(rt) between opaque and glass draws
var cs = new E.ContactShadows(max, { color, opacity: 0.6, softness: 0.6 }); cs.set(i, x, floorY, z, rx, rz, height, strength); cs.count(n); scene.add(cs.mesh);
E.AA; E.ENV_GLSL;                                                       // GLSL chunks for custom passes
```

## Instancing
```js
var f = new E.InstancedField(geo, n, mat, { scale3: true, attributes: { iHue: 1 } });
f.each(function (i, o) { o.pos.set(x, y, z); o.scale = 1; o.scale3.set(sx, sy, sz); o.attr.iHue.x = h; });
```

## Camera
```js
var track = new E.CameraTrack({
  pos: [{ t: 0, v: [x, y, z] }, { t: 1, v: [...], ease: 'outCubic' }],   // or { keys: [...], spline: true }
  look: [...], fov: [...], roll: [...], dist: [...],                        // dist: log-space distance from look
  up: [0, 1, 0],
});
track.sample(t, pose, ride);  track.duration;
var guard = new E.CameraGuard({ name, bounds: Box3, minY, obstacles: [Box3 | Sphere], margin: 0.1 }); guard.apply(pose); guard.hits;
E.applyPose(cam, pose, aspect);   // pose.up optional; straight-down/up views are stable
E.motion;                         // { reduced, scale }: reduced motion (prefers-reduced-motion or ?reduce); handheld × scale
```

## Sound
```js
audio: { key: 'D', tonal: 'keep', bank, hits, beds }   // boot passes key/tonal to E.soundPack()
E.soundPack({ key: 'C#', tonal: 'stretch' | 'keep' });   // tonal transition cues retuned; default = V1
E.music.noteHz('A4'); E.music.rootHz('D', 2); E.music.degree('minorPentatonic', n); E.music.semitones(n);
E.music.retune('C'); E.music.SCALES; E.music.JUST;
```
Audio generator failures are console errors in `?selftest` / `?strict` (warnings otherwise): `E.Bank.strict`, `E.Bank.errors`.

## Fonts
`E.fontFallback` (array): families tried per glyph after each token's family; the boot fills it from the font pack
(Korean) or `config.fontFallback`. `config.fontFallback: ['My Family']` to add your own.

## Test API (headless)
```js
deck.test.trans(id, p, toTime)   // V2: the transition state stays until the next seek/trans (a later render shows the same frame)
deck.test.state();               // info(): scene, beat, auto, transition...
deck.test.layout();              // visible text blocks: { text, x, y, w, h, alpha, size } in view units
deck.test.qa();                  // drains QA events: camera.guard, audio.bankError
await deck.test.renderAudio(seconds, { fps: 60, sampleRate: 48000, tail: 2 });   // offline soundtrack of the real autoplay → { wav (base64), peak, rms, clippedSamples, bankErrors }
E.qa;                            // registry used by the engine (enabled in headless/selftest/strict)
```

## Kits and the template
`// @kits: icons, typography` on the first lines of the presentation (or `assemble_v2.py --kits ...`) inlines
`kits/*.js`; they are available as `E.kits.<name>` when the presentation factory runs. See KITS.md.
The self-test report gains `engine`, `layoutWarnings` (text outside the 1920×1080 frame) and `qa` (events).

## Unchanged (by design)
Beats, scenes, transitions, portals, Layer2D/Quad, TextBlock, SharedDrawing, PostFX, Rail, PlanarReflection, MotionBlur,
dataviz scales, dsp. Not added: shadow maps, MSAA depth-texture resolve (see docs/STATUS.md).

## Stepping the deck yourself (tools, tests)
Autoplay starts each transition through `async go()`, i.e. one microtask after the update that triggered it. Live playback
(one update per animation frame) is unaffected, but a synchronous loop of `deck.update(dt)` calls (or V1 `test.step(dt, n)`)
delays every transition until the loop returns, so the schedule depends on the loop length. Yield a task between updates
(`await` a MessageChannel tick, as `tools/export/export_video.mjs` does) and initialise every scene first
(`for (const h of deck.hosts) await h.init()`), as live playback's warm-up does. `deck.test.renderAudio` already does both.
