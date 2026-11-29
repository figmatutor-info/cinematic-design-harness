
  /* ═══ 30 · LINE: a word set in metal, reversed and inked, in a composing stick — typography as an object ═══ */
  var lineScene = {
    id: 'line', title: 'Every word, built from pieces', enterWith: 'fade',
    beats: [{ dur: 4.0, hold: 3, label: 'A word in metal' }],
    notes: ['Twelve sorts set in a composing stick: the word reads backwards and mirrored, ink on every face.'],
    create: function (ctx) {
      var gfx = ctx.gfx, rtC = gfx.target({ depth: true, samples: 4 }), rtD = gfx.target({ depthTexture: true }), rtO = gfx.target({});
      var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.05, 120), dof = dofPass(ctx);
      var STUDIO_PALE = {
        void: 0x6a6660, floor: 0x3a3732, sky: 0x8f8a84, horiz: 0xc9c2b8, avg: 0x77726b,
        strips: [
          { dir: [-0.7, 0.55, 0.45], axis: [0, 0.3, 1], size: [0.55, 0.32], color: 0xfff6ea, power: 2.6 },
          { dir: [0.75, 0.25, -0.6], axis: [0, 1, 0], size: [0.6, 0.05], color: 0xffffff, power: 4.5 },
          { dir: [0.1, 1, 0.1], axis: [1, 0, 0], size: [0.6, 0.45], color: 0xfffaf2, power: 1.6 },
          { dir: [0.2, 0.3, 1], axis: [0, 1, 0], size: [0.7, 0.4], color: 0xfff8f0, power: 0.7 },
        ],
      };
      var SU = share({ uF0: { value: F0.typemetal }, uFace: { value: 2.6 }, uRelief: { value: 0.07 } }, studio(STUDIO_PALE));
      var sortMat = E.litMaterial({
        unlit: true, fog: false, uniforms: SU, prelude: STUDIO_GLSL,
        surface: /* glsl */ `
          float up = smoothstep(0.85, 0.98, n.y);
          float face = step(uFace + uRelief * 0.55, vW.y) * up;                   // the letter's printing surface: inked
          float wall = step(uFace + 0.004, vW.y) * (1.0 - up);                    // the relief walls catch a little ink
          float grain = fbm2(vW.xz * 90.0 + vW.y * 30.0);
          float rough = 0.26 + 0.1 * grain;
          vec3 c = metalShade(n, v, uF0 * (0.85 + 0.2 * grain), rough);
          float nick = smoothstep(0.03, 0.0, abs(vW.y - 0.62)) + smoothstep(0.02, 0.0, abs(vW.y - 0.8));   // the nicks the compositor feels for
          c *= 1.0 - 0.55 * nick * step(0.9, abs(n.z));
          // glossy ink: a black dielectric film reflecting the softboxes
          float nv = max(dot(n, v), 0.0); float fr = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
          vec3 inkc = vec3(0.012, 0.011, 0.012) + studioEnv(reflect(-v, n), 0.05) * fr * 0.9;
          c = mix(c, inkc, clamp(face + wall * 0.75, 0.0, 1.0));
          albedo = vec3(0.0); emissive = c;`,
      });
      var stickMat = E.litMaterial({ unlit: true, fog: false, uniforms: share({ uF0: { value: F0.steel } }, studio(STUDIO_PALE)), prelude: STUDIO_GLSL,
        surface: /* glsl */ `float g = fbm2(vec2(vW.x * 3.0, vW.z * 140.0)); albedo = vec3(0.0); emissive = metalShade(normalize(n + vec3(0.0, 0.0, g - 0.5) * 0.02), v, uF0, 0.18 + 0.08 * g);` });
      var word = 'Intelligence', x = 0, group = new THREE.Group(), size = 1.25, body = 1.25, H = 2.6;
      var rev = word.split('').reverse();
      rev.forEach(function (ch) {
        var S = sortGeometry(ch, { size: size, body: body, height: H, relief: 0.07, side: 0.03 });
        var m = new THREE.Mesh(S.geo, sortMat), jr = E.rng(ch.charCodeAt(0) * 7 + x * 13); m.position.set(x + S.setW / 2, (jr() - 0.5) * 0.012, (jr() - 0.5) * 0.02); m.rotation.y = (jr() - 0.5) * 0.008; group.add(m); x += S.setW + 0.004;
      });
      group.position.x = -x / 2; scene.add(group);
      var stick = new THREE.Group();
      var base = KG.roundedBox(x + 2.4, 0.16, 2.4, 0.03, 2); base.rotateX(-Math.PI / 2); var bm = new THREE.Mesh(base, stickMat); bm.position.set(0, -0.08, 0); stick.add(bm);
      var wall = KG.roundedBox(x + 2.4, 1.9, 0.16, 0.03, 2); var wm = new THREE.Mesh(wall, stickMat); wm.position.set(0, 0.95, -body / 2 - 0.1); stick.add(wm);
      var knee = KG.roundedBox(0.22, 1.9, 2.0, 0.03, 2); var km = new THREE.Mesh(knee, stickMat); km.position.set(x / 2 + 0.15, 0.95, 0.35); stick.add(km);
      scene.add(stick);
      var floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), E.litMaterial({ unlit: true, fog: false, uniforms: { uA: { value: new THREE.Color(0xb7b0a6) }, uB: { value: new THREE.Color(0x5e5953) } },
        surface: 'float d = length(vW.xz - vec2(0.0, 0.0)); albedo = vec3(0.0); emissive = mix(uA, uB, smoothstep(4.0, 30.0, d));' }));
      floor.position.y = -0.17; scene.add(floor);
      var dome = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), E.litMaterial({ unlit: true, fog: false, side: THREE.BackSide, uniforms: { uA: { value: new THREE.Color(0x9a948c) }, uB: { value: new THREE.Color(0x4a4641) } },
        surface: 'vec3 d = normalize(vW - cameraPosition); albedo = vec3(0.0); emissive = mix(uB, uA, smoothstep(-0.25, 0.35, d.y + 0.15 * d.x));' }));
      scene.add(dome);
      var focusD = 5.0, fp = new THREE.Vector3();
      var cs = new E.ContactShadows(2, { opacity: 0.55, softness: 0.8 }); cs.set(0, 0, -0.16, 0, x / 2 + 1.4, 1.5, 0, 1).count(1); scene.add(cs.mesh);

      var ov = overlay(ctx), cues = new E.Cues();
      var nar = ctx.text('Every word, built from pieces.', { x: 150, y: 960, size: 64, font: 'garI', color: '#201D19' });
      var narLayer = ctx.layer(); narLayer.add(nar);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 28, roll: 0 };
      var P0 = { pos: new THREE.Vector3(x / 2 + 0.6, 9.2, 5.6), look: new THREE.Vector3(-0.9, 2.4, -0.4) };
      var P1 = { pos: new THREE.Vector3(x / 2 + 0.3, 9.0, 5.3), look: new THREE.Vector3(-1.1, 2.4, -0.4) };
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          var t = s.at(0), k = ease.inOutSine(win(t, 0, 4));
          pose.pos.lerpVectors(P0.pos, P1.pos, k); pose.look.lerpVectors(P0.look, P1.look, k);
          E.applyPose(cam, pose, gfx.aspect);
          focusD = cam.position.distanceTo(fp.set(x / 2 - 3.6, 2.6, 0));
          var Vw = ctx.view;
          ov.paint('line' + t.toFixed(3) + gfx.aspect.toFixed(3), function (g) {
            var kk = 0;
            var p0 = project(new THREE.Vector3(-x / 2, H + 0.02, body / 2 + 0.25), cam, Vw), p1 = project(new THREE.Vector3(x / 2, H + 0.02, body / 2 + 0.25), cam, Vw);
            for (var i = 0, xx = -x / 2; i <= rev.length; i++) {
              var q = project(new THREE.Vector3(xx, H + 0.02, body / 2 + 0.25), cam, Vw), q2 = project(new THREE.Vector3(xx, H + 0.02, body / 2 + 0.45), cam, Vw);
              if (i < rev.length) xx += (GLYPHS[rev[i]].adv * size + 0.03) + 0.004;
            }
            typedLabel(g, '12 SORTS', 152, 168, win(t, 1.2, 1.6), { size: 20, color: '#26221D', tracking: 4 });
            typedLabel(g, 'ONE WORD · SET IN REVERSE · INKED', 152, 200, win(t, 1.3, 2.0), { size: 18, color: '#3A352F', tracking: 2 });
          });
          nar.show(win(t, 2.0, 3.0), { style: 'rise', by: 'glyph', stagger: 0.45 });
        },
        render: function (target, s) {
          gfx.draw(scene, cam, rtC, { color: 0x5e5953, alpha: 1 });
          gfx.draw(scene, cam, rtD, { color: 0x5e5953, alpha: 1 });
          dof.run(rtC, rtO, cam, focusD, 4.2, 0.0055);
          ctx.post.run(rtO, target, grade('studio', { vignette: 0.22, bloom: 0.06, time: s.t }));
          ov.render(target); narLayer.render(target);
        },
      };
    },
  };
