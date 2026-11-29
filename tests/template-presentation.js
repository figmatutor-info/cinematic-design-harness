/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 * PRESENTATION TEMPLATE (plain JavaScript, no build step)
 *
 * This file is the ONLY thing written per presentation. The engine is NOT in this file: it arrives as the
 * argument `E` (= window.CinematicEngine, the frozen, verified engine bundle). Assemble with:
 *     python3 tools/assemble.py template/presentation.js -o out.html
 *
 * It demonstrates every core capability in three scenes. Its content is a neutral placeholder: REPLACE the
 * story, drawings, palette, words, sounds and camera. Keep the mechanics. Each capability is marked ◆.
 *   ◆ scene registration        → the returned { scenes: [...] }
 *   ◆ beat choreography         → beats[], s.win / s.at / s.since, Cues
 *   ◆ SharedDrawing             → drawCard() used by scene 1 AND as the panel texture in scene 2
 *   ◆ pixel-matched portal      → scene 2 enterWith 'portal' + portal.in + post amount ramp
 *   ◆ spatial typography        → TextBlock.in3D + spatial.* glyph functions; 2D reveals and custom animate
 *   ◆ custom shaders            → gfx.pass (GLSL3 backdrop) + litMaterial hooks (worldVertex, surface)
 *   ◆ camera choreography       → Rail keyframes over beat progress + handheld + fovForAspect
 *   ◆ post-processing           → ctx.post.run (tone, bloom, grade, vignette, grain), amount ramp
 *   ◆ procedural audio          → design { bank, hits, beds } with dsp generators, a Bed per scene, ctx.sfx
 *   ◆ playback controls         → built into the runtime: → / Space next, ← back, A autoplay, P pause, M sound,
 *                                 F fullscreen, H help, R restart; #scene-id-2 deep links; ?selftest
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE;

  /* ── 1. ART DIRECTION TOKENS (replace) ──────────────────────────────────────────────────────────────── */
  var C = { paper: '#efe9df', ink: '#1d1c1a', accent: '#d9572b', muted: '#8d877c', night: '#0b0c0f' };
  var K = 0.0025;                        // metres per design unit for the 3D panel (1920 units → 4.8 m)
  var PANEL_CENTER = new THREE.Vector3(0, 1.6, 0);

  /* ── 2. SHARED DRAWING (◆ SharedDrawing): one function paints scene 1 AND the panel in scene 2 ─────────
   * Draw in view units: the 1920×1080 design space, y down. On other aspect ratios the visible area
   * (v.x0..v.x1, v.y0..v.y1) is larger, so fill it, and keep the important content inside 0..1920 × 0..1080. */
  function drawCard(g, v, k) {              // k = 0..1 drawing progress (part of the memo key)
    g.fillStyle = C.paper; g.fillRect(v.x0, v.y0, v.w, v.h);
    g.fillStyle = C.ink; g.font = '300 96px "Fraunces"'; g.textBaseline = 'alphabetic';
    g.fillText('A placeholder', 150, 330);
    g.fillText('that becomes a place.', 150, 440);
    g.fillStyle = C.muted; g.font = '400 24px "IBM Plex Mono"';
    g.fillText('REPLACE THIS DRAWING · SharedDrawing → portal', 154, 520);
    // a diagram that draws itself with k: 12 nodes on a ring, linked in order
    var cx = 1400, cy = 560, r = 250, n = 12, shown = k * n;
    g.lineWidth = 3; g.strokeStyle = C.ink;
    g.beginPath();
    for (var i = 0; i <= Math.min(n, Math.floor(shown)); i++) {
      var a = -Math.PI / 2 + (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    for (var j = 0; j < n; j++) {
      var u = E.clamp(shown - j), b = -Math.PI / 2 + (j / n) * Math.PI * 2;
      if (u <= 0) continue;
      g.fillStyle = j === 7 ? C.accent : C.ink;
      g.beginPath(); g.arc(cx + Math.cos(b) * r, cy + Math.sin(b) * r, (j === 7 ? 22 : 12) * E.ease.outBack(u), 0, Math.PI * 2); g.fill();
    }
  }

  /* ── 3. SCENE 1: conventional 2D slide (◆ beats, Cues, sfx) ─────────────────────────────────────────── */
  var cardScene = {
    id: 'card',
    title: 'The card',
    enterWith: 'fade',
    beats: [
      { dur: 0.8, hold: 2.5, label: 'Card' },               // beat 0: the slide is simply there
      { dur: 3.0, hold: 1.5, label: 'Diagram draws' },      // beat 1: the diagram draws itself
    ],
    notes: ['Presenter note for beat 0.', 'Presenter note for beat 1.'],
    create: function (ctx) {
      var layer = ctx.layer();
      var draw = new E.SharedDrawing(ctx.gfx, ctx.view);
      var bg = new E.Quad({ map: draw.texture, order: -10 });
      layer.add(bg);
      var cues = new E.Cues();                               // one-shots that never fire on seek / rewind / warm-up
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var k = s.p[1] >= 1 ? 1 : s.win(1, 0, 2.6, E.ease.inOutCubic);   // exact final state when the beat is done
          draw.draw('card' + k.toFixed(3), function (g, v) { drawCard(g, v, k); });
          for (var i = 0; i < 12; i++) {
            (function (i) { cues.at('node' + i, k * 12 >= i + 0.5, s, function () { ctx.sfx('tick', { gain: 0.35, pitch: 1 + i * 0.03 }); }); })(i);
          }
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 4. SCENE 2: the card becomes a panel in a 3D world (◆ portal, shaders, camera, spatial type, post) ─ */
  var fieldScene = {
    id: 'field',
    title: 'The field',
    enterWith: 'portal',                                     // pixel-matched: needs portal.in below
    beats: [
      { dur: 5.5, hold: 1, label: 'Pull back' },
      { dur: 6.0, hold: 2.5, label: 'Words in space' },
    ],
    create: function (ctx) {
      var gfx = ctx.gfx;
      var rt = gfx.target({ depth: true, samples: 4 });      // owned by this scene; parked when far away
      var scene = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(40, 1, 0.05, 300);

      // ◆ custom shader 1: a fullscreen GLSL3 backdrop (gfx.pass). Every pass gets vUv, uRes, uTime, fragColor.
      var sky = gfx.pass(E.NOISE + E.COLOR +
        'uniform float uLook; uniform vec3 uTop, uLow;\n' +
        'void main(){ float n = fbm2(vUv * vec2(3.0, 1.5) + uTime * 0.01);\n' +
        '  vec3 c = mix(uLow, uTop, smoothstep(0.0, 1.0, vUv.y + 0.08 * n));\n' +
        '  fragColor = vec4(c * uLook, 1.0); }',             // linear HDR; graded later by ctx.post
        { uLook: 0, uTop: new THREE.Vector3(0.05, 0.06, 0.09), uLow: new THREE.Vector3(0.012, 0.012, 0.016) });

      // the panel: SAME drawing function + key as scene 1's last frame, unlit, so pixels match at enter = 0
      var draw = new E.SharedDrawing(gfx, ctx.view, { mips: true });
      var panelMat = E.litMaterial({ map: draw.texture, color: '#ffffff', unlit: true, fog: false });
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), panelMat);
      scene.add(panel);

      // ◆ custom shader 2: instanced tiles animated on the GPU (litMaterial worldVertex + surface hooks)
      var light = { dir: new THREE.Vector3(-0.4, 0.7, 0.6).normalize(), color: new THREE.Color(2.0, 1.85, 1.6), sky: new THREE.Color(0.06, 0.07, 0.1), rim: 0.5 };
      var tileMat = E.litMaterial({
        color: '#cfc7b8', light: light, instanced: true,
        fog: { color: new THREE.Color(0.012, 0.012, 0.016), density: 0.06 },
        uniforms: { uRise: { value: 0 } },
        worldVertex: 'wp.y += sin(iData.x * 6.2831 + uTime * 0.4) * 0.12 * uRise;',
        surface: 'emissive += vec3(1.0, 0.36, 0.14) * vData.y * 2.5;',   // fragment hooks read vData/vInst (vertex hooks read iData)
      });
      var N = 420, rnd = E.rng(7), WORD_POCKET = new THREE.Vector3(-7.8, 2.2, -8.6);
      var field = new E.InstancedField(new THREE.BoxGeometry(1, 0.62, 0.02), N, tileMat);
      field.each(function (i, o) {
        var a = rnd() * Math.PI * 2, d = 4 + rnd() * 22;
        o.pos.set(Math.cos(a) * d, rnd() * 5 - 1.2, -2 - rnd() * 30);      // all BEHIND the panel (z < 0): nothing may sit in front of it at the hand-off
        if (o.pos.x < -1.0 && o.pos.z > WORD_POCKET.z - 3) o.pos.z -= 14;     // left side: nothing between the camera and the words (one subject per frame)
        o.scale = 0.35 + rnd() * 0.8;
        o.quat.setFromEuler(new THREE.Euler(0, (rnd() - 0.5) * 0.8, 0));
        o.data.set(rnd(), rnd() < 0.05 ? 1 : 0, 0, 0);
      });
      scene.add(field.mesh);

      // ◆ spatial typography: glyph-engine text placed in the 3D world (depth-tested, per-glyph animation kept)
      var WORDS = ['replace', 'these', 'words'];
      var words = WORDS.map(function (w, i) {
        var b = ctx.text(w, { size: 140, font: i === 2 ? 'serifItalic' : 'serifLight', color: i === 2 ? C.accent : '#f1ebe0', align: 'center' });
        var grp = b.in3D(0.006, 1.4);                        // metres per design unit, HDR gain
        b.mat.depthTest = true;
        grp.position.set(-7.2 - i * 0.6, 3.1 - i * 0.85, -7 - i * 1.6);   // a stepped column of words, left of the panel
        grp.rotation.y = 0.55;                                 // turned towards where the camera ends
        scene.add(grp);
        return b;
      });

      // ◆ camera choreography: a Rail over beat progress (0..2); hold keys come to rest
      var rail = new E.Rail([
        { t: 0, pos: [0, 1.6, 3.2], look: [0, 1.6, 0], fov: 40, hold: true },
        { t: 1, pos: [4.5, 2.2, 8.5], look: [0.4, 1.5, -2], fov: 42, hold: true },
        { t: 1.55, pos: [1.5, 2.3, 7.0], look: [-4.5, 2.0, -6], fov: 44 },
        { t: 2, pos: [-3.4, 2.3, 0.6], look: [-8.4, 2.1, -9.0], fov: 42, hold: true },
      ]);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
      var portalPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };

      // 2D caption layer over the 3D frame (narrator voice; not lit by the world)
      var layer = ctx.layer();
      var caption = ctx.text('Replace this caption.', { x: 120, y: 980, size: 40, font: 'serifLight', color: '#efe6d8' });
      layer.add(caption);

      var surf;
      function layout() {                                     // runs on init and on every resize/aspect change
        surf = E.framing.viewSurface(ctx.view, K, PANEL_CENTER);
        panel.position.copy(surf.center);
        panel.scale.set(surf.w, surf.h, 1);
      }
      var look = 0;
      var cues = new E.Cues();

      return {
        init: layout,
        resize: layout,
        enter: function () { cues.reset(); },
        update: function (s) {
          draw.draw('card' + (1).toFixed(3), function (g, v) { drawCard(g, v, 1); });   // identical key/function/args to scene 1's final frame
          // portal pose: straight at the panel from the distance where it exactly fills the frame
          var D0 = E.framing.fillDistance(surf.h, 40);
          portalPose.pos.set(surf.center.x, surf.center.y, surf.center.z + D0);
          portalPose.look.copy(surf.center);
          portalPose.fov = 40;
          rail.sample(s.p[0] + s.p[1], pose);
          // blend from the portal pose into the rail with the entrance (s.enter: 0 → 1 during the portal)
          var e = E.ease.inOutCubic(E.clamp(s.enter / 0.95));
          pose.pos.lerpVectors(portalPose.pos, pose.pos, e);
          pose.look.lerpVectors(portalPose.look, pose.look, e);
          pose.fov = E.lerp(40, pose.fov, e);
          E.handheld(pose, s.t, 0.012 * e);                   // breathing camera, zero at the hand-off
          pose.fov = E.lerp(pose.fov, E.framing.fovForAspect(pose.fov, gfx.aspect), e);
          E.applyPose(cam, pose, gfx.aspect);

          look = E.smooth(E.invLerp(0.25, 0.95, s.enter));    // the 3D "look" ramps in after the hand-off
          sky.uniforms.uLook.value = look;
          sky.uniforms.uTime.value = s.t;
          tileMat.uniforms.uTime.value = s.t;
          tileMat.uniforms.uRise.value = s.win(0, 1, 5);
          panelMat.uniforms.uTime.value = s.t;

          words.forEach(function (b, i) {                    // spatial type: reveal by glyph, then a slow wave
            var pin = s.win(1, 0.4 + i * 0.9, 2.2 + i * 0.9, E.ease.linear);
            b.alpha = pin > 0 ? 1 : 0;
            b.animate(E.spatial.all(b.revealFn(pin, { style: 'rise', by: 'glyph', stagger: 0.5 }), E.spatial.wave(s.t + i, 6 * s.p[1], 0.02, 1.6)));
          });
          var inK = E.smooth(E.invLerp(0.82, 1, s.enter));   // 2D captions only after the hand-off
          caption.show(s.win(0, 1.2, 2.6) * inK, { style: 'blur', by: 'word', exit: s.win(1, 0, 0.8) });
          cues.at('swell', s.at(1) > 0.4, s, function () { ctx.sfx('swell', { gain: 0.6 }); });
          ctx.audio.param('depth', s.p[0]);                   // continuous parameter → the scene's Bed
        },
        render: function (target, s) {
          sky.render(rt, true);                               // clears colour + depth, then paints the backdrop
          gfx.draw(scene, cam, rt, { clear: false });
          // ◆ post: amount 0 = identity (needed for the pixel match), ramps to the full look
          ctx.post.run(rt, target, { amount: look, tone: 'shoulder', knee: 0.85, exposure: 0.05, bloom: 0.5, bloomThreshold: 1.1,
            halation: 0.25, contrast: 1.06, vignette: 0.32, grain: 0.022, time: s.t });
          layer.render(target);
        },
        portal: {
          in: function (s) {                                  // where scene 1's frame lives in this world
            var corners = s.enter <= 0 ? E.framing.FULL_QUAD : E.framing.projectQuad(surf.corners, cam);
            return { corners: corners, alpha: 1 - E.smooth(E.invLerp(0.06, 0.34, s.enter)) };
          },
        },
      };
    },
  };

  /* ── 5. SCENE 3: editorial typography (◆ rich runs, custom per-glyph animation) ──────────────────────── */
  var closeScene = {
    id: 'close',
    title: 'Close',
    enterWith: 'line',                                       // any library transition: fade portal fold wash flaps slam daybreak line tear
    beats: [{ dur: 2.6, hold: 4, label: 'Payoff' }],
    create: function (ctx) {
      var layer = ctx.layer();
      var bg = new E.Quad({ color: C.night, order: -10 });
      var title = ctx.text([{ t: 'Replace ', font: 'serifLight' }, { t: 'the payoff.', font: 'serifItalic', color: C.accent }],
        { x: 960, y: 560, size: 110, color: '#f3eee6', align: 'center' });
      var sub = ctx.text('ONE LINE THAT STAYS WITH THEM', { x: 960, y: 650, size: 22, font: 'mono', color: C.muted, align: 'center', tracking: 0.2 });
      layer.add(bg, title, sub);
      return {
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var p = s.win(0, 0.2, 2.2);
          title.alpha = 1;
          title.animate(function (g, m) {                    // fully custom glyph motion: write into m (dy, rot, blur, alpha, scale…)
            var u = E.clamp(p * 1.6 - g.n / Math.max(1, title.glyphs.length) * 0.6);
            var k = E.ease.outCubic(u);
            m.dy += (1 - k) * 40; m.blur = (1 - k) * 6; m.alpha *= u;
          });
          sub.show(s.win(0, 1.6, 2.6), { style: 'fade', by: 'line' });
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 6. AUDIO DESIGN (◆ procedural audio): everything synthesized at load, no files ─────────────────── */
  var dsp = E.dsp;
  var audio = {
    bank: {
      'pad.field': { prio: 4, make: function () { return dsp.loopPad({ base: 55, partials: [[1, 1], [1.5, 0.4], [2, 0.5], [3, 0.2]], seconds: 10, seed: 3, drift: 0.3 }); } },
      'pad.air': { prio: 4, make: function () { return dsp.loopNoise({ seconds: 6, seed: 5, lp: 1600, hp: 200 }); } },
      swell: { prio: 2, make: function () {
        var o = dsp.buf(3, 2);
        [o[0], o[1]].forEach(function (ch, c) { dsp.partial(ch, 220 + c * 0.6, 0.3, 2.6, { attack: 0.6 }); dsp.partial(ch, 330, 0.18, 2.4, { attack: 0.8 }); dsp.partial(ch, 440 * 1.002, 0.1, 2, { attack: 0.9 }); });
        return dsp.finish(o, 0.45);
      } },
    },
    hits: { swell: { variants: ['swell'], gain: 0.7, send: 0.6 } },
    beds: {
      field: function (kit) {                                // one Bed per scene id: continuous sound driven by beats/params
        var FieldBed = class extends E.Bed {
          constructor(k) { super(k); this.drone = this.pad('pad.field', { lowpass: 900, send: 0.5 }); this.air = this.pad('pad.air', { lowpass: 1200, send: 0.3 }); this.drone.level(0.12, 2); this.air.level(0.05, 2); }
          onBeat(b) { this.drone.level(b >= 1 ? 0.18 : 0.12, 2); }
          onParam(n, v) { if (n === 'depth') this.air.cutoff(600 + 2400 * v, 0.5); }
        };
        return new FieldBed(kit);
      },
    },
    transitions: {},
  };

  /* ── 7. REGISTRATION (◆ scenes in order; the runtime adds transitions, fonts, sound pack, controls) ──── */
  return {
    title: 'Template',
    scenes: [cardScene, fieldScene, closeScene],
    audio: audio,
    // optional: transitions: { slowFold: E.transitions.fold(4.5) }, fonts: { brand: { family: 'Inter', weight: 800 } }
  };
};
