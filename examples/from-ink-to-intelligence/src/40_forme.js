
  /* ═══ 40 · FORME: a page of type, seen from above, becomes a pinscreen, then a screen — one unit, three materials ═══ */
  var formeScene = {
    id: 'forme', title: 'Then the pieces became light', enterWith: 'fade',
    beats: [{ dur: 4.5, hold: 3, label: 'Sort, pin, subpixel' }],
    notes: ['The forme seen from above: on the right still type, in the middle pins whose shadows draw the letter, on the left the same units emitting red, green and blue.'],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
      var NX = 120, NY = 68, CELL = 1.0, BOX = 0.95, HT = 3.0;
      var passage = 'cut once cast a million times every word built from pieces then the pieces became light ';
      var chars = passage.replace(/ /g, '').split('').filter(function (c, i, a) { return a.indexOf(c) === i; }).join('');
      var AT = glyphAtlas(chars, 96);
      // the picture the units will make: one lowercase a, soft-edged (a pin height / a light level)
      var cv = document.createElement('canvas'); cv.width = 480; cv.height = 272; var g2 = cv.getContext('2d');
      g2.fillStyle = '#000'; g2.fillRect(0, 0, 480, 272); g2.filter = 'blur(5px)'; g2.fillStyle = '#fff'; g2.textAlign = 'center'; g2.textBaseline = 'alphabetic';
      g2.font = '400 250px ' + FONT.gar; g2.fillText('a', 246, 196); g2.filter = 'none';
      var grd = g2.createRadialGradient(240, 136, 20, 240, 136, 260); grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = grd; g2.fillRect(0, 0, 480, 272);
      var img = new THREE.CanvasTexture(cv); img.flipY = false; img.colorSpace = THREE.NoColorSpace; img.minFilter = THREE.LinearFilter; img.generateMipmaps = false;
      var ST = {
        void: 0x020203, floor: 0x030303, sky: 0x060708, horiz: 0x0a0a0b, avg: 0x0b0b0c,
        strips: [
          { dir: [0.96, 0.24, -0.12], axis: [0, 0, 1], size: [0.8, 0.06], color: 0xfff1e0, power: 6 },
          { dir: [0.2, 1, 0.3], axis: [1, 0, 0], size: [0.4, 0.25], color: 0xfff8f0, power: 0.9 },
          { dir: [-0.8, 0.35, 0.4], axis: [0, 0, 1], size: [0.6, 0.03], color: 0xdfe8ff, power: 2.2 },
          { dir: [0, 1, 0], axis: [1, 0, 0], size: [0, 0], power: 0 },
        ],
      };
      var U = share({ uF0: { value: F0.typemetal }, tAtlas: { value: AT.tex }, uAtlas: { value: new THREE.Vector2(AT.cols, AT.rows) }, tImg: { value: img },
        uFront: { value: new THREE.Vector2(-0.3, -0.5) }, uAmp: { value: 3.4 }, uGrid: { value: new THREE.Vector2(NX, NY) }, uHT: { value: HT }, uLit: { value: 1 } }, studio(ST));
      var ZONES = /* glsl */ `
        float zc(vec2 uv){ return uv.x + 0.22 * (uv.y - 0.5); }
        float pinZ(vec2 uv){ return smoothstep(uFront.x + 0.025, uFront.x - 0.025, zc(uv)); }
        float digZ(vec2 uv){ return smoothstep(uFront.y + 0.025, uFront.y - 0.025, zc(uv)); }
        float pinH(vec2 uv){ return textureLod(tImg, uv, 0.0).r * uAmp * (pinZ(uv) - digZ(uv)); }`;
      var mat = E.litMaterial({
        unlit: true, fog: false, instanced: true, uniforms: U, varyings: { vNl: 'vec3', vTopH: 'float' }, prelude: STUDIO_GLSL + ATLAS_GLSL + ZONES,
        deform: '', worldVertex: /* glsl */ `
          vNl = n; float zc0 = iData.x + 0.22 * (iData.y - 0.5);
          float hh = textureLod(tImg, iData.xy, 0.0).r * uAmp * (smoothstep(uFront.x + 0.025, uFront.x - 0.025, zc0) - smoothstep(uFront.y + 0.025, uFront.y - 0.025, zc0));
          float quad = step(iData.z, -0.5);
          wp.y += hh - quad * 0.7; vTopH = uHT + hh - quad * 0.7;`,
        surface: /* glsl */ `
          vec3 nl = normalize(vNl); float top = smoothstep(0.8, 0.95, nl.y);
          vec2 uv = vL.xz / 0.95 + 0.5; float idx = vData.z, has = step(-0.5, idx);
          float m = has * atlasAt(uv, idx);
          vec2 e = vec2(0.02, 0.0);
          float gx = has * (atlasAt(uv + e.xy, idx) - atlasAt(uv - e.xy, idx)), gz = has * (atlasAt(uv + e.yx, idx) - atlasAt(uv - e.yx, idx));
          vec3 nn = normalize(n + top * vec3(-gx, 0.0, -gz) * 1.6);
          float rough = mix(0.3, 0.07, m * top);
          vec3 c = metalShade(nn, v, uF0 * (0.9 + 0.1 * m), rough);
          vec3 Lk = normalize(uDirA); c += vec3(0.16, 0.165, 0.17) * uColA * max(dot(nn, Lk), 0.0) * 1.5 * (1.0 - 0.4 * m);   // rough type metal also scatters the key
          // pin shadows: march the height map toward the low key light
          vec2 ld = normalize(vec2(uDirA.x, uDirA.z)) / uGrid; float tanE = uDirA.y / length(uDirA.xz);
          float sh = 0.0;
          for (int k = 1; k <= 14; k++){ float fk = float(k); vec2 q = vData.xy + ld * fk; float hb = uHT + pinH(q); sh = max(sh, smoothstep(0.0, 0.35, hb - (vW.y + fk * tanE))); }
          c *= mix(1.0, 0.12, sh * (1.0 - digZ(vData.xy)));
          // the subpixel: the same unit, now a light of one colour
          float dz = digZ(vData.xy), lv = textureLod(tImg, vData.xy, 0.0).r;
          float ch = vData.w; vec3 rgb = ch < 0.5 ? vec3(1.0, 0.07, 0.04) : ch < 1.5 ? vec3(0.08, 1.0, 0.22) : vec3(0.07, 0.22, 1.0);
          vec3 em = rgb * (0.012 + 3.2 * pow(lv, 1.6)) * (0.86 + 0.14 * m) * top;
          c = mix(c, c * 0.25 + em, dz);
          albedo = vec3(0.0); emissive = c;`,
      });
      var geo = KG.roundedBox(BOX, BOX, HT, 0.03, 2); geo.rotateX(-Math.PI / 2); geo.translate(0, HT / 2, 0);
      var field = new E.InstancedField(geo, NX * NY, mat);
      var row = 0, col = 0;
      field.each(function (i, o) {
        var ix = i % NX, iy = Math.floor(i / NX);
        o.pos.set((ix - NX / 2 + 0.5) * CELL, 0, (iy - NY / 2 + 0.5) * CELL); o.scale = 1;
        var ch = passage[(iy * 37 + (NX - 1 - ix)) % passage.length];      // the line reads backwards, as type does
        o.data.set((ix + 0.5) / NX, (iy + 0.5) / NY, ch === ' ' ? -1 : chars.indexOf(ch), ix % 3);
      });
      scene.add(field.mesh);

      var ov = overlay(ctx), cues = new E.Cues();
      var nar = ctx.text('Then the pieces became light.', { x: 150, y: 960, size: 64, font: 'garI', color: '#EFE9DE' });
      var narLayer = ctx.layer(); narLayer.add(nar);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, roll: 0 };
      var P0 = { pos: new THREE.Vector3(16, 44, 50), look: new THREE.Vector3(2.0, 0, -1.0) };
      var P1 = { pos: new THREE.Vector3(14, 42, 47), look: new THREE.Vector3(1.5, 0, -1.0) };
      var tmp = new THREE.Vector3();
      function frontPoint(f, vv) { var u = f - 0.22 * (vv - 0.5); return tmp.set((u * NX - NX / 2), HT + 2.5, (vv * NY - NY / 2)).clone(); }
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          var t = s.at(0), k = ease.inOutSine(win(t, 0, 4.5));
          pose.pos.lerpVectors(P0.pos, P1.pos, k); pose.look.lerpVectors(P0.look, P1.look, k);
          pose.up = new THREE.Vector3(0, 0, -1);
          E.applyPose(cam, pose, gfx.aspect);
          var f1 = lerp(-0.25, 0.86, ease.inOutSine(win(t, 0.0, 3.6))), f2 = lerp(-0.45, 0.585, ease.inOutSine(win(t, 0.5, 4.2)));
          U.uFront.value.set(f1, f2);
          var Vw = ctx.view;
          ov.paint('forme' + t.toFixed(3) + gfx.aspect.toFixed(3), function (g) {
            var tags = [[f2, -0.6, 'SUBPIXEL', 'TODAY'], [(f1 + f2) / 2, 0, 'PIN', '1933'], [f1, 0.6, 'SORT', 'c. 1450']];
            tags.forEach(function (tg, i) {
              var a = project(frontPoint(tg[0] + (i === 0 ? -0.18 : i === 2 ? 0.14 : 0), 0.08), cam, Vw);
              if (a[0] < 140 || a[0] > 1780) return;
              label(g, tg[2], a[0], 150, { size: 22, color: '#F0E9DC', tracking: 6, align: 'center' });
              label(g, tg[3], a[0], 180, { size: 18, tracking: 2, align: 'center', alpha: 0.75 });
            });
            [f1, f2].forEach(function (f) { var a = project(frontPoint(f, 0.02), cam, Vw), b = project(frontPoint(f, 0.98), cam, Vw); hair(g, a[0], a[1], b[0], b[1], 0.32); });
            var sg = g.createLinearGradient(0, 760, 0, 1080); sg.addColorStop(0, 'rgba(2,2,3,0)'); sg.addColorStop(1, 'rgba(2,2,3,0.78)'); g.fillStyle = sg; g.fillRect(Vw.x0, 760, Vw.w, 320); g.fillStyle = 'rgba(2,2,3,0.78)'; if (Vw.y1 > 1080) g.fillRect(Vw.x0, 1080, Vw.w, Vw.y1 - 1080);
            typedLabel(g, '6,220,800 SUBPIXELS', 1770, 948, win(t, 2.6, 3.2), { size: 20, color: '#F0E9DC', tracking: 4, align: 'right' });
            typedLabel(g, '1920 × 1080 × 3', 1770, 980, win(t, 2.8, 3.4), { size: 18, tracking: 2, align: 'right' });
          });
          nar.show(win(t, 2.6, 3.6), { style: 'rise', by: 'glyph', stagger: 0.45 });
        },
        render: function (target, s) {
          gfx.draw(scene, cam, rt, { color: 0x020203, alpha: 1 });
          ctx.post.run(rt, target, grade('studio', { bloom: 0.16, bloomThreshold: 1.4, time: s.t }));
          ov.render(target); narLayer.render(target);
        },
      };
    },
  };
