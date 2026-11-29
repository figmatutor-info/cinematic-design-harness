// @kits: icons, typography, geometry, camera, dataviz, ui, sound
// @drawn-glyphs: ✦
/* V2 kit verification deck (not a design sample): every kit is called at least once and rendered. */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE, K = E.kits, I = K.icons, T = K.typography, G = K.geometry, C = K.camera, D = K.dataviz, U = K.ui, S = K.sound;
  var th = U.theme({ accent: '#e4572e', radius: 14, bg: '#eceae5' });

  var uiScene = {
    id: 'ui', title: 'UI, icons, dataviz, type', enterWith: 'fade',
    beats: [{ dur: 4, hold: 1, label: 'interface' }],
    create: function (ctx) {
      var layer = ctx.layer(), draw = new E.SharedDrawing(ctx.gfx, ctx.view), bg = new E.Quad({ map: draw.texture, order: -10 }); layer.add(bg);
      var ko = ctx.text('', { x: 1080, y: 930, size: 64, font: 'koBold', color: '#1b1c1e' }); layer.add(ko);
      var wave = ctx.text('kinetic', { x: 1080, y: 1010, size: 40, font: 'serifItalic', color: '#e4572e' }); layer.add(wave);
      var cues = new E.Cues();
      function paint(g, v, k, t) {
        g.fillStyle = th.bg; g.fillRect(v.x0, v.y0, v.w, v.h);
        var win = U.windowFrame(g, 80, 80, 860, 600, th, { title: 'checkout.app' });
        U.text(g, 'Payment', win.x + 40, win.y + 50, th, { size: 30, weight: 700 });
        U.input(g, win.x + 40, win.y + 120, 500, 56, th, { label: 'Card', value: '4242 4242 4242 4242', focus: true, caret: t });
        U.toggle(g, win.x + 600, win.y + 133, th, { on: E.clamp(k * 2) }); U.checkbox(g, win.x + 680, win.y + 136, 28, th, { checked: E.clamp(k * 2 - 0.5) });
        U.list(g, win.x + 40, win.y + 210, 760, [{ title: 'Subtotal', trailing: '$44.00' }, { title: 'Shipping', sub: 'Standard', trailing: '$4.00' }, { title: 'Total', trailing: '$48.00', avatar: 'TT' }], th, { rowHeight: 58 });
        U.button(g, win.x + 40, win.y + 410, 300, 60, T.retype('Submit', 'Pay $48.00', k).text, th, { variant: 'primary', icon: k > 0.6 ? 'lock' : null, state: k > 0.95 ? 'pressed' : 'default' });
        U.button(g, win.x + 360, win.y + 410, 160, 60, 'Cancel', th, { variant: 'secondary' });
        U.badge(g, win.x + 560, win.y + 425, 'SECURE', th, { color: '#2f9e5a' }); U.progress(g, win.x + 40, win.y + 500, 760, 8, k, th);
        U.cursor(g, win.x + 210, win.y + 450, 38, th, { press: k > 0.9 ? (k - 0.9) * 10 : 0 });
        U.skeleton(g, 1020, 110, 360, 22, th, { t: t }); U.textLines(g, 1020, 150, 360, 3, th);
        I.richText(g, 'Next → step ✓ ★ ✦ ×', 1020, 280, { font: '500 40px "Inter"', size: 40, color: '#1b1c1e', iconColor: '#e4572e' });
        I.names.slice(0, 18).forEach(function (n, i) { I.draw(g, n, 1040 + (i % 9) * 56, 350 + Math.floor(i / 9) * 56, 34, { color: '#1b1c1e' }); });
        var tm = D.treemap([40, 25, 15, 12, 8], 1020, 480, 380, 200), cols = ['#e4572e', '#f2a541', '#3a6ea5', '#6b9080', '#a4a4a4'];
        tm.forEach(function (r, i) { g.fillStyle = cols[i]; g.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4); });
        D.drawDonut(g, 1560, 580, 60, 100, D.pie([3, 2, 1], { pad: 0.04 }), cols, k);
        var sx = function (i) { return 1460 + i * 40; }, sy = D.scale.linear([0, 10], [440, 300]);
        D.drawBars(g, [3, 6, 4, 9, 7], sx, sy, { p: k, stagger: 0.5, width: 24, color: '#3a6ea5', ease: 'outCubic' });
        var pts = []; for (var i = 0; i <= 40; i++) pts.push([1020 + i * 22, 820 - Math.sin(i * 0.35) * 40 - i * 2]);
        D.drawLineProgress(g, pts, k, { color: '#e4572e', width: 4 });
        U.text(g, D.counter(0, 128000000, k, { style: 'ko' }), 1700, 760, th, { size: 44, weight: 700, align: 'right' });
        U.text(g, D.format(4820, { style: 'short' }) + ' users', 1700, 810, th, { size: 22, color: th.muted, align: 'right' });
      }
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var k = E.clamp(s.since(0) / 4), t = s.t;
          draw.draw('ui' + k.toFixed(3) + (t % 1.4).toFixed(2), function (g, v) { paint(g, v, k, t); });
          ko.set(T.hangul.typed('생각이 글자로 조립된다', k)); ko.show(1);
          wave.animate(T.wave(t, { amp: 10 })); wave.show(1);
          for (var i = 0; i < 6; i++) (function (i) { cues.at('step' + i, k > (i + 1) / 7, s, function () { ctx.sfx(S.ladder('step', i)); }); })(i);
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  var geoScene = {
    id: 'geo', title: 'Geometry and camera', enterWith: 'line',
    beats: [{ dur: 5, hold: 1, label: 'orbit' }],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene(), glassScene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
      var refr = new E.ScreenRefraction(gfx);
      var light = { dir: new THREE.Vector3(-0.4, 0.8, 0.45).normalize(), color: new THREE.Color(2.4, 2.2, 2.0), sky: new THREE.Color(0.17, 0.19, 0.24), ground: new THREE.Color(0.06, 0.05, 0.05) };
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), E.surfaceMaterial({ color: '#2a2c30', roughness: 0.7, light: light, fog: false }));
      scene.add(floor);
      var cards = G.phyllotaxis(36, 0.42), shadows = new E.ContactShadows(80, { opacity: 0.7 }), si = 0;
      var cardGeo = G.panel(0.36, 0.5, { radius: 0.03, depth: 0.012 }), mats = [E.paperMaterial({ color: '#e9e4da', light: light, fog: false }), E.plasticMaterial({ color: '#e4572e', roughness: 0.4, light: light, fog: false })];
      cards.forEach(function (p, i) { var m = new THREE.Mesh(cardGeo, mats[i % 7 === 0 ? 1 : 0]); m.position.set(p[0], 0.26, p[1]); m.rotation.y = Math.atan2(p[0], p[1]); scene.add(m); shadows.set(si++, p[0], 0, p[1], 0.2, 0.06, 0); });
      var rocks = G.poisson(8, 8, 1.2, 5, 20), boxGeo = G.jitter(G.roundedBox(0.4, 0.4, 0.4, 0.06), 0.015, 3);
      rocks.forEach(function (p) { var x = p[0] - 4, z = p[1] - 4; if (Math.hypot(x, z) < 3) return; var m = new THREE.Mesh(boxGeo, E.surfaceMaterial({ color: '#5a5f66', roughness: 0.55, light: light, fog: false })); m.position.set(x, 0.2, z); scene.add(m); shadows.set(si++, x, 0, z, 0.32, 0.32, 0); });
      shadows.count(si); scene.add(shadows.mesh);
      var glass = new THREE.Mesh(G.panel(1.4, 0.9, { radius: 0.08, depth: 0.03 }), E.glassMaterial({ refraction: refr, light: light, fog: false, edgeWidth: 0.03 }));
      glass.position.set(0, 0.9, 1.3); glassScene.add(glass);
      var b = G.bounds(glass); var track = new E.CameraTrack(C.sequence([[C.orbit({ target: [0, 0.4, 0], radius: 4.2, az0: -20, az1: 40, el0: 22, el1: 14 }), 3], [C.push({ look: [0, 0.7, 1.3], from: [0.8, 1.2, 4.5], dist: [3.3, 2.2] }), 2]]));
      var guard = new E.CameraGuard({ name: 'geo', obstacles: [b.box], minY: 0.4, margin: 0.2 });
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
      return {
        update: function (s) { track.sample(s.p[0], pose); guard.apply(pose); pose.fov = E.framing.fovForAspect(pose.fov, gfx.aspect); E.applyPose(cam, pose, gfx.aspect); },
        render: function (target) { gfx.draw(scene, cam, rt, { color: 0x0b0c10 }); refr.capture(rt); gfx.draw(glassScene, cam, rt, { clear: false }); ctx.post.run(rt, target, { tone: 'shoulder', bloom: 0.25, bloomThreshold: 1.3, vignette: 0.25, grain: 0.015 }); },
      };
    },
  };

  var steps = S.scaleHits('step', { key: 'D', scale: 'majorPentatonic', voice: 'bell', count: 8 });
  return { title: 'V2 kit verification', scenes: [uiScene, geoScene],
    audio: E.mergeDesigns(steps, S.padBed('geo', { key: 'D', chord: [0, 7, 12, 16], level: 0.22 }), { key: 'D', tonal: 'keep', bank: {}, hits: {}, beds: {}, transitions: {} }) };
};
