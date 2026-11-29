# 07 · Sound

- Plan the sound arc with the image arc; every physical event has a sound with weight; room tone under every scene.
- **Key:** `audio: { key: 'D', tonal: 'keep' }` retunes the library's tonal transition cues (portal chord, daybreak
  shimmer) to the presentation's key; `tonal: 'keep'` stops time-stretching from shifting their pitch. Default = V1.
- **Music grows out of the UI:** `E.kits.sound.scaleHits('step', { key, scale, voice })` makes pitched hits in key;
  `S.ladder('step', i)` climbs the scale with successive events; `S.padBed(sceneId, { key, chord })` gives a bed.
- `E.music`: `noteHz('A4')`, `rootHz(key, octave)`, `degree(scale, n)`, `semitones(n)`, `retune(key)`, `SCALES`, `JUST`.
- **Verification:** `node tools/qa/audio_render.mjs page.html out.wav` renders the soundtrack offline with the real
  director following the real autoplay; report: generator errors (strict), peak, RMS, clipped samples, silence gaps
  ≥ 2 s. Listening is still required and cannot be done headless; say so in the report.
