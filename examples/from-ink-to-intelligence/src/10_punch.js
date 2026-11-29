
  /* ═══ 10 · PUNCH (opening): a text cursor waits · it is steel · it strikes · the copper keeps the letter ═══ */
  /** smooth vertex normals across edges flatter than `deg` (ExtrudeGeometry is faceted) */
  function creaseNormals(geo, deg) {
    var g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, cos = Math.cos((deg || 35) * Math.PI / 180);
    var fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), map = new Map();
    for (var i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      var f = new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b)); var ar = f.length(); if (ar > 0) f.divideScalar(ar);
      for (var k = 0; k < 3; k++) {
        fn[(i + k) * 3] = f.x; fn[(i + k) * 3 + 1] = f.y; fn[(i + k) * 3 + 2] = f.z;
        var key = Math.round(p.getX(i + k) * 1e4) + ',' + Math.round(p.getY(i + k) * 1e4) + ',' + Math.round(p.getZ(i + k) * 1e4);
        var l = map.get(key); if (!l) { l = []; map.set(key, l); } l.push(i + k);
      }
    }
    var out = new Float32Array(n * 3);
    map.forEach(function (list) {
      list.forEach(function (vi) {
        var sx = 0, sy = 0, sz = 0, fx = fn[vi * 3], fy = fn[vi * 3 + 1], fz = fn[vi * 3 + 2];
        list.forEach(function (vj) { var gx = fn[vj * 3], gy = fn[vj * 3 + 1], gz = fn[vj * 3 + 2]; if (fx * gx + fy * gy + fz * gz >= cos) { sx += gx; sy += gy; sz += gz; } });
        var L = Math.hypot(sx, sy, sz) || 1; out[vi * 3] = sx / L; out[vi * 3 + 1] = sy / L; out[vi * 3 + 2] = sz / L;
      });
    });
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
  }
  function roundSquare(w, r) { return KG.roundedRectShape(w, w, r); }

  /** the punch: square hardened-steel shank, curved taper, reversed letter standing proud of the tip face. Tip at y = 0. */
  function buildPunch(ch) {
    var L = 9.2, bev = 0.03, TIP = 0.7, TZ = 1.6;
    var shank = new THREE.ExtrudeGeometry(roundSquare(1, 0.06), { depth: L, steps: 40, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 4 });
    shank.rotateX(-Math.PI / 2);                                  // extrusion +z → +y; shape y → -z
    var p = shank.attributes.position;
    for (var i = 0; i < p.count; i++) { var y = p.getY(i), k = lerp(TIP, 1, smooth(clamp(y / TZ, 0, 1))); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    shank = creaseNormals(shank, 32);
    var size = 1.22, b = glyphBounds(ch, size, true), cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
    var letter = new THREE.ExtrudeGeometry(glyphShapes(ch, size, true, -cx, -cy), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelSegments: 3, curveSegments: 3 });
    letter.rotateX(Math.PI / 2);                                  // extrusion +z → -y (proud of the face, downwards)
    letter.translate(0, -bev, 0);
    letter = creaseNormals(letter, 40);
    return { shank: shank, letter: letter, length: L, faceY: -bev, letterH: 0.07 + 0.044, glyphSize: size, xh: GMET.xh * size, center: new THREE.Vector2(cx, cy) };
  }

  /** a copper strike: block + a slab whose holes are the letter (right-reading); depth animates the strike */
  function buildMatrix(ch, size) {
    var W = 3.0, D = 1.9, H = 1.3, r = 0.08, b = glyphBounds(ch, size, false), cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
    var gl = glyphShapes(ch, size, false, -cx, -cy), rect = KG.roundedRectShape(W - 2 * r - 0.02, D - 2 * r - 0.02, 0.02), islands = [];
    gl.forEach(function (s) { rect.holes.push(new THREE.Path(s.getPoints())); s.holes.forEach(function (h) { islands.push(new THREE.Shape(h.getPoints())); }); });
    var slab = new THREE.ExtrudeGeometry([rect].concat(islands), { depth: 1, bevelEnabled: false, curveSegments: 3 });
    slab.rotateX(-Math.PI / 2);                                    // extrusion → +y (0..1), shape y → -z
    var block = KG.roundedBox(W, D, H, r, 3); block.rotateX(-Math.PI / 2);   // depth along y
    block.translate(0, -H / 2, 0);
    return { slab: creaseNormals(slab, 20), block: block, W: W, D: D, H: H };
  }

  var V3 = function (x, y, z) { return new THREE.Vector3(x, y, z); };
  var TEMPER_GLSL = /* glsl */ `
  vec3 temper(float y){             // oxide colours of a tempered tool: straw at the tip, bronze, purple, blue, then bright steel
    vec3 c = vec3(1.0);
    c = mix(c, vec3(1.28, 1.06, 0.66), smoothstep(0.05, 0.35, y) * (1.0 - smoothstep(0.55, 0.85, y)));
    c = mix(c, vec3(1.05, 0.72, 0.62), smoothstep(0.55, 0.85, y) * (1.0 - smoothstep(0.95, 1.2, y)));
    c = mix(c, vec3(0.92, 0.66, 1.05), smoothstep(0.95, 1.2, y) * (1.0 - smoothstep(1.3, 1.55, y)));
    c = mix(c, vec3(0.62, 0.82, 1.32), smoothstep(1.3, 1.55, y) * (1.0 - smoothstep(1.9, 2.5, y)));
    return c;
  }`;

  var punchScene = {
    id: 'punch', title: 'Cut once', enterWith: 'fade',
    beats: [
      { dur: 1.06, hold: 0.12, label: 'A cursor waits' },
      { dur: 2.7, hold: 0, label: 'It is steel' },
      { dur: 2.0, hold: 0, label: 'Strike' },
      { dur: 3.4, hold: 3, label: 'The matrix keeps the letter' },
    ],
    notes: ['A text cursor blinks on black. Press to begin.', 'Light reveals that the cursor is a steel punch, cut with a reversed a.', 'The punch strikes copper.', 'The matrix holds the letter: cut once, cast a million times.'],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(30, 1, 0.02, 20000);
      var U = share({ uF0: { value: F0.steel }, uSweep: { value: 99 }, uCaret: { value: 0.92 }, uTemper: { value: 0.5 } }, studio());
      var steelMat = E.litMaterial({
        unlit: true, fog: false, uniforms: U, varyings: { vNl: 'vec3' }, worldVertex: 'vNl = n;', prelude: STUDIO_GLSL + TEMPER_GLSL,
        surface: /* glsl */ `
          vec3 nl = normalize(vNl);
          float cap = smoothstep(0.82, 0.95, -nl.y);                         // the tip face (freshly ground, satin)
          float across = abs(nl.x) > abs(nl.z) ? vL.z : vL.x;                 // grind lines run along the shank
          float g1 = fbm2(vec2(across * 140.0, vL.y * 0.35)), g2 = fbm2(vec2(across * 22.0, vL.y * 0.25 + 3.0));
          float file = fbm2(vec2((vL.x + vL.z) * 120.0, (vL.x - vL.z) * 3.0));
          float rough = mix(0.15 + 0.05 * g1 + 0.04 * g2, 0.3 + 0.08 * file, cap);
          vec3 nn = normalize(n + vec3(g1 - 0.5, 0.0, g2 - 0.5) * 0.012 * (1.0 - cap));
          vec3 f0 = uF0 * mix(vec3(1.0), temper(vL.y), uTemper * (1.0 - cap));
          vec3 c = metalShade(nn, v, f0, rough) * mix(0.94 + 0.12 * g2, 1.0, cap);
          float fl = 1.0 - smoothstep(uSweep - 0.35, uSweep + 0.35, vL.y);   // not yet swept: a flat white bar
          float band = exp(-pow((vL.y - uSweep) / 0.45, 2.0)) * step(-1.0, uSweep) * step(uSweep, 9.6);
          c = mix(c, vec3(uCaret), fl) + vec3(1.0, 0.97, 0.92) * band * 1.8;
          albedo = vec3(0.0); emissive = c;`,
      });
      var letterMat = E.litMaterial({
        unlit: true, fog: false, uniforms: U, varyings: { vNl: 'vec3' }, worldVertex: 'vNl = n;', prelude: STUDIO_GLSL,
        surface: /* glsl */ `
          vec3 nl = normalize(vNl); float top = smoothstep(0.9, 0.99, -nl.y);
          vec3 c = metalShade(n, v, uF0, mix(0.08, 0.025, top));          // the cut face is polished: it mirrors the void
          float fl = 1.0 - smoothstep(uSweep - 0.35, uSweep + 0.35, vL.y);
          albedo = vec3(0.0); emissive = mix(c, vec3(uCaret), fl);`,
      });
      var P = buildPunch('a');
      var punch = new THREE.Group(), pivot = new THREE.Group(), inner = new THREE.Group();
      inner.add(new THREE.Mesh(P.shank, steelMat), new THREE.Mesh(P.letter, letterMat));
      inner.position.y = -3.0; pivot.position.y = 3.0; pivot.add(inner); punch.add(pivot); scene.add(punch);   // turns about a point 3 above the tip

      // copper matrix
      var top = -2.2, M = buildMatrix('a', P.glyphSize);
      var UC = share({ uF0: { value: F0.copper }, uTop: { value: top }, uDepth: { value: 0.0005 }, uStruck: { value: 0 } }, studio());
      var copperMat = E.litMaterial({
        unlit: true, fog: false, uniforms: UC, prelude: STUDIO_GLSL,
        surface: /* glsl */ `
          float up = smoothstep(0.85, 0.98, n.y);
          float floorz = up * step(vW.y, uTop - uDepth * 0.5) * uStruck;      // the struck floor: burnished
          vec2 q = vec2(dot(vW.xz, vec2(0.8, 0.6)), dot(vW.xz, vec2(-0.6, 0.8)));
          float f1 = fbm2(vec2(q.x * 900.0, q.y * 14.0)), f2 = fbm2(q * 4.0), f3 = fbm2(q * 1.3 + 7.0);
          float rough = mix(0.28 + 0.05 * f1, 0.05, floorz);
          vec3 nn = normalize(n + vec3(f1 - 0.5, 0.0, f1 - 0.5) * 0.01 * (1.0 - floorz) * up);
          vec3 f0 = uF0 * mix(vec3(0.62 + 0.22 * f2) * mix(vec3(1.0), vec3(0.85, 0.78, 0.8), f3), vec3(1.04), floorz);
          vec3 c = metalShade(nn, v, f0, rough);
          albedo = vec3(0.0); emissive = c;`,
      });
      var matrix = new THREE.Group(), slab = new THREE.Mesh(M.slab, copperMat), block = new THREE.Mesh(M.block, copperMat);
      matrix.add(slab, block); scene.add(matrix);
      function setDepth(d) { UC.uDepth.value = d; slab.scale.y = d; slab.position.y = top - d; block.position.y = top - d; }
      setDepth(0.0005);

      // ── shots, computed from the object so the composition follows the geometry ──
      var HERO = { rx: -0.72, ry: 0.46 };
      pivot.rotation.set(HERO.rx, HERO.ry, 0); punch.updateMatrixWorld(true);
      var T = inner.localToWorld(V3(0, P.faceY - P.letterH * 0.5, 0)), q = new THREE.Quaternion(); pivot.getWorldQuaternion(q);
      var N = V3(0, -1, 0).applyQuaternion(q), AX = V3(0, 1, 0).applyQuaternion(q);
      var side = V3(0, 1, 0).cross(N).normalize(), dirCam = N.clone().multiplyScalar(Math.cos(0.5)).addScaledVector(side, -Math.sin(0.5)).normalize();
      var heroPos = T.clone().addScaledVector(dirCam, 3.35), fwd = T.clone().sub(heroPos).normalize(), right = fwd.clone().cross(V3(0, 1, 0)).normalize(), upc = right.clone().cross(fwd);
      var heroLook = T.clone().addScaledVector(right, -0.42).addScaledVector(upc, 0.26);
      pivot.rotation.set(0, 0, 0);
      var vv = heroPos.clone().sub(T).normalize(), rFace = vv.clone().negate().reflect(N);
      var STUDIO_HERO = {
        void: 0x0b0b0c, floor: 0x1a1816, sky: 0x2a2c30, horiz: 0x5c5853, avg: 0x343434,
        strips: [
          { dir: rFace.clone().addScaledVector(upc, 0.62).normalize().toArray(), axis: right.toArray(), size: [0.5, 0.22], color: 0xfff3e4, power: 4.2 },
          { dir: vv.clone().negate().addScaledVector(right, 0.9).normalize().toArray(), axis: AX.toArray(), size: [0.8, 0.028], color: 0xe6eeff, power: 7 },
          { dir: vv.toArray(), axis: right.toArray(), size: [1.1, 0.6], color: 0xfff8f0, power: 0.55 },
          { dir: [0.12, 1, 0.2], axis: [1, 0, 0], size: [0.5, 0.32], color: 0xfff8f0, power: 0.45 },
        ],
      };
      var STUDIO_STRIKE = {
        void: 0x0b0b0c, floor: 0x1a1816, sky: 0x2c2d30, horiz: 0x55514c, avg: 0x302e2c,
        strips: [
          { dir: [-0.55, 0.16, -0.82], axis: [1, 0, 0.0], size: [0.75, 0.16], color: 0xfff1e2, power: 3.2 },
          { dir: [0.85, 0.2, -0.5], axis: [0, 1, 0], size: [0.7, 0.03], color: 0xe6eeff, power: 7 },
          { dir: [0.6, 0.1, 0.8], axis: [0, 1, 0], size: [0.6, 0.5], color: 0xfff8f0, power: 0.1 },
          { dir: [-0.2, 1, -0.1], axis: [1, 0, 0], size: [0.5, 0.3], color: 0xfff8f0, power: 0.5 },
        ],
      };
      var STUDIO_MATRIX = {
        void: 0x0b0b0c, floor: 0x1c1915, sky: 0x40382f, horiz: 0x5a4d40, avg: 0x3a332c,
        strips: [
          { dir: [-0.94, 0.3, -0.18], axis: [0, 0, 1], size: [0.6, 0.06], color: 0xfff0e0, power: 5 },
          { dir: [0.9, 0.28, 0.32], axis: [0, 0, 1], size: [0.5, 0.03], color: 0xe8eeff, power: 3 },
          { dir: [0.78, 1, 0.42], axis: [1, 0, 0], size: [0.5, 0.32], color: 0xfff6ec, power: 1.15 },
          { dir: [0, 1, 0], axis: [1, 0, 0], size: [0, 0], power: 0 },
        ],
      };
      var CAM = {
        caret: { pos: V3(0, 4.6, 5200), look: V3(0, 4.6, 0), fov: 1.15 },
        mid: { pos: V3(0, 4.6, 62), look: V3(0, 4.6, 0), fov: 9.4 },
        hero: { pos: heroPos, look: heroLook, fov: 28 },
        strike: { pos: V3(2.5, top + 0.62, 3.1), look: V3(-0.15, top + 0.75, 0), fov: 34 },
        matrix: { pos: V3(0.0, top + 3.0, 0.002), look: V3(0, top, 0), fov: 27 },
      };
      var vA = V3(), vB = V3(), vC = V3(), vD = V3(), UPV = V3();
      function lerpPose(a, b, k, out) {
        var la = a.pos.distanceTo(a.look), lb = b.pos.distanceTo(b.look), d = Math.exp(lerp(Math.log(la), Math.log(lb), k));
        out.look.lerpVectors(a.look, b.look, k);
        vC.copy(vA.subVectors(a.pos, a.look).normalize()).lerp(vB.subVectors(b.pos, b.look).normalize(), k).normalize();
        out.pos.copy(out.look).addScaledVector(vC, d);
        out.fov = Math.exp(lerp(Math.log(a.fov), Math.log(b.fov), k));
      }

      // overlay + narrator
      var ov = overlay(ctx), nar = ctx.text('Cut once.', { x: 150, y: 940, size: 68, font: 'garI', color: '#EFE9DE', align: 'left' });
      var narLayer = ctx.layer(); narLayer.add(nar);
      var cues = new E.Cues();
      var pose = { pos: V3(), look: V3(), fov: 30, roll: 0 }, exposureKick = 0;

      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          var t1 = s.at(1), t2 = s.at(2), t3 = s.at(3), b = s.beat;
          // ── standby: a cursor waiting for input (it stays lit once the reveal begins)
          punch.visible = b >= 1 || s.p[1] > 0 ? true : ((s.since(0) % 1.06) < 0.53);
          cues.at('tick0', b === 0 && s.since(0) < 0.05, s, function () { ctx.sfx('caret', { gain: 0.5 }); });

          // ── reveal: zoom into the cursor while it is still flat; light turns paint into steel; then it turns to show its face
          if (t1 < 1.25) lerpPose(CAM.caret, CAM.mid, ease.inOutSine(win(t1, 0.0, 1.25)), pose);
          else { var km = win(t1, 1.25, 2.6); lerpPose(CAM.mid, CAM.hero, ease.inOutCubic(km), pose); var lk = ease.outCubic(km); pose.look.lerpVectors(CAM.mid.look, CAM.hero.look, lk); }
          U.uSweep.value = s.p[1] <= 0 ? 99 : lerp(9.9, -1.4, ease.inOutSine(win(t1, 0.35, 1.3)));
          var turn = ease.inOutCubic(win(t1, 1.2, 2.55)) * (1 - ease.inOutCubic(win(t2, 0.0, 0.8)));
          pivot.rotation.set(HERO.rx * turn, HERO.ry * turn, 0);
          if (s.p[3] > 0) { var sk = ease.inOutCubic(win(t3, 0.0, 1.2)); setStudio(U, STUDIO_STRIKE, STUDIO_MATRIX, sk); setStudio(UC, STUDIO_STRIKE, STUDIO_MATRIX, sk); }
          else { var sk2 = s.p[2] > 0 ? ease.inOutCubic(win(t2, 0.0, 1.0)) : 0; setStudio(U, STUDIO_HERO, STUDIO_STRIKE, sk2); setStudio(UC, STUDIO_HERO, STUDIO_STRIKE, sk2); }
          matrix.visible = s.p[2] > 0;
          cues.at('sweep', s.p[1] > 0.02, s, function () { ctx.sfx('sweep', { gain: 0.55 }); });
          cues.at('face', t1 > 2.1, s, function () { ctx.sfx('glint', { gain: 0.35 }); });

          // ── strike: the punch rises over the copper, a held breath, then drops
          if (s.p[2] > 0) lerpPose(CAM.hero, CAM.strike, ease.inOutCubic(win(t2, 0.0, 1.05)), pose);
          var hover = top - P.faceY + P.letterH + 0.9, contact = top - P.faceY + P.letterH - 0.11;
          var py = 0;
          if (s.p[2] > 0) { var lift = ease.inOutCubic(win(t2, 0.05, 1.05)), drop = ease.inQuad(win(t2, 1.36, 1.5)); py = lerp(lerp(0, hover, lift), contact, drop); }
          var impact = s.p[2] > 0 && t2 >= 1.5;
          if (s.p[3] > 0) py = contact + ease.inCubic(win(t3, 0.05, 0.7)) * 16;
          punch.position.y = py;
          setDepth(impact || s.p[3] > 0 ? 0.11 : 0.0005);
          UC.uStruck.value = impact || s.p[3] > 0 ? 1 : 0;
          cues.at('strike', impact, s, function () { ctx.sfx('strike', { gain: 0.9 }); });
          var kick = s.p[2] > 0 && t2 >= 1.5 && s.p[3] <= 0 ? Math.exp(-(t2 - 1.5) * 16) : 0; exposureKick = kick * 0.55;
          var since = t2 - 1.5, shake = s.p[2] > 0 && since > 0 && s.p[3] <= 0 ? Math.exp(-since * 11) * 0.035 * E.motion.scale : 0;
          if (shake) { pose.pos.x += Math.sin(since * 91) * shake; pose.pos.y += Math.cos(since * 77) * shake * 0.7; }
          pose.fov *= 1 - 0.05 * kick * E.motion.scale;

          // ── matrix: rise into a plan view; the letter now reads the right way round
          var ku = s.p[3] > 0 ? ease.inOutCubic(win(t3, 0.1, 1.9)) : 0;
          if (s.p[3] > 0) lerpPose(CAM.strike, CAM.matrix, ku, pose);
          pose.up = ku > 0 ? UPV.set(0, 1 - ku, -ku).normalize() : undefined;
          cues.at('stamp', t3 > 1.6, s, function () { ctx.sfx('stamp', { gain: 0.4 }); });
          ctx.audio.param('tension', s.p[2] > 0 && s.p[3] <= 0 ? win(t2, 0.2, 1.3) * (1 - win(t2, 1.3, 1.46)) : 0);
          E.applyPose(cam, pose, gfx.aspect);

          // ── specimen annotation, projected from the punch's own geometry
          var annK = win(t1, 2.0, 2.65) * (1 - win(t2, 0.0, 0.35)), matK = win(t3, 1.5, 2.5);
          punch.updateMatrixWorld(true);
          var Vw = ctx.view;
          ov.paint('a' + annK.toFixed(3) + '|' + matK.toFixed(3) + '|' + t1.toFixed(3) + '|' + t3.toFixed(3) + '|' + gfx.aspect.toFixed(3), function (g) {
            if (annK > 0) {
              var yb = P.faceY - P.letterH, a0 = project(inner.localToWorld(vA.set(-0.42, yb, P.xh * 0.5)), cam, Vw), a1 = project(inner.localToWorld(vB.set(0.42, yb, P.xh * 0.5)), cam, Vw);
              var c0 = project(inner.localToWorld(vC.set(-0.42, yb, -P.xh * 0.5)), cam, Vw), c1 = project(inner.localToWorld(vD.set(0.42, yb, -P.xh * 0.5)), cam, Vw);
              var k = ease.outCubic(annK);
              // x-height of the cut letter, measured on the steel like a specimen proof: two short rules and a bracket
              var mx = function (p0, p1, kk) { var dx = p1[0] - p0[0], dy = p1[1] - p0[1]; return [p0[0] + dx * 0.5 * (1 - kk), p0[1] + dy * 0.5 * (1 - kk), p1[0] - dx * 0.5 * (1 - kk), p1[1] - dy * 0.5 * (1 - kk)]; };
              var r1 = mx(a0, a1, k), r2 = mx(c0, c1, k);
              hair(g, r1[0], r1[1], r1[2], r1[3], 0.55 * annK); hair(g, r2[0], r2[1], r2[2], r2[3], 0.55 * annK);
              // dimension: a short bracket just beyond the rules, label beside it
              var ux = r1[2] - r1[0], uy = r1[3] - r1[1], ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
              var ex = r1[2] + ux * 28, ey = r1[3] + uy * 28, fx = r2[2] + ux * 28, fy = r2[3] + uy * 28;
              hair(g, ex, ey, fx, fy, 0.8 * annK); hair(g, ex - ux * 8, ey - uy * 8, ex + ux * 8, ey + uy * 8, 0.8 * annK); hair(g, fx - ux * 8, fy - uy * 8, fx + ux * 8, fy + uy * 8, 0.8 * annK);
              label(g, 'X-HEIGHT', Math.max(ex, fx) + 22, (ey + fy) / 2 - 2, { size: 18, alpha: 0.85 * annK, tracking: 3 });
              label(g, '1.6 mm', Math.max(ex, fx) + 22, (ey + fy) / 2 + 24, { size: 18, alpha: 0.6 * annK, tracking: 2 });
              var k2 = ease.outCubic(win(t1, 2.1, 2.7)) * (1 - win(t2, 0, 0.35));
              g.font = 'italic 400 230px ' + FONT.gar; g.fillStyle = '#EFE9DE'; g.globalAlpha = 0.94 * k2; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('a', 146, 330); g.globalAlpha = 1;
              var out = 1 - win(t2, 0, 0.35);
              typedLabel(g, 'PUNCH No. 1', 154, 400, win(t1, 2.15, 2.45) * out, { size: 20, color: '#E6DFD1', tracking: 4 });
              typedLabel(g, 'LOWERCASE a · HARDENED STEEL', 154, 432, win(t1, 2.25, 2.6) * out, { size: 20, tracking: 2 });
              typedLabel(g, 'CUT IN REVERSE', 154, 464, win(t1, 2.35, 2.7) * out, { size: 20, tracking: 2 });
            }
            if (matK > 0) {
              var cx = Vw.x0 + Vw.w / 2, cy = 540, m = 360, kk = ease.outCubic(matK);
              [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (qq) {
                var x = cx + qq[0] * m, y = cy + qq[1] * m * 0.78;
                hairOn(g, x, y, x - qq[0] * 70, y, kk, 0.75); hairOn(g, x, y, x, y - qq[1] * 70, kk, 0.75);
              });
              typedLabel(g, 'MATRIX', cx + m + 48, cy - m * 0.78 + 20, win(t3, 1.6, 2.0), { size: 22, color: '#F0E9DC', tracking: 6 });
              typedLabel(g, 'COPPER · STRUCK ONCE', cx + m + 48, cy - m * 0.78 + 54, win(t3, 1.75, 2.3), { size: 18, tracking: 2 });
              typedLabel(g, 'MAINZ, c. 1450', cx + m + 48, cy - m * 0.78 + 84, win(t3, 1.9, 2.4), { size: 18, tracking: 2 });
            }
          });
          nar.alpha = 1;
          nar.show(win(t3, 2.15, 2.95), { style: 'rise', by: 'glyph', stagger: 0.5 });
        },
        render: function (target, s) {
          gfx.draw(scene, cam, rt, { color: 0x020203, alpha: 1 });
          ctx.post.run(rt, target, grade('studio', { time: s.t, exposure: exposureKick }));
          ov.render(target); narLayer.render(target);
        },
      };
    },
  };
