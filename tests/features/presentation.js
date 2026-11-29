/* V2 feature verification deck (not a design sample). Exercises: material presets, screen-space refraction, contact
 * shadows, AA helpers, CameraTrack (log dolly), CameraGuard, top-down applyPose, instancing scale3 + custom
 * attributes + varyings, blend modes, Korean fonts + fallback + word wrap, key-aware sound pack, strict audio. */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE;
  var light = { dir: new THREE.Vector3(-0.5, 0.75, 0.45).normalize(), color: new THREE.Color(2.3, 2.15, 1.95),
    sky: new THREE.Color(0.16, 0.19, 0.26), ground: new THREE.Color(0.05, 0.045, 0.04), rim: 0.3 };
  var fog = { color: new THREE.Color(0.02, 0.022, 0.028), density: 0.03 };

  var materials = {
    id: 'materials', title: 'Materials', enterWith: 'fade',
    beats: [{ dur: 4, hold: 1, label: 'dolly' }],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), refr = new E.ScreenRefraction(gfx);
      var opaque = new THREE.Scene(), glass = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), E.surfaceMaterial({
        color: '#34373c', roughness: 0.85, light: light, fog: fog,
        surface: 'emissive += vec3(0.30, 0.33, 0.38) * aaGrid(vW.xz * 2.0, 0.05) * 0.5;' }));
      opaque.add(floor);
      var sphere = new THREE.Mesh(new THREE.SphereGeometry(0.55, 64, 32), E.metalMaterial({ color: '#c9b38a', roughness: 0.25, light: light, fog: fog }));
      sphere.position.set(-1.3, 0.55, -0.6);
      var box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), E.plasticMaterial({ color: '#d9572b', roughness: 0.35, light: light, fog: fog }));
      box.position.set(0.2, 0.4, -1.4); box.rotation.y = 0.5;
      var card = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.25, 0.01), E.paperMaterial({ color: '#e6e0d4', light: light, fog: fog }));
      card.position.set(1.5, 0.63, -0.9); card.rotation.y = -0.45;
      var draw = new E.SharedDrawing(gfx, ctx.view, { mips: true });
      draw.draw('screen', function (g, v) {
        g.fillStyle = '#101418'; g.fillRect(v.x0, v.y0, v.w, v.h);
        g.fillStyle = '#e8f1f6'; g.font = '600 120px "Inter"'; g.fillText('SCREEN 0.9', 160, 420);
        g.fillStyle = '#ff6a3d'; g.fillRect(160, 520, 900, 40);
      });
      var screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), E.screenMaterial({ map: draw.texture, color: '#ffffff', exposure: 0.9, light: light, fog: false }));
      screen.position.set(0.3, 1.5, -2.6);
      opaque.add(sphere, box, card, screen);
      var panes = [];
      for (var i = 0; i < 3; i++) {
        var p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.03), E.glassMaterial({ refraction: refr, tint: '#dfeef5', edge: '#9fd8ff', edgeWidth: 0.025, roughness: i * 0.4, light: light, fog: false }));
        p.position.set(-1.2 + i * 1.2, 0.76, 0.6); p.rotation.y = 0.15 - i * 0.15; glass.add(p); panes.push(p);
      }
      var shadows = new E.ContactShadows(8, { opacity: 0.75 });
      shadows.set(0, -1.3, 0, -0.6, 0.6, 0.6, 0).set(1, 0.2, 0, -1.4, 0.55, 0.55, 0).set(2, 1.5, 0, -0.9, 0.5, 0.12, 0);
      for (var j = 0; j < 3; j++) shadows.set(3 + j, -1.2 + j * 1.2, 0, 0.6, 0.6, 0.08, 0);
      shadows.count(6); opaque.add(shadows.mesh);
      var track = new E.CameraTrack({
        pos: [{ t: 0, v: [0.2, 1.7, 7.5] }, { t: 1, v: [2.0, 1.25, 5.4], ease: 'outCubic' }],
        look: [{ t: 0, v: [0, 0.8, -0.6] }, { t: 1, v: [-0.2, 0.7, -0.8] }],
        dist: [{ t: 0, v: 8.0 }, { t: 1, v: 5.2, ease: 'outCubic' }],
        fov: [{ t: 0, v: 38 }, { t: 1, v: 42 }],
      });
      var guard = new E.CameraGuard({ name: 'materials', minY: 1.3, margin: 0.05 });
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, roll: 0 };
      return {
        update: function (s) {
          track.sample(s.p[0], pose); guard.apply(pose);
          pose.fov = E.framing.fovForAspect(pose.fov, gfx.aspect); E.applyPose(cam, pose, gfx.aspect);
        },
        render: function (target) {
          gfx.draw(opaque, cam, rt, { color: 0x05060a });
          refr.capture(rt);
          gfx.draw(glass, cam, rt, { clear: false });
          ctx.post.run(rt, target, { tone: 'shoulder', knee: 0.8, bloom: 0.3, bloomThreshold: 1.3, vignette: 0.2, grain: 0.015 });
        },
      };
    },
  };

  var topdown = {
    id: 'topdown', title: 'Top-down', enterWith: 'fade',
    beats: [{ dur: 3, hold: 1, label: 'roll' }],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      var mat = E.litMaterial({ instanced: true, instanceScale3: true, instanceAttributes: { iHue: 1 }, varyings: { vHue: 'float' }, light: light, fog: false,
        worldVertex: 'vHue = iHue;', surface: 'albedo = 0.5 + 0.45 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + vHue));' });
      var N = 240, field = new E.InstancedField(new THREE.BoxGeometry(1, 1, 1), N, mat, { scale3: true, attributes: { iHue: 1 } }), rnd = E.rng(3);
      field.each(function (i, o) { var a = i / N * Math.PI * 2, r = 1.5 + (i % 12) * 0.35; o.pos.set(Math.cos(a) * r, 0.1, Math.sin(a) * r); o.scale = 1; o.scale3.set(0.08, 0.2 + rnd() * 0.6, 0.6); o.quat.setFromEuler(new THREE.Euler(0, -a, 0)); o.attr.iHue.x = i / N; });
      scene.add(field.mesh);
      var quad = function (blend, color, x) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), E.litMaterial({ unlit: true, transparent: true, blend: blend, color: color, fog: false }));
        m.material.uniforms.uOpacity.value = 0.6; m.position.set(x, 0.9, 0); scene.add(m); return m;
      };
      quad('normal', '#ffffff', -2.0); quad('add', '#ff6a3d', 0); quad('multiply', '#202840', 2.0);
      var track = new E.CameraTrack({ pos: [{ t: 0, v: [0, 9, 0] }], look: [{ t: 0, v: [0, 0, 0] }], roll: [{ t: 0, v: 0 }, { t: 1, v: 0.6 }], fov: [{ t: 0, v: 45 }] });
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 45, roll: 0 };
      return {
        update: function (s) { track.sample(s.p[0], pose); E.applyPose(cam, pose, gfx.aspect); },
        render: function (target) { gfx.draw(scene, cam, rt, { color: 0xb8bcc4 }); ctx.post.run(rt, target, { tone: 'shoulder', vignette: 0.1 }); },
      };
    },
  };

  var type = {
    id: 'type', title: 'Korean type', enterWith: 'daybreak',
    beats: [{ dur: 2.4, hold: 1.2, label: 'type' }],
    create: function (ctx) {
      var layer = ctx.layer(), bg = new E.Quad({ color: '#f1ece3', order: -10 }); layer.add(bg);
      var a = ctx.text('다람쥐 헌 쳇바퀴에 타고파', { x: 140, y: 300, size: 110, font: 'koBold', color: '#1d1c1a' });
      var b = ctx.text('Inter 본문에 한글이 섞이면 대체 서체로 렌더되고, 긴 문장은 어절 단위로 줄을 바꿉니다. 2026년 11월 29일', { x: 140, y: 470, size: 46, font: 'sans', color: '#3a3833', maxWidth: 1100, leading: 1.5 });
      var c = ctx.text('세리프 토큰도 같은 방식: 생각이 형태가 된다', { x: 140, y: 760, size: 52, font: 'serifLight', color: '#9c3b1f' });
      var d = ctx.text('THIS LINE INTENTIONALLY OVERFLOWS THE 1920 FRAME', { x: 1500, y: 960, size: 40, font: 'mono', color: '#777' });
      layer.add(a, b, c, d);
      var cues = new E.Cues();
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var k = s.p[0];
          a.show(k, { style: 'rise', by: 'glyph', stagger: 0.6 }); b.show(E.clamp(k * 1.3 - 0.2), { style: 'fade', by: 'word' });
          c.show(E.clamp(k * 1.5 - 0.4), { style: 'type' }); d.show(1);
          cues.at('tone', k > 0.5, s, function () { ctx.sfx('tone'); });
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  var bank = {};
  bank['test.tone'] = { prio: 1, make: function () { var o = E.dsp.buf(1.2)[0]; E.dsp.partial(o, E.music.noteHz('C4'), 0.4, 1.0, { at: 0, attack: 0.005 }); return E.dsp.finish([o], 0.4); } };
  return {
    title: 'V2 feature verification',
    scenes: [materials, topdown, type],
    audio: { key: 'C', tonal: 'keep', bank: bank, hits: { tone: { variants: ['test.tone'], gain: 0.8, send: 0.2 } } },
  };
};
