
  /* ═══ 50 · FIELD: the third matrix — every piece holds every letter, until someone asks ═══ */
  var fieldScene = {
    id: 'field', title: 'Every piece holds every letter', enterWith: 'fade',
    beats: [{ dur: 4.0, hold: 3, label: 'Superposition, then a strike' }],
    notes: ['A white field of sorts to the horizon, every face flickering through every letter; the punch strikes and a ring of decision spreads.'],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.3, 900);
      var NX = 170, NY = 130, HT = 2.6;
      var chars = 'abcdefghilmnoprstuvwyz'.split('').filter(function (c) { return true; }).join('');
      var AT = glyphAtlas(chars, 96);
      var WHITE = {
        void: 0xb8b4ae, floor: 0x8c8780, sky: 0xd8d4ce, horiz: 0xf2eee8, avg: 0xc4c0ba,
        strips: [
          { dir: [-0.6, 0.6, 0.5], axis: [0, 0.4, 1], size: [0.6, 0.35], color: 0xffffff, power: 1.6 },
          { dir: [0.7, 0.3, -0.6], axis: [0, 1, 0], size: [0.7, 0.05], color: 0xffffff, power: 2.5 },
          { dir: [0.1, 1, 0.15], axis: [1, 0, 0], size: [0.7, 0.5], color: 0xffffff, power: 1.2 },
          { dir: [0.75, 0.15, 0.65], axis: [0, 1, 0], size: [0.9, 0.16], color: 0xffffff, power: -0.65 },
        ],
      };
      var U = share({ uF0: { value: new THREE.Vector3(0.44, 0.45, 0.46) }, tAtlas: { value: AT.tex }, uAtlas: { value: new THREE.Vector2(AT.cols, AT.rows) }, uN: { value: AT.n },
        uR: { value: 0 }, uC: { value: new THREE.Vector2(0, -6) }, uT: { value: 0 }, uHT: { value: HT }, uFogC: { value: new THREE.Color(0xf0ece6) }, uA: { value: chars.indexOf('a') } }, studio(WHITE));
      var mat = E.litMaterial({
        unlit: true, fog: false, instanced: true, uniforms: U, varyings: { vNl: 'vec3' }, prelude: STUDIO_GLSL + ATLAS_GLSL,
        worldVertex: /* glsl */ `
          vNl = n; float d = length(iPos.xz - uC);
          float wave = exp(-pow((d - uR) / 1.6, 2.0)) * step(0.01, uR);
          wp.y += wave * 2.2 * smoothstep(-0.5, 0.0, iData.w);`,
        surface: /* glsl */ `
          vec3 nl = normalize(vNl); float top = smoothstep(0.8, 0.95, nl.y);
          float d = length(vec2(vW.x, vW.z) - uC); float dec = smoothstep(uR + 0.4, uR - 0.4, d) * step(0.01, uR);
          float ph = vData.z; float step8 = floor(uT * 7.0 + ph * 13.0);
          float g0 = floor(fract(sin((ph + step8) * 91.7) * 4375.85) * uN), g1 = floor(fract(sin((ph + step8 + 1.0) * 91.7) * 4375.85) * uN);
          float fr = fract(uT * 7.0 + ph * 13.0);
          vec2 uv = vL.xz / 0.95 + 0.5;
          float mSup = mix(atlasAt(uv, g0), atlasAt(uv, g1), smoothstep(0.6, 1.0, fr)) ;
          float mDec = atlasAt(uv, uA);
          float m = mix(mSup, mDec, dec) * top;
          vec3 c = metalShade(n, v, uF0 * 1.05, mix(0.22, 0.12, top));
          vec3 iri = 0.55 + 0.45 * cos(6.2832 * (ph * 3.0 + uT * 0.15 + vec3(0.0, 0.33, 0.67)));
          vec3 sup = c * mix(vec3(0.42), iri * 0.55, 0.6);
          vec3 inkc = vec3(0.012, 0.011, 0.012) + studioEnv(reflect(-v, n), 0.3) * (0.03 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 5.0)) * 0.12;
          c = mix(c, mix(sup, inkc, dec), m);
          float fd = length(vW - cameraPosition); c = mix(c, uFogC, 1.0 - exp(-fd * 0.011));
          albedo = vec3(0.0); emissive = c;`,
      });
      var geo = KG.roundedBox(0.95, 0.95, HT, 0.03, 2); geo.rotateX(-Math.PI / 2); geo.translate(0, HT / 2, 0);
      var field = new E.InstancedField(geo, NX * NY, mat);
      field.each(function (i, o) {
        var ix = i % NX, iy = Math.floor(i / NX);
        o.pos.set(ix - NX / 2 + 0.5, 0, iy - NY + 12.5); o.scale = 1;
        o.data.set(ix / NX, iy / NY, E.hash1(i * 1.37 + 0.5), 1);
      });
      scene.add(field.mesh);
      // the punch, hovering: the same object that opened the film
      var P = buildPunch('a');
      var PU = share({ uF0: { value: new THREE.Vector3(0.36, 0.37, 0.38) } }, studio(WHITE));
      var pm = E.litMaterial({ unlit: true, fog: false, uniforms: PU, prelude: STUDIO_GLSL, surface: 'albedo = vec3(0.0); emissive = max(metalShade(n, v, uF0, 0.1), vec3(0.004));' });
      var punch = new THREE.Group(); punch.add(new THREE.Mesh(P.shank, pm), new THREE.Mesh(P.letter, pm)); punch.scale.setScalar(1.15); scene.add(punch);

      var ov = overlay(ctx), cues = new E.Cues();
      var nar = ctx.text('Now every piece holds every letter.', { x: 150, y: 960, size: 64, font: 'garI', color: '#1E1B17' });
      var narLayer = ctx.layer(); narLayer.add(nar);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 34, roll: 0 };
      var P0 = { pos: new THREE.Vector3(9, 30, 26), look: new THREE.Vector3(0, 4.5, -10) };
      var P1 = { pos: new THREE.Vector3(8, 28.5, 24), look: new THREE.Vector3(0, 4.5, -10) };
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          var t = s.at(0), k = ease.inOutSine(win(t, 0, 4));
          pose.pos.lerpVectors(P0.pos, P1.pos, k); pose.look.lerpVectors(P0.look, P1.look, k);
          E.applyPose(cam, pose, gfx.aspect);
          U.uT.value = s.t;
          var strike = 1.6, drop = ease.inQuad(win(t, strike - 0.25, strike));
          punch.position.set(U.uC.value.x, lerp(10, HT + 0.12 * 2, drop) + ease.outCubic(win(t, strike + 0.1, strike + 1.6)) * 4.5, U.uC.value.y);
          U.uR.value = t > strike ? ease.outCubic(win(t, strike, 4.6)) * 26 : 0;
          var Vw = ctx.view;
          ov.paint('field' + t.toFixed(3) + gfx.aspect.toFixed(3), function (g) {
            var kk = win(t, strike + 0.4, strike + 1.0);
            typedLabel(g, 'p(a) = 1.000', 1770, 168, kk, { size: 20, color: '#1E1B17', tracking: 3, align: 'right' });
            typedLabel(g, 'p(a) = 0.038 · p(e) = 0.061 · p(n) = 0.044 …', 1770, 200, win(t, 0.3, 1.0), { size: 18, color: '#4A4540', tracking: 1, align: 'right' });
          });
          nar.show(win(t, 0.6, 1.6), { style: 'rise', by: 'glyph', stagger: 0.45 });
          cues.at('fstrike', t >= strike, s, function () { ctx.sfx('strike', { gain: 0.7 }); });
        },
        render: function (target, s) {
          gfx.draw(scene, cam, rt, { color: 0xf0ece6, alpha: 1 });
          ctx.post.run(rt, target, grade('studio', { vignette: 0.12, bloom: 0.05, time: s.t }));
          ov.render(target); narLayer.render(target);
        },
      };
    },
  };
