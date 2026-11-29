/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 * "IT WEIGHS THEM": how speech recognition turns a spoken sentence into text.
 * Plain JavaScript, classic script. Only the E API (window.CinematicEngine) and E.THREE are used.
 *
 * Argument  : a recogniser never hears words; it reads a picture of air pressure and weighs which
 *             sentence most likely made it.
 * Metaphor  : the sentence's picture (spectrogram) = a relief map · loudness at a pitch = height ·
 *             a candidate sentence = a lit trail across the land · likelihood = brightness.
 * Scenes    : 1 "air" (2D: words melt into a waveform, sliced, rebuilt as a picture)
 *             → portal-in → 2 "relief" (the picture lies down as land; three trails; the likeliest burns)
 *             → line → 3 "caption" (a live caption revises itself; payoff line; waveform callback).
 * All signal data below is SYNTHETIC and illustrative: no real recording, no measured numbers.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE;

  /* ── 1. ART DIRECTION TOKENS ─────────────────────────────────────────────────────────────────────── */
  var C = {
    night: '#0b101b',   // ground
    deep: '#121a2b',    // secondary ground
    ink: '#ebe5d8',     // chalk ink (narration, labels)
    slate: '#5b6880',   // muted structure
    teal: '#3aa79b',    // machine / low energy
    amber: '#ffb547',   // THE VOICE: travels waveform → ridges → winning trail → final words
  };
  var K = 0.0025;                                   // metres per design unit (1920 → 4.8 m)
  var PANEL_CENTER = new THREE.Vector3(0, 1.4, 0);
  var SP = { x0: 200, x1: 1720, y0: 300, y1: 780 }; // the picture's rectangle in design units
  var SPW = SP.x1 - SP.x0, SPH = SP.y1 - SP.y0;
  var WAVE_Y = 540, WAVE_A = 200;
  var NC = 96, NB = 40;                             // slices (time) × bands (pitch)
  var HMAX = 0.36;                                  // metres of relief at full energy
  var RATIO = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];  // just-intonation steps over D

  /* ── 2. ONE DATA MODULE (synthetic utterance "recognize speech") ─────────────────────────────────────
   * Every view (waveform, slices, picture, terrain, trails, scene-3 callback) is derived from this. */
  // [type, u0, u1, f1a, f2a, f1b, f2b]  v = voiced (formants), b = burst (stop), f = fricative (hiss)
  var SEG = [
    ['v', 0.03, 0.13, 0.16, 0.42, 0.18, 0.50],   // "re"
    ['b', 0.135, 0.16],                          // "c"
    ['v', 0.165, 0.26, 0.22, 0.30, 0.20, 0.28],  // "o"
    ['b', 0.265, 0.285],                         // "g"
    ['v', 0.29, 0.41, 0.20, 0.40, 0.14, 0.60],   // "ni"
    ['f', 0.41, 0.49, 0.42],                     // "z"
    ['f', 0.56, 0.66, 0.60],                     // "s"
    ['b', 0.665, 0.69],                          // "p"
    ['v', 0.695, 0.83, 0.12, 0.66, 0.12, 0.68],  // "ee"
    ['f', 0.845, 0.95, 0.50],                    // "ch"
  ];
  function sq(x) { return x * x; }
  function energyAt(u, f) {
    var e = 0;
    for (var i = 0; i < SEG.length; i++) {
      var s = SEG[i];
      if (u < s[1] || u > s[2]) continue;
      var w = (u - s[1]) / (s[2] - s[1]);
      var env = Math.pow(Math.sin(Math.PI * w), 0.6);
      if (s[0] === 'v') {
        var f1 = E.lerp(s[3], s[5], w), f2 = E.lerp(s[4], s[6], w);
        var harm = 0.55 + 0.45 * Math.cos(f * Math.PI * 2 * 13.0);
        var form = Math.exp(-sq((f - f1) / 0.05)) + 0.85 * Math.exp(-sq((f - f2) / 0.055)) +
          0.35 * Math.exp(-sq((f - f2 - 0.2) / 0.06)) + 0.3 * Math.exp(-f / 0.06);
        e += env * form * harm * (1 - 0.45 * f);
      } else if (s[0] === 'b') {
        e += 0.55 * Math.exp(-w * 3) * (0.35 + 0.65 * f) * (1 - w);
      } else {
        var hp = E.smooth(E.clamp((f - (s[3] - 0.14)) / 0.2));
        e += 0.42 * env * hp * (0.7 + 0.3 * E.hash1(Math.floor(u * 400) * 7.3 + Math.floor(f * 40)));
      }
    }
    return e;
  }
  var G = new Float32Array(NC * NB), gmax = 0;
  for (var c0 = 0; c0 < NC; c0++) for (var b0 = 0; b0 < NB; b0++) {
    var ev = energyAt((c0 + 0.5) / NC, (b0 + 0.5) / NB) * (0.88 + 0.24 * E.hash1(c0 * 131 + b0 * 17));
    G[c0 * NB + b0] = ev; gmax = Math.max(gmax, ev);
  }
  for (var gi = 0; gi < G.length; gi++) G[gi] = Math.min(1, G[gi] / gmax * 1.15);
  // smoothed copy for relief
  var HS = new Float32Array(NC * NB);
  for (var c1 = 0; c1 < NC; c1++) for (var b1 = 0; b1 < NB; b1++) {
    var acc = 0, wsum = 0;
    for (var dc = -1; dc <= 1; dc++) for (var db = -1; db <= 1; db++) {
      var cc = E.clamp(c1 + dc, 0, NC - 1), bb = E.clamp(b1 + db, 0, NB - 1), ww = (dc === 0 && db === 0) ? 2 : 1;
      acc += G[cc * NB + bb] * ww; wsum += ww;
    }
    HS[c1 * NB + b1] = acc / wsum;
  }
  function hsAt(u, f) {                                  // bilinear relief sample, u,f in 0..1
    var x = E.clamp(u * NC - 0.5, 0, NC - 1.001), y = E.clamp(f * NB - 0.5, 0, NB - 1.001);
    var xi = Math.floor(x), yi = Math.floor(y), tx = x - xi, ty = y - yi;
    var a = HS[xi * NB + yi], b = HS[(xi + 1) * NB + yi], c = HS[xi * NB + yi + 1], d = HS[(xi + 1) * NB + yi + 1];
    return Math.pow(E.lerp(E.lerp(a, b, tx), E.lerp(c, d, tx), ty), 0.9);
  }
  // waveform samples (envelope from the same grid; voiced = periodic, fricative = hiss)
  var NW = 1216, WAVE = new Float32Array(NW);
  (function () {
    var rnd = E.rng(11), wmax = 0;
    for (var i = 0; i < NW; i++) {
      var u = i / (NW - 1), col = Math.min(NC - 1, Math.floor(u * NC)), sum = 0, hi = 0;
      for (var b = 0; b < NB; b++) { sum += G[col * NB + b]; if (b > NB * 0.5) hi += G[col * NB + b]; }
      var fr = sum > 0 ? hi / sum : 0, ph = u * Math.PI * 2 * 150;
      var osc = Math.sin(ph) * 0.65 + Math.sin(ph * 2.02 + 1.3) * 0.35;
      WAVE[i] = sum * (E.lerp(osc, rnd() * 2 - 1, E.smooth(E.clamp((fr - 0.35) / 0.3))));
      wmax = Math.max(wmax, Math.abs(WAVE[i]));
    }
    for (var j = 0; j < NW; j++) WAVE[j] /= wmax;
  })();
  // colour map for the picture: night → deep teal → teal → amber → cream
  var LUT = [];
  (function () {
    var stops = [[0, C.night], [0.22, '#14304a'], [0.48, '#2a8c86'], [0.74, '#f0a43f'], [1, '#fff2d2']];
    for (var i = 0; i < 64; i++) {
      var t = i / 63, k = 0;
      while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
      LUT.push(E.mixHex(stops[k][1], stops[k + 1][1], E.clamp((t - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))));
    }
  })();
  function cmap(e) { return LUT[Math.max(0, Math.min(63, Math.round(e * 63)))]; }

  // candidate readings: control points (u, f) through the picture
  function pathFn(pts) {
    return function (u) {
      if (u <= pts[0][0]) return pts[0][1];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        if (u <= b[0]) return E.lerp(a[1], b[1], E.smooth((u - a[0]) / (b[0] - a[0])));
      }
      return pts[pts.length - 1][1];
    };
  }
  var CANDS = [
    { text: '“recognize speech”', col: new THREE.Vector3(3.2, 1.75, 0.45), rank0: 1,
      f: pathFn([[0, 0.40], [0.03, 0.42], [0.13, 0.50], [0.165, 0.30], [0.26, 0.28], [0.29, 0.40], [0.41, 0.58], [0.45, 0.52], [0.53, 0.55], [0.61, 0.70], [0.69, 0.66], [0.83, 0.68], [0.90, 0.62], [1, 0.60]]) },
    { text: '“wreck a nice beach”', col: new THREE.Vector3(0.45, 1.5, 1.4), rank0: 0,
      f: pathFn([[0, 0.30], [0.03, 0.30], [0.13, 0.34], [0.2, 0.2], [0.29, 0.22], [0.41, 0.44], [0.49, 0.40], [0.61, 0.48], [0.69, 0.60], [0.83, 0.70], [0.9, 0.58], [1, 0.56]]) },
    { text: '“wreck an ice peach”', col: new THREE.Vector3(0.9, 0.95, 1.7), rank0: 2,
      f: pathFn([[0, 0.44], [0.03, 0.43], [0.13, 0.52], [0.2, 0.36], [0.3, 0.30], [0.41, 0.34], [0.5, 0.33], [0.6, 0.40], [0.7, 0.52], [0.83, 0.62], [0.92, 0.67], [1, 0.65]]) },
  ];

  /* ── 3. SHARED DRAWING FUNCTIONS (the persistent objects are drawn by the same code everywhere) ───── */
  // the waveform, column by column (slice offsets and per-column fade let it be cut and replaced)
  function drawWave(g, o) {
    // o: { x0, x1, y, amp, reveal, gap, jitter, colAlpha(c) | null, color, width }
    var cw = (o.x1 - o.x0) / NC;
    g.lineWidth = o.width || 2; g.strokeStyle = o.color; g.lineJoin = 'round';
    for (var c = 0; c < NC; c++) {
      var a = o.colAlpha ? o.colAlpha(c) : 1;
      if (a <= 0.003) continue;
      var i0 = Math.floor(c / NC * (NW - 1)), i1 = Math.floor((c + 1) / NC * (NW - 1));
      var lim = Math.floor(o.reveal * (NW - 1));
      if (i0 > lim) break;
      i1 = Math.min(i1, lim);
      var xOff = (c - NC / 2) * o.gap * 0.5, yOff = (c % 2 ? 1 : -1) * o.jitter;
      g.globalAlpha = a;
      g.beginPath();
      for (var i = i0; i <= i1; i++) {
        var x = o.x0 + i / (NW - 1) * (o.x1 - o.x0) + xOff, y = o.y + yOff - WAVE[i] * o.amp;
        if (i === i0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      if (o.gap > 0.01) {                              // slice frame: the cut becomes visible
        g.globalAlpha = a * Math.min(1, o.gap / 3) * 0.55;
        g.fillStyle = C.slate;
        g.fillRect(o.x0 + c * cw + xOff - 0.5, o.y - o.amp * 1.05 + yOff, 1, o.amp * 2.1);
      }
    }
    g.globalAlpha = 1;
  }

  // scene 1 (all states) and the 3D surface in scene 2 (final state) come from THIS function
  function drawAir(g, v, k0, k1, k2, cap, css) {
    g.fillStyle = C.night; g.fillRect(v.x0, v.y0, v.w, v.h);
    // editorial frame: registration ticks and machine labels
    g.fillStyle = C.slate; g.font = css.mono;
    g.textBaseline = 'alphabetic';
    g.fillText('INPUT · ONE SPOKEN SENTENCE', SP.x0, 236);
    g.textAlign = 'right'; g.fillText('SYNTHETIC SIGNAL · ILLUSTRATIVE', SP.x1, 236); g.textAlign = 'left';
    g.fillRect(SP.x0, 256, SPW, 1);
    var axisA = E.clamp(k2 * 2);
    if (axisA > 0) {
      g.globalAlpha = axisA;
      g.fillText('TIME →', SP.x0, SP.y1 + 46);
      g.save(); g.translate(SP.x0 - 26, SP.y1); g.rotate(-Math.PI / 2); g.fillText('PITCH →', 0, 0); g.restore();
      g.globalAlpha = 1;
    }
    var cw = SPW / NC, bh = SPH / NB;
    function morph(c) { return E.clamp(k2 * 1.7 - (c / NC) * 0.7); }
    // waveform (fades column by column as the picture replaces it)
    drawWave(g, { x0: SP.x0, x1: SP.x1, y: WAVE_Y, amp: WAVE_A, reveal: k0, gap: k1 * (1 - k2) * 6, jitter: k1 * (1 - k2) * 5,
      colAlpha: function (c) { return 1 - E.smooth(E.clamp(morph(c) * 3)); }, color: C.amber, width: 2 });
    // the picture: each slice turns into a column of pitch bands, bottom to top
    if (k2 > 0) {
      for (var c = 0; c < NC; c++) {
        var m = morph(c);
        if (m <= 0) continue;
        var rows = m * NB;
        for (var b = 0; b < NB; b++) {
          var u = E.clamp(rows - b);
          if (u <= 0) break;
          g.globalAlpha = u;
          g.fillStyle = cmap(G[c * NB + b]);
          g.fillRect(SP.x0 + c * cw, SP.y1 - (b + 1) * bh, cw - 1, bh - 1);
        }
      }
      g.globalAlpha = 1;
    }
    // the third caption is part of the picture (so the 3D surface carries it at the hand-off)
    if (cap > 0) {
      g.globalAlpha = cap; g.fillStyle = C.ink; g.font = css.cap;
      g.fillText('Sliced thin, it becomes a picture.', SP.x0, 900);
      g.globalAlpha = 1;
    }
  }

  /* ── 4. SCENE 1: AIR (2D motion graphics; type that acts) ──────────────────────────────────────────── */
  var airScene = {
    id: 'air',
    title: 'Air',
    enterWith: 'fade',
    beats: [
      { dur: 2.8, hold: 0.7, label: 'Words melt into air' },
      { dur: 2.2, hold: 0.6, label: 'Sliced' },
      { dur: 2.6, hold: 1.4, label: 'A picture' },
    ],
    notes: ['A sentence is spoken; its letters melt into the pressure wave a microphone records.',
      'The recogniser cuts the wave into thin slices of time.',
      'Each slice is measured pitch by pitch: the sentence becomes a picture (a spectrogram).'],
    create: function (ctx) {
      var layer = ctx.layer();
      var draw = new E.SharedDrawing(ctx.gfx, ctx.view);
      var bg = new E.Quad({ map: draw.texture, order: -10 });
      var css = { mono: ctx.type.css('mono', 18), cap: ctx.type.css('sansLight', 40) };
      var spoken = ctx.text('“recognize speech”', { x: 960, y: 580, size: 120, font: 'serifLightItalic', color: C.ink, align: 'center' });
      var cap0 = ctx.text('You say a sentence.', { x: SP.x0, y: 900, size: 40, font: 'sansLight', color: C.ink });
      var cap1 = ctx.text('A microphone hears only air pressure.', { x: SP.x0, y: 900, size: 40, font: 'sansLight', color: C.ink });
      layer.add(bg, spoken, cap0, cap1);
      var cues = new E.Cues();
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var k0 = s.p[0] >= 1 ? 1 : s.win(0, 1.0, 2.7, E.ease.inOutSine);
          var k1 = s.p[1] >= 1 ? 1 : s.win(1, 0.1, 1.9, E.ease.inOutCubic);
          var k2 = s.p[2] >= 1 ? 1 : s.win(2, 0, 2.2, E.ease.inOutCubic);
          var cap = s.p[2] >= 1 ? 1 : s.win(2, 1.0, 1.8);
          draw.draw('air' + k0.toFixed(3) + '|' + k1.toFixed(3) + '|' + k2.toFixed(3) + '|' + cap.toFixed(3),
            function (g, v) { drawAir(g, v, k0, k1, k2, cap, css); });
          // the spoken words: rise in, then each glyph melts (squash + blur) into the wave as it draws
          var pin = s.win(0, 0, 0.9), melt = s.win(0, 1.0, 2.6);
          var n = Math.max(1, spoken.glyphs.length);
          spoken.alpha = melt >= 1 ? 0 : 1;
          spoken.animate(E.spatial.all(spoken.revealFn(pin, { style: 'rise', by: 'word', stagger: 0.4 }), function (gl, m) {
            var u = E.ease.inCubic(E.clamp(melt * 1.7 - (gl.n / n) * 0.7));
            m.sy *= 1 - 0.94 * u; m.dy += u * -30; m.blur += u * 8; m.alpha *= 1 - u;
            m.r = E.lerp(m.r, 1.0, u); m.g = E.lerp(m.g, 0.71, u); m.b = E.lerp(m.b, 0.28, u);
          }));
          cap0.show(s.win(0, 0.5, 1.3), { style: 'rise', by: 'word', exit: s.win(1, 0, 0.4), exitStyle: 'fade' });
          cap1.show(s.win(1, 0.5, 1.4), { style: 'rise', by: 'word', exit: s.win(2, 0.2, 0.7), exitStyle: 'fade' });
          // sound: a single note for the voice; dry cuts for the slicing; a rising arpeggio as the picture forms
          cues.at('voice', s.at(0) > 0.25, s, function () { ctx.sfx('note', { gain: 0.35, pitch: 1 }); });
          for (var i = 0; i < 12; i++) {
            (function (i) { cues.at('cut' + i, k1 >= (i + 0.5) / 12 && s.p[1] > 0, s, function () { ctx.sfx('slice', { gain: 0.4, pitch: 1 + (i % 3) * 0.06 }); }); })(i);
          }
          for (var j = 0; j < 6; j++) {
            (function (j) { cues.at('arp' + j, k2 >= (j + 0.5) / 6.5 && s.p[2] > 0, s, function () { ctx.sfx('note', { gain: 0.16, pitch: RATIO[j] }); }); })(j);
          }
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 5. SCENE 2: RELIEF (cinematic 3D; portal; lit trails; spatial type) ──────────────────────────── */
  var reliefScene = {
    id: 'relief',
    title: 'Relief',
    enterWith: 'portal-in',
    beats: [
      { delay: 2.4, dur: 3.4, hold: 0.3, label: 'The picture lies down' },
      { dur: 3.4, hold: 0.7, label: 'Candidate sentences' },
      { dur: 2.8, hold: 1.4, label: 'The likeliest wins' },
    ],
    notes: ['The picture tilts into a landscape: loud pitches are high ground. A model reads it slice by slice.',
      'Several sentences fit the same sound: each is a trail across the land.',
      'A language check weighs them: the trail that also makes sense burns brightest.'],
    create: function (ctx) {
      var gfx = ctx.gfx;
      var rt = gfx.target({ depth: true, samples: 4 });
      var scene = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(40, 1, 0.05, 200);

      var sky = gfx.pass(E.NOISE + E.COLOR +
        'uniform float uLook; uniform vec3 uTop, uLow, uGlow;\n' +
        'void main(){ float n = fbm2(vUv * vec2(2.5, 1.2) + uTime * 0.008);\n' +
        '  vec3 c = mix(uLow, uTop, smoothstep(0.0, 1.0, vUv.y + 0.06 * n));\n' +
        '  float g = exp(-pow(length((vUv - vec2(0.12, 0.62)) * vec2(1.6, 2.4)), 2.0));\n' +
        '  fragColor = vec4((c + uGlow * g) * uLook, 1.0); }',
        { uLook: 0, uTop: new THREE.Vector3(0.030, 0.040, 0.070), uLow: new THREE.Vector3(0.008, 0.010, 0.018), uGlow: new THREE.Vector3(0.05, 0.035, 0.02) });

      var draw = new E.SharedDrawing(gfx, ctx.view, { mips: true });
      var css = { mono: ctx.type.css('mono', 18), cap: ctx.type.css('sansLight', 40) };

      // hierarchy: pivot (bottom edge of the sheet, rotates) → holder (sheet centre) → panel / sheet / land
      var pivot = new THREE.Group(), holder = new THREE.Group();
      scene.add(pivot); pivot.add(holder);
      var panelMat = E.litMaterial({ map: draw.texture, color: '#ffffff', unlit: true, fog: false });
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), panelMat);
      holder.add(panel);

      // one raking key light from the left, like a lamp across a relief map
      var light = { dir: new THREE.Vector3(-0.75, 0.42, -0.2).normalize(), color: new THREE.Color(2.6, 2.15, 1.7),
        sky: new THREE.Color(0.05, 0.06, 0.1), ground: new THREE.Color(0.02, 0.02, 0.03), rim: 0.25, spec: 0.0, gloss: 24, wrap: 0.1 };
      function landMaterial() {
        return E.litMaterial({ map: draw.texture, color: '#ffffff', light: light, fog: false,
          uniforms: { uSelf: { value: 1 } },
          surface: 'emissive += albedo * uSelf; albedo *= (1.0 - uSelf);' });
      }
      var sheetMat = landMaterial(), landMat = landMaterial();
      var sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sheetMat);
      sheet.position.z = -0.006; holder.add(sheet);

      // the land: a grid over the picture's rectangle, raised by the SAME energy grid
      var spW = SPW * K, spH = SPH * K, SX = 191, SY = 79;
      var landGeo = new THREE.PlaneGeometry(spW, spH, SX, SY);
      var lpos = landGeo.attributes.position, luv = landGeo.attributes.uv;
      var vH = new Float32Array(lpos.count), vU = new Float32Array(lpos.count), vF = new Float32Array(lpos.count);
      for (var i = 0; i < lpos.count; i++) {
        vU[i] = lpos.getX(i) / spW + 0.5; vF[i] = lpos.getY(i) / spH + 0.5; vH[i] = hsAt(vU[i], vF[i]);
      }
      var land = new THREE.Group(); holder.add(land);
      var landMesh = new THREE.Mesh(landGeo, landMat); land.add(landMesh);
      var lastRise = -1;
      function setRise(r) {
        if (Math.abs(r - lastRise) < 1e-4) return;
        lastRise = r;
        for (var i = 0; i < lpos.count; i++) lpos.setZ(i, -0.003 + r * HMAX * vH[i]);
        lpos.needsUpdate = true; landGeo.computeVertexNormals();
      }

      // a dark table under everything (never between camera and sheet)
      var floorLight = { dir: light.dir, color: new THREE.Color(0.7, 0.6, 0.5), sky: new THREE.Color(0.02, 0.025, 0.04), ground: new THREE.Color(0, 0, 0), rim: 0, spec: 0, gloss: 8, wrap: 0.1 };
      var floorMat = E.litMaterial({ color: '#05070c', light: floorLight, fog: { color: new THREE.Color(0.008, 0.01, 0.018), density: 0.18 },
        surface: 'albedo *= 0.6 + 0.5 * fbm2(vW.xz * 1.7);' });
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
      floor.rotation.x = -Math.PI / 2; scene.add(floor);

      // trails: one tube per candidate reading, lying on the land
      var trails = CANDS.map(function (cd) {
        var pts = [];
        for (var k = 0; k <= 140; k++) {
          var u = 0.015 + 0.97 * k / 140, f = cd.f(u);
          pts.push(new THREE.Vector3((u - 0.5) * spW, (f - 0.5) * spH, HMAX * hsAt(u, f) + 0.022));
        }
        var mat = E.litMaterial({ color: '#000000', light: light, fog: false,
          uniforms: { uReveal: { value: 0 }, uGlow: { value: 0 }, uCol: { value: cd.col.clone() } },
          surface: 'if (vUv.x > uReveal) discard; albedo = vec3(0.0); emissive += uCol * uGlow;' });
        var mesh = new THREE.Mesh(E.geometry.tube(pts, { radius: 0.011, radial: 6, segments: 280 }), mat);
        land.add(mesh);
        return { mesh: mesh, mat: mat, end: pts[pts.length - 1] };
      });

      // labels: spatial type above the far end of the trails (billboarded to the camera)
      var labels = CANDS.map(function (cd, i) {
        var b = ctx.text(cd.text, { size: 44, font: i === 0 ? 'monoMedium' : 'mono', color: C.ink, align: 'right', valign: 'middle' });
        var grp = b.in3D(0.0022, 1.25);
        b.mat.depthTest = true;
        scene.add(grp);
        return { b: b, grp: grp, s0: grp.scale.clone() };   // in3D keeps metres-per-unit in the group's scale
      });
      var tmpV = new THREE.Vector3();

      var layer = ctx.layer();
      var caps = [
        ctx.text('A model reads it, slice by slice.', { x: 200, y: 990, size: 40, font: 'sansLight', color: C.ink }),
        ctx.text('Many sentences fit the same sound.', { x: 200, y: 990, size: 40, font: 'sansLight', color: C.ink }),
        ctx.text([{ t: 'It keeps the one that ' }, { t: 'makes sense.', color: C.amber }], { x: 200, y: 990, size: 40, font: 'sansLight', color: C.ink }),
      ];
      caps.forEach(function (t) { layer.add(t); });

      var surf, rail, lc = [], H = 1, pivotY = 0, landC = new THREE.Vector3(), labelBase = [];
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
      function flatWorld(lx, ly, lz, out) {           // holder-local point → world, when the sheet lies flat
        return out.set(pivot.position.x + lx, pivot.position.y + lz, pivot.position.z - (ly + H / 2));
      }
      function layout() {
        surf = E.framing.viewSurface(ctx.view, K, PANEL_CENTER);
        H = surf.h;
        pivotY = surf.center.y - surf.h / 2;
        pivot.position.set(surf.center.x, pivotY, surf.center.z);
        holder.position.set(0, surf.h / 2, 0);
        panel.scale.set(surf.w, surf.h, 1);
        sheet.scale.set(surf.w, surf.h, 1);
        floor.position.y = pivotY - 0.03;
        lc = surf.corners.map(function (p) { return p.clone().sub(surf.center); });
        var v = ctx.view, vcx = v.x0 + v.w / 2, vcy = v.y0 + v.h / 2;
        land.position.set(((SP.x0 + SP.x1) / 2 - vcx) * K, (vcy - (SP.y0 + SP.y1) / 2) * K, 0);
        for (var i = 0; i < luv.count; i++) {        // the land samples the picture's own pixels
          var dx = SP.x0 + vU[i] * SPW, dy = SP.y1 - vF[i] * SPH;
          luv.setXY(i, (dx - v.x0) / v.w, 1 - (dy - v.y0) / v.h);
        }
        luv.needsUpdate = true;
        flatWorld(land.position.x, land.position.y, 0, landC);
        // label anchors: above the far end of trail A, stacked
        labelBase = trails.map(function (tr) {
          return flatWorld(land.position.x + tr.end.x, land.position.y + tr.end.y, tr.end.z, new THREE.Vector3());
        });
        var D0 = E.framing.fillDistance(surf.h, 40), cx = surf.center.x, cy = surf.center.y, cz = surf.center.z;
        var L = landC;
        rail = new E.Rail([
          { t: 0, pos: [cx, cy + 0.15, cz + D0 + 0.9], look: [cx, cy - 0.05, cz], fov: 40, hold: true },
          { t: 0.5, pos: [cx - 0.9, cy + 0.9, cz + D0 * 0.9], look: [L.x, pivotY + 0.4, L.z * 0.6], fov: 40 },
          { t: 1, pos: [L.x - 1.55, pivotY + 1.35, L.z + 2.75], look: [L.x + 0.15, pivotY + 0.08, L.z - 0.15], fov: 40, hold: true },
          { t: 2, pos: [L.x - 0.85, pivotY + 1.0, L.z + 2.3], look: [L.x + 0.5, pivotY + 0.14, L.z - 0.2], fov: 41, hold: true },
          { t: 3, pos: [L.x + 0.55, pivotY + 1.05, L.z + 2.15], look: [L.x + 1.3, pivotY + 0.36, L.z - 0.3], fov: 40, hold: true },
        ]);
        lastRise = -1;
      }
      var look = 0;
      var cues = new E.Cues();

      return {
        init: layout,
        resize: layout,
        enter: function () { cues.reset(); },
        update: function (s) {
          var e = E.ease.inOutCubic(E.clamp(s.enter / 0.95));
          var tilt = s.p[0] >= 1 ? 1 : s.win(0, 0, 3.0, E.ease.inOutCubic);
          var capK = 1 - E.smooth(E.clamp(tilt * 2.5));             // 1 until the tilt starts → same key as scene 1's final frame
          draw.draw('air' + (1).toFixed(3) + '|' + (1).toFixed(3) + '|' + (1).toFixed(3) + '|' + capK.toFixed(3),
            function (g, v) { drawAir(g, v, 1, 1, 1, capK, css); });
          var rise = s.p[0] >= 1 ? 1 : s.win(0, 1.0, 3.4, E.ease.inOutSine);
          var k1 = s.win(1, 0, 3.0, E.ease.inOutSine), k2 = s.win(2, 0, 2.4, E.ease.inOutCubic);
          pivot.rotation.x = -Math.PI / 2 * tilt;
          setRise(rise);
          var swap = tilt > 0 || rise > 0;
          panel.visible = !swap; sheet.visible = swap; land.visible = swap;
          sheetMat.uniforms.uSelf.value = landMat.uniforms.uSelf.value = 1 - 0.62 * E.smooth(E.clamp(tilt * 1.2));

          // camera: from the portal pose, pull back with the entrance, then follow the rail
          rail.sample(tilt + k1 + k2, pose);
          if (tilt <= 0) {
            var D0 = E.framing.fillDistance(surf.h, 40);
            var pp = new THREE.Vector3(surf.center.x, surf.center.y, surf.center.z + D0);
            pose.pos.lerpVectors(pp, pose.pos, e);
            pose.look.lerpVectors(surf.center, pose.look, e);
            pose.fov = 40;
          }
          E.handheld(pose, s.t, 0.006 * e);
          pose.fov = E.lerp(pose.fov, E.framing.fovForAspect(pose.fov, gfx.aspect), e);
          E.applyPose(cam, pose, gfx.aspect);
          scene.updateMatrixWorld();

          look = E.smooth(E.invLerp(0.25, 0.95, s.enter));
          sky.uniforms.uLook.value = look;
          sky.uniforms.uTime.value = s.t;

          // trails: draw in one after another; then the likeliest burns, the others go dark
          trails.forEach(function (tr, i) {
            var r = s.p[1] >= 1 ? 1 : s.win(1, 0.15 + i * 0.7, 1.55 + i * 0.7, E.ease.inOutSine);
            tr.mat.uniforms.uReveal.value = r * 1.001;
            var base = 1.0 * E.smooth(E.clamp(r * 4));
            var fin = i === 0 ? E.lerp(1, 2.6, k2) : E.lerp(1, 0.12, k2);
            tr.mat.uniforms.uGlow.value = base * fin;
            tr.mesh.visible = r > 0;
          });
          // labels: rank stack above the far end; the winner rises, the others sink and blur
          labels.forEach(function (lb, i) {
            var cd = CANDS[i], tr = trails[i];
            var pin = s.win(1, 0.9 + i * 0.7, 1.9 + i * 0.7);
            var h0 = 0.3 + (2 - cd.rank0) * 0.2, h1 = i === 0 ? 0.86 : 0.14 + (2 - cd.rank0) * 0.13;
            var hh = E.lerp(h0, h1, k2);
            var base = labelBase[i];
            lb.grp.position.set(base.x - 0.04, base.y + hh, base.z);
            lb.grp.lookAt(cam.position);
            lb.grp.scale.copy(lb.s0).multiplyScalar(i === 0 ? 1 + 0.35 * k2 : 1);
            lb.b.alpha = pin > 0 ? 1 : 0;
            lb.b.animate(E.spatial.all(lb.b.revealFn(pin, { style: 'type', by: 'glyph' }), function (g, m) {
              if (i === 0) { m.r = E.lerp(m.r, 1.0, k2); m.g = E.lerp(m.g, 0.72, k2); m.b = E.lerp(m.b, 0.3, k2); }
              else { m.alpha *= 1 - 0.75 * k2; m.blur += 3 * k2; m.dy += k2 * 10 * E.hash1(g.n + i * 9); }
            }));
          });
          var inK = E.smooth(E.invLerp(0.82, 1, s.enter));
          caps[0].show(s.win(0, 1.6, 2.6) * inK, { style: 'blur', by: 'word', exit: s.win(1, 0, 0.5) });
          caps[1].show(s.win(1, 1.4, 2.3), { style: 'blur', by: 'word', exit: s.win(2, 0, 0.5) });
          caps[2].show(s.win(2, 0.9, 1.8), { style: 'blur', by: 'word' });

          cues.at('rumble', s.at(0) > 0.6, s, function () { ctx.sfx('rumble', { gain: 0.55 }); });
          [0, 1, 2].forEach(function (i) {
            cues.at('trail' + i, s.at(1) > 0.25 + i * 0.7, s, function () { ctx.sfx('note', { gain: 0.24, pitch: [1, 5 / 4, 3 / 2][i] }); });
          });
          cues.at('dim', s.at(2) > 0.2, s, function () { ctx.sfx('note', { gain: 0.12, pitch: 0.5 }); });
          cues.at('win', s.at(2) > 0.6, s, function () { ctx.sfx('chord', { gain: 0.5 }); });
          ctx.audio.param('rise', rise);
        },
        render: function (target, s) {
          sky.render(rt, true);
          gfx.draw(scene, cam, rt, { clear: false });
          ctx.post.run(rt, target, { amount: look, tone: 'shoulder', knee: 0.85, exposure: 0.05, bloom: 0.65, bloomThreshold: 1.0,
            halation: 0.2, contrast: 1.06, saturation: 1.02, temperature: -0.01, lift: [0.004, 0.006, 0.012],
            vignette: 0.34, grain: 0.02, time: s.t });
          layer.render(target);
        },
        portal: {
          in: function (s) {
            if (s.enter <= 0) return { corners: E.framing.FULL_QUAD, alpha: 1 };
            var wc = lc.map(function (p) { return holder.localToWorld(p.clone()); });
            return { corners: E.framing.projectQuad(wc, cam), alpha: 1 - E.smooth(E.invLerp(0.06, 0.34, s.enter)) };
          },
        },
      };
    },
  };

  /* ── 6. SCENE 3: CAPTION (editorial typography; UI as narrator; callback to the waveform) ─────────── */
  var captionScene = {
    id: 'caption',
    title: 'Caption',
    enterWith: 'collapse',
    beats: [
      { delay: 0.9, dur: 4.6, hold: 0.5, label: 'The caption revises itself' },
      { dur: 2.4, hold: 3.8, label: 'Payoff' },
    ],
    notes: ['A live caption shows its first guess, then rewrites it when more sound arrives.',
      'It never hears words. It weighs them.'],
    create: function (ctx) {
      var layer = ctx.layer();
      var bg = new E.Quad({ color: C.night, order: -10 });
      var wdraw = new E.SharedDrawing(ctx.gfx, ctx.view);
      var wquad = new E.Quad({ map: wdraw.texture, order: -9 });
      var FINAL = 'recognize speech', FIRST = 'wreck a nice';
      var line = ctx.text(FINAL, { x: 0, y: 560, size: 108, font: 'serifLight', color: C.ink });
      var finalW = line.width, X0 = 960 - finalW / 2;
      line.x = X0;
      var sel = new E.Quad({ color: C.amber, radius: 6, order: 1 });
      var caret = new E.Quad({ color: C.amber, order: 3 });
      var dot = new E.Quad({ color: C.amber, radius: 7, order: 3 });
      var tag = ctx.text('LIVE CAPTION', { x: X0 + 26, y: 412, size: 20, font: 'monoMedium', color: C.slate, tracking: 0.18 });
      var status = [
        ctx.text('first guess', { x: X0, y: 760, size: 22, font: 'mono', color: C.slate, tracking: 0.08 }),
        ctx.text('more sound arrived → rewritten', { x: X0, y: 760, size: 22, font: 'mono', color: C.slate, tracking: 0.08 }),
      ];
      var pay = ctx.text([{ t: 'It never hears words. ', font: 'serifLight' }, { t: 'It weighs them.', font: 'serifItalic', color: C.amber }],
        { x: 960, y: 850, size: 66, color: C.ink, align: 'center' });
      var foot = ctx.text('ILLUSTRATIVE · SIMPLIFIED PIPELINE · SYNTHETIC SIGNAL', { x: 960, y: 1030, size: 16, font: 'mono', color: C.slate, align: 'center', tracking: 0.2 });
      layer.add(bg, wquad, sel, line, caret, dot, tag, status[0], status[1], pay, foot);
      var cues = new E.Cues();
      var CPS = 13;
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          wquad.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var t = s.at(0), done0 = s.p[0] >= 1;
          // callback: the same waveform, now under the words; it flattens into their underline
          var fl = done0 ? 1 : s.win(0, 3.0, 4.4, E.ease.inOutCubic);
          var wa = s.p[0] > 0 || s.enter > 0.5 ? 1 : 0;
          wdraw.draw('w3' + fl.toFixed(3) + wa, function (g, v) {
            g.clearRect(v.x0, v.y0, v.w, v.h);
            if (!wa) return;
            var x0 = E.lerp(SP.x0, X0, fl), x1 = E.lerp(SP.x1, X0 + finalW, fl);
            drawWave(g, { x0: x0, x1: x1, y: E.lerp(668, 594, fl), amp: 62 * (1 - fl), reveal: 1, gap: 0, jitter: 0,
              colAlpha: function () { return E.lerp(0.32, 0.9, fl); }, color: C.amber, width: E.lerp(1.5, 3, fl) });
          });
          // typing script: first guess → selected → deleted → retyped
          var txt, phase;
          if (done0) { txt = FINAL; phase = 3; }
          else if (t < 1.1) { txt = E.typed(FIRST, t, 0.0, CPS); phase = 0; }
          else if (t < 1.65) { txt = FIRST; phase = 1; }
          else if (t < 1.8) { txt = ''; phase = 2; }
          else { txt = E.typed(FINAL, t, 1.8, CPS); phase = 3; }
          line.set(txt.length ? txt : ' ');
          line.alpha = txt.length ? 1 : 0;
          var amberK = phase === 3 ? 1 : 0;
          line.animate(function (g, m) { if (amberK) { m.r = 1.0; m.g = 0.74; m.b = 0.36; } });
          var w = txt.length ? line.width : 0;
          var selK = phase === 1 ? s.win(0, 1.1, 1.5, E.ease.outCubic) : 0;
          sel.set(X0 - 8, 470, (w + 16) * selK, 118); sel.alpha(selK > 0 ? 0.3 : 0);
          var typing = (phase === 0 && t < 1.0) || (phase === 3 && !done0 && t < 3.1);
          var blink = Math.floor(s.t * 2.2) % 2 === 0;
          var caretOn = s.p[1] <= 0 && (typing || blink);
          caret.set(X0 + w + 8, 470, 5, 112); caret.alpha(caretOn && (s.p[0] > 0) ? 1 : 0);
          dot.set(X0, 398, 14, 14); dot.alpha((Math.floor(s.t * 1.6) % 2 === 0 ? 1 : 0.35) * (1 - s.win(1, 0, 0.6)) * (s.p[0] > 0 ? 1 : 0));
          tag.show(s.win(0, 0, 0.4), { style: 'fade', by: 'line', exit: s.win(1, 0, 0.6) });
          status[0].show(s.win(0, 0.2, 0.6), { style: 'type', by: 'glyph', exit: s.win(0, 1.6, 1.8) });
          status[1].show(s.win(0, 2.9, 3.6), { style: 'type', by: 'glyph', exit: s.win(1, 0, 0.6) });
          pay.show(s.win(1, 0.1, 1.9), { style: 'rise', by: 'word', stagger: 0.5 });
          foot.show(s.win(1, 1.4, 2.4), { style: 'fade', by: 'line' });
          // sound: a dry key per character, a tick for the selection, a soft chord for the payoff
          for (var i = 1; i <= FIRST.length; i++) (function (i) { cues.at('a' + i, phase === 0 && txt.length >= i, s, function () { ctx.sfx('key', { gain: 0.3 }); }); })(i);
          cues.at('sel', phase === 1, s, function () { ctx.sfx('tick', { gain: 0.35 }); });
          cues.at('del', phase === 2, s, function () { ctx.sfx('slice', { gain: 0.4, pitch: 0.8 }); });
          for (var j = 1; j <= FINAL.length; j++) (function (j) { cues.at('b' + j, phase === 3 && !done0 && txt.length >= j, s, function () { ctx.sfx('key', { gain: 0.3 }); }); })(j);
          cues.at('final', s.at(0) > 3.1, s, function () { ctx.sfx('note', { gain: 0.3, pitch: 2 }); });
          cues.at('pay', s.at(1) > 0.9, s, function () { ctx.sfx('chord', { gain: 0.35 }); });
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 7. AUDIO: everything in D (pads on D2; tonal hits pitched by just ratios) ─────────────────────── */
  var dsp = E.dsp;
  var D2 = 73.42, D4 = 293.66;
  var audio = {
    bank: {
      'pad.d': { prio: 4, make: function () { return dsp.loopPad({ base: D2, partials: [[1, 1], [1.5, 0.35], [2, 0.5], [3, 0.2], [4, 0.08]], seconds: 10, seed: 4, drift: 0.25 }); } },
      'pad.high': { prio: 4, make: function () { return dsp.loopPad({ base: D4, partials: [[1, 0.5], [1.25, 0.25], [1.5, 0.35], [2, 0.15]], seconds: 10, seed: 9, drift: 0.2 }); } },
      'pad.air': { prio: 4, make: function () { return dsp.loopNoise({ seconds: 6, seed: 5, lp: 1400, hp: 160 }); } },
      note: { prio: 2, make: function () {
        var o = dsp.buf(2.2);
        dsp.partial(o[0], D4, 0.5, 1.4, { attack: 0.004 });
        dsp.partial(o[0], D4 * 2, 0.16, 0.8, { attack: 0.003 });
        dsp.partial(o[0], D4 * 3, 0.06, 0.5);
        dsp.partial(o[0], D4 * 4.2, 0.03, 0.18);
        return dsp.finish(o, 0.5);
      } },
      slice: { prio: 2, make: function () {
        var o = dsp.buf(0.25);
        dsp.filteredNoise(o[0], dsp.noiseGen(21), { dur: 0.05, mode: 'hp', freq: function () { return 3200; }, env: function (u) { return (1 - u) * (1 - u); }, gain: 0.6 });
        dsp.partial(o[0], D4 * 4, 0.12, 0.06, { attack: 0.001 });
        return dsp.finish(o, 0.45);
      } },
      rumble: { prio: 2, make: function () {
        var o = dsp.buf(2.4);
        dsp.sweep(o[0], { dur: 2.0, freq: function (u) { return 55 - 18 * u; }, env: function (u) { return Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u * 0.3); } });
        dsp.filteredNoise(o[0], dsp.noiseGen(8), { dur: 2.0, mode: 'lp', freq: function (u) { return 220 + 260 * u; }, env: function (u) { return Math.sin(Math.PI * u); }, gain: 0.35 });
        return dsp.finish(o, 0.5);
      } },
      chord: { prio: 2, make: function () {
        var o = dsp.buf(4, 2);
        [o[0], o[1]].forEach(function (ch, c) {
          dsp.partial(ch, D4 / 2 * (1 + c * 0.002), 0.3, 3.2, { attack: 0.5 });
          dsp.partial(ch, D4 / 2 * 5 / 4, 0.2, 3.0, { attack: 0.7 });
          dsp.partial(ch, D4 / 2 * 3 / 2, 0.2, 2.8, { attack: 0.8 });
          dsp.partial(ch, D4 * (1 + c * 0.003), 0.12, 2.5, { attack: 0.9 });
        });
        return dsp.finish(o, 0.45);
      } },
    },
    hits: {
      note: { variants: ['note'], gain: 0.7, send: 0.5 },
      slice: { variants: ['slice'], gain: 0.6, send: 0.15, jitter: 0.03, gap: 0.03, bus: 'ui' },
      rumble: { variants: ['rumble'], gain: 0.8, send: 0.4 },
      chord: { variants: ['chord'], gain: 0.7, send: 0.6 },
    },
    beds: {
      air: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.air = this.pad('pad.air', { lowpass: 1200, send: 0.2 }); this.d = this.pad('pad.d', { lowpass: 500, send: 0.4 }); this.air.level(0.05, 2); this.d.level(0.05, 2); }
          onBeat(b) { this.d.level(b >= 2 ? 0.09 : 0.05, 2); this.d.cutoff(b >= 2 ? 900 : 500, 1.5); }
        };
        return new B(kit);
      },
      relief: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.air = this.pad('pad.air', { lowpass: 900, send: 0.3 }); this.d = this.pad('pad.d', { lowpass: 700, send: 0.5 }); this.hi = this.pad('pad.high', { lowpass: 1800, send: 0.6 }); this.air.level(0.04, 2); this.d.level(0.11, 2); this.hi.level(0, 1); }
          onBeat(b) { this.hi.level(b >= 2 ? 0.05 : 0, 2.5); }
          onParam(n, v) { if (n === 'rise') this.d.cutoff(700 + 1500 * v, 0.5); }
        };
        return new B(kit);
      },
      caption: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.air = this.pad('pad.air', { lowpass: 1600, send: 0.2 }); this.hi = this.pad('pad.high', { lowpass: 2200, send: 0.6 }); this.d = this.pad('pad.d', { lowpass: 600, send: 0.5 }); this.air.level(0.03, 2); this.hi.level(0.04, 2); this.d.level(0.03, 2); }
          onBeat(b) { this.d.level(b >= 1 ? 0.08 : 0.03, 2.5); }
        };
        return new B(kit);
      },
    },
    transitions: {},
  };

  /* ── 8. REGISTRATION ─────────────────────────────────────────────────────────────────────────────── */
  return {
    title: 'It Weighs Them',
    scenes: [airScene, reliefScene, captionScene],
    audio: audio,
    transitions: { collapse: E.transitions.line(1.4) },
  };
};
