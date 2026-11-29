
  /* ═══ 20 · CAST: the hand mould drawn as a copperplate plate in section; type metal is the only colour ═══ */
  function prism(pts, depth) {
    var g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); })), { depth: depth, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -depth); return g;
  }
  var castScene = {
    id: 'cast', title: 'Cast a million times', enterWith: 'fade',
    beats: [{ dur: 4.2, hold: 3, label: 'Type metal fills the mould' }],
    notes: ['The hand mould in section: molten type metal fills the matrix; the same letter, cast again and again.'],
    create: function (ctx) {
      var gfx = ctx.gfx, rt = gfx.target({ depth: true, samples: 4 }), scene = new THREE.Scene();
      var cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
      var L = new THREE.Vector3(-0.55, 0.72, 0.55).normalize();
      var PAPER = new THREE.Color(A.paper), INK = new THREE.Color(A.engrave);
      var common = { uL: { value: L }, uPaper: { value: PAPER }, uInk: { value: INK } };
      // one engraving material per "metal": the cut face (+z) is hatched by drafting convention, the rest by light
      function engraveMat(kind) {
        var defs = { MODE: kind === 'wood' ? '1' : kind === 'copper' ? '2' : kind === 'steel' ? '3' : '0' };
        return E.litMaterial({
          unlit: true, fog: false, defines: defs, uniforms: share({}, common), prelude: ENGRAVE_GLSL, side: THREE.DoubleSide,
          surface: /* glsl */ `
            float ink;
            vec3 nn = normalize(vN);
            if (nn.z > 0.97 && vW.z > -0.02) {                               // section cap
              vec2 p = vW.xy;
              #if MODE == 1
                float gr = fbm2(vec2(p.x * 3.0, p.y * 0.6)) * 0.35;           // wood: grain wanders
                ink = hline((p.x * 0.7 - p.y * 0.7 + gr) * 26.0, 0.16);
              #elif MODE == 2
                ink = max(hline((p.x + p.y) * 0.7071 * 30.0, 0.13), hline((p.x - p.y) * 0.7071 * 30.0, 0.13));
              #else
                ink = hline((p.x + p.y) * 0.7071 * 34.0, 0.17);
              #endif
            } else {
              vec3 dA = abs(nn.y) > 0.7 ? normalize(cross(nn, vec3(1.0, 0.0, 0.0))) : normalize(cross(nn, vec3(0.0, 1.0, 0.0)));
              vec3 dB = normalize(cross(nn, dA));
              ink = engraveInk(vW, nn, uL, dA, dB, 30.0, 0.12);
            }
            float rim = smoothstep(0.62, 0.0, abs(dot(nn, v))) * step(nn.z, 0.97);   // contour darkening at grazing angles
            ink = max(ink, rim * 0.9);
            albedo = vec3(0.0); emissive = mix(uPaper, uInk, clamp(ink, 0.0, 1.0));`,
        });
      }
      var MAT = { steel: engraveMat('steel'), wood: engraveMat('wood'), copper: engraveMat('copper'), plain: engraveMat('plain') };
      var HOT = share({ uHot: { value: new THREE.Color('#FF5F1A') }, uCore: { value: new THREE.Color('#FFB24A') }, uFill: { value: 0 } }, common);
      var molten = E.litMaterial({
        unlit: true, fog: false, uniforms: HOT, side: THREE.DoubleSide,
        surface: /* glsl */ `
          float k = smoothstep(uFill - 0.5, uFill, vW.y);                      // hotter toward the rising surface
          vec3 c = mix(uHot, uCore, k * 0.7);
          float edge = smoothstep(0.55, 0.0, abs(dot(normalize(vN), v)));
          albedo = vec3(0.0); emissive = mix(c, uInk, edge * 0.55);`,
      });
      function add(geo, mat, edges) { var m = new THREE.Mesh(geo, mat); scene.add(m); if (edges !== false) { var e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: A.engrave })); scene.add(e); } return m; }
      var DEP = 1.5;
      var mirror = function (pts) { return pts.map(function (p) { return [-p[0], p[1]]; }).reverse(); };
      var steelL = [[-1.1, 0], [-0.31, 0], [-0.31, 2.6], [-0.95, 3.25], [-1.1, 3.25]];
      var woodL = [[-1.95, 0.15], [-1.1, 0.15], [-1.1, 3.05], [-1.55, 3.05], [-1.95, 2.6]];
      add(prism(steelL, DEP), MAT.steel); add(prism(mirror(steelL), DEP), MAT.steel);
      add(prism(woodL, DEP), MAT.wood); add(prism(mirror(woodL), DEP), MAT.wood);
      add(prism([[-0.78, -0.72], [0.78, -0.72], [0.78, 0], [0.24, 0], [0.24, -0.1], [-0.24, -0.1], [-0.24, 0], [-0.78, 0]], DEP), MAT.copper);
      // the spring that holds the matrix
      var bow = []; for (var i = 0; i <= 24; i++) { var u = i / 24, a = Math.PI * u; bow.push(new THREE.Vector3(-1.5 + 3.0 * u, -0.85 - Math.sin(a) * 0.38, -0.75)); }
      add(E.geometry.tube(bow, { radius: 0.022 }), MAT.plain, false);
      // type metal: channel + jet, clipped to the fill level
      var metalPts = [[-0.24, -0.1], [0.24, -0.1], [0.24, 0], [0.31, 0], [0.31, 2.6], [0.95, 3.25], [-0.95, 3.25], [-0.31, 2.6], [-0.31, 0], [-0.24, 0]];
      add(prism(metalPts, DEP), molten, false);
      // the ladle and its stream
      var ladle = new THREE.Group();
      var prof = []; for (var j = 0; j <= 16; j++) { var w = j / 16 * Math.PI * 0.5; prof.push(new THREE.Vector2(Math.sin(w) * 0.62 + 0.001, -Math.cos(w) * 0.45)); }
      var bowl = new THREE.LatheGeometry(prof, 40);
      var bowlMat = E.litMaterial({ unlit: true, fog: false, uniforms: share({}, common), prelude: ENGRAVE_GLSL, side: THREE.DoubleSide,
        surface: 'float t = clamp(0.15 + 0.85 * max(dot(normalize(vN), uL), 0.0), 0.0, 1.0); float ink = hline(vUv.x * 64.0, 0.5 * pow(1.0 - t, 1.3)); ink = max(ink, smoothstep(0.6, 0.0, abs(dot(normalize(vN), v)))); albedo = vec3(0.0); emissive = mix(uPaper, uInk, clamp(ink, 0.0, 1.0));' });
      ladle.add(new THREE.Mesh(bowl, bowlMat));
      var hand = E.geometry.tube([new THREE.Vector3(0.6, 0.02, 0), new THREE.Vector3(1.6, 0.35, 0), new THREE.Vector3(2.8, 0.75, 0)], { radius: 0.06 });
      ladle.add(new THREE.Mesh(hand, MAT.plain));
      var molten2 = E.litMaterial({ unlit: true, fog: false, uniforms: share({}, HOT), side: THREE.DoubleSide,
        surface: 'float edge = smoothstep(0.6, 0.0, abs(dot(normalize(vN), v))); albedo = vec3(0.0); emissive = mix(mix(uHot, uCore, 0.35), uInk, edge * 0.5);' });
      var pool = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40).rotateX(-Math.PI / 2), molten2); pool.position.y = -0.06; ladle.add(pool);
      ladle.position.set(1.05, 4.1, -0.75); ladle.rotation.z = 0.62; scene.add(ladle);
      var stream = []; for (var k = 0; k <= 20; k++) { var uu = k / 20; stream.push(new THREE.Vector3(lerp(0.55, 0.0, Math.pow(uu, 0.6)), lerp(3.8, 2.7, uu), -0.75)); }
      var streamMesh = add(E.geometry.tube(stream, { radius: 0.05 }), molten2, false);

      // a million times: the same sort, cast again, receding
      var S = sortGeometry('a', { size: 1.25, body: 0.9, height: 2.6, relief: 0.07 });
      var row = new THREE.Group(), n = 44;
      for (var r = 0; r < n; r++) { var m = new THREE.Mesh(S.geo, MAT.steel); m.position.set(2.6 + r * 0.62, -0.72, -0.2 - r * 1.32); m.rotation.y = -0.18; row.add(m); }
      scene.add(row);

      var ov = overlay(ctx), cues = new E.Cues();
      var nar = ctx.text('Cast a million times.', { x: 150, y: 960, size: 64, font: 'garI', color: A.engrave });
      var narLayer = ctx.layer(); narLayer.add(nar);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 26, roll: 0 };
      var P0 = { pos: new THREE.Vector3(5.6, 7.0, 15.0), look: new THREE.Vector3(2.7, 1.55, -3.2) };
      var P1 = { pos: new THREE.Vector3(5.2, 6.7, 14.4), look: new THREE.Vector3(2.6, 1.55, -3.2) };
      var anchors = { A: new THREE.Vector3(-0.6, -0.4, 0), B: new THREE.Vector3(-0.75, 1.6, 0), C: new THREE.Vector3(0.75, 3.05, 0), D: new THREE.Vector3(0.0, 1.0, 0), E: new THREE.Vector3(-1.6, 1.2, 0) };
      return {
        enter: function () { cues.reset(); },
        update: function (s) {
          var t = s.at(0), k = ease.inOutSine(win(t, 0, 4.2));
          pose.pos.lerpVectors(P0.pos, P1.pos, k); pose.look.lerpVectors(P0.look, P1.look, k); pose.fov = 30;
          E.applyPose(cam, pose, gfx.aspect);
          var fill = lerp(-0.12, 2.25, ease.inOutSine(win(t, 0.2, 4.0)));
          HOT.uFill.value = fill; E.setClip(molten, new THREE.Vector3(0, -1, 0), fill);
          streamMesh.visible = true;
          row.children.forEach(function (m, i) { m.visible = win(t, 1.0 + i * 0.07, 1.2 + i * 0.07) > 0 || s.p[0] >= 1; });
          var Vw = ctx.view;
          ov.paint('cast' + t.toFixed(3) + gfx.aspect.toFixed(3), function (g) {
            var x0 = 72, y0 = 72, x1 = 1848, y1 = 1008;
            g.strokeStyle = A.engrave; g.lineWidth = 2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = 0.8; g.strokeRect(x0 + 9, y0 + 9, x1 - x0 - 18, y1 - y0 - 18);
            label(g, 'PLATE  II', 150, 168, { font: FONT.gar, size: 30, color: A.engrave, tracking: 8, weight: 500 });
            label(g, 'The hand mould, in section.', 150, 214, { font: FONT.gar, size: 30, color: A.engrave, alpha: 0.85 });
            g.font = 'italic 400 30px ' + FONT.gar;
            label(g, 'TYPE-FOUNDING', 1770, 168, { font: FONT.gar, size: 22, color: A.engrave, tracking: 6, align: 'right' });
            var leg = [['A', 'Matrix, struck copper'], ['B', 'Body, steel'], ['C', 'Jet'], ['D', 'Type metal: lead, tin, antimony'], ['E', 'Cover, wood']];
            leg.forEach(function (l, i) { var yy = 820 + i * 38; label(g, l[0], 1400, yy, { font: FONT.gar, size: 26, color: '#C94A12', weight: 500 }); label(g, l[1], 1436, yy, { font: FONT.gar, size: 26, color: A.engrave }); });
            Object.keys(anchors).forEach(function (key, i) {
              var p = project(anchors[key], cam, Vw), side = key === 'C' || key === 'D' ? 1 : -1, kk = win(t, 0.6 + i * 0.18, 1.1 + i * 0.18);
              if (kk <= 0) return;
              var lx = p[0] + side * 150, ly = p[1] - 40;
              hairOn(g, p[0], p[1], lx, ly, ease.outCubic(kk), 0.9, A.engrave, 1);
              g.fillStyle = A.engrave; g.beginPath(); g.arc(p[0], p[1], 3, 0, Math.PI * 2); g.fill();
              label(g, key, lx + side * 10, ly + 9, { font: FONT.gar, size: 30, color: '#C94A12', align: side > 0 ? 'left' : 'right', alpha: kk, weight: 500 });
            });
            label(g, 'Fig. 1', 150, 1040 - 60, { font: FONT.gar, size: 22, color: A.engrave, alpha: 0 });
          });
          nar.show(win(t, 2.4, 3.4), { style: 'rise', by: 'glyph', stagger: 0.45 });
          cues.at('pour', t > 0.2, s, function () { ctx.sfx('pour', { gain: 0.5 }); });
        },
        render: function (target, s) {
          gfx.draw(scene, cam, rt, { color: 0xEEE7D8, alpha: 1 });
          ctx.post.run(rt, target, grade('paper', { tone: 'none', time: s.t }));
          ov.render(target); narLayer.render(target);
        },
      };
    },
  };
