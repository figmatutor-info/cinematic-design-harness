// @kits: typography, camera, geometry
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 * V2 STARTER (plain JavaScript). The only file written per presentation; the engine arrives as `E`.
 * Build:  python3 tools/harness.py build <project>      (or: python3 tools/assemble_v2.py presentation.js -o out.html)
 * Mechanics only: two placeholder scenes (2D editorial, 3D set) wired with the V2 features. REPLACE the story,
 * drawings, palette, words, camera and sound. Kits listed in the first line are loaded as E.kits.<name>.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE, T = E.kits.typography, C = E.kits.camera, G = E.kits.geometry;

  /* 1. ART DIRECTION TOKENS (replace with the identity sheet: palette roles, type, light, grade, sound key) */
  var A = { paper: '#eeeae3', ink: '#1c1c1e', accent: '#c8452b', night: '#0a0b0e', key: 'D' };
  var light = { dir: new THREE.Vector3(-0.45, 0.75, 0.5).normalize(), color: new THREE.Color(2.2, 2.05, 1.85),
    sky: new THREE.Color(0.12, 0.14, 0.19), ground: new THREE.Color(0.05, 0.045, 0.04), rim: 0.3 };   // exposure guide: docs/playbook/04_exposure.md

  /* 2. SCENE 1 — 2D editorial (beats, kinetic type, cues) */
  var opening = {
    id: 'opening', title: 'Opening', enterWith: 'fade',
    beats: [{ dur: 1.2, hold: 1.5, label: 'hook' }, { dur: 2.0, hold: 2.0, label: 'claim' }],
    create: function (ctx) {
      var layer = ctx.layer(), bg = new E.Quad({ color: A.paper, order: -10 });
      var line = ctx.text('Replace this first line.', { x: 160, y: 470, size: 120, font: 'serifLight', color: A.ink });
      var sub = ctx.text('A second line that turns the first.', { x: 164, y: 600, size: 44, font: 'sans', color: A.accent, maxWidth: 1400 });
      layer.add(bg, line, sub);
      var cues = new E.Cues();
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          line.show(s.p[0], { style: 'rise', by: 'glyph', stagger: 0.5 });
          sub.animate(T.glyphFn(s.p[1], function (g, m, u) { m.dy = (1 - u) * 30; m.alpha = u; }, { by: 'word', spread: 0.6 }));
          cues.at('claim', s.p[1] > 0.05, s, function () { ctx.sfx('tick', { gain: 0.4 }); });
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* 3. SCENE 2 — 3D set (V2 materials, contact shadows, camera track + guard, post) */
  var set = {
    id: 'set', title: 'The set', enterWith: 'line',
    beats: [{ dur: 5.0, hold: 2.0, label: 'reveal' }],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
      var fog = { color: new THREE.Color(0.02, 0.022, 0.03), density: 0.04 };
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), E.surfaceMaterial({ color: '#2b2d31', roughness: 0.8, light: light, fog: fog })));
      var hero = new THREE.Mesh(G.panel(1.2, 1.6, { radius: 0.06, depth: 0.04 }), E.paperMaterial({ color: A.paper, light: light, fog: fog }));
      hero.position.set(0, 0.85, 0); scene.add(hero);
      var shadows = new E.ContactShadows(4, { opacity: 0.7 }); shadows.set(0, 0, 0, 0, 0.7, 0.12, 0).count(1); scene.add(shadows.mesh);
      var track = new E.CameraTrack(C.push({ look: [0, 0.9, 0], from: [1.2, 1.5, 8], dist: [8, 3.2] }));
      var guard = new E.CameraGuard({ minY: 0.4, obstacles: [G.bounds(hero).box], margin: 0.25 });
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
      return {
        update: function (s) {
          track.sample(s.p[0], pose); guard.apply(pose); E.handheld(pose, s.t, 0.01);
          pose.fov = E.framing.fovForAspect(pose.fov, gfx.aspect); E.applyPose(cam, pose, gfx.aspect);
        },
        render: function (target) {
          gfx.draw(scene, cam, rt, { color: 0x060709 });
          ctx.post.run(rt, target, { tone: 'shoulder', knee: 0.82, bloom: 0.25, bloomThreshold: 1.3, vignette: 0.22, grain: 0.015 });
        },
      };
    },
  };

  /* 4. SOUND: key-aware sound pack (transitions retuned to A.key); add banks, hits and beds here or with the sound kit */
  return { title: 'Replace the title', scenes: [opening, set], audio: { key: A.key, tonal: 'keep' } };
};
