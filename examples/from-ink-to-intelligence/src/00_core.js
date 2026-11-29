// @kits: camera, geometry, typography
/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 * FROM INK TO INTELLIGENCE — Direction A · "The Third Matrix" (look development build)
 * Claim: intelligence is not a rupture in visual communication; it is the same idea cast in a new material.
 * Object system: punch (intention) → matrix (medium) → sort / pixel / token (unit) → forme / raster / field.
 * Art direction "Specimen": every frame is a page of a type-foundry specimen shot as cinema — one hero object,
 * negative space, hairline annotation, Garamond voice, mono data. Metal is stylised studio metal (strip-light
 * reflections on a black void, no HDRI); casting is drawn as a copperplate section; colour enters only with light.
 * Source parts: 00 core · 01 assets · 10 punch (opening) · 20 cast · 30 line · 40 forme · 50 field · 90 audio · 99 config.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE, KC = E.kits.camera, KG = E.kits.geometry;
  var smooth = E.smooth, clamp = E.clamp, lerp = E.lerp, invLerp = E.invLerp, ease = E.ease;
  var win = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
  var sm = function (t, a, b) { return smooth(win(t, a, b)); };

  /* ── ART DIRECTION TOKENS ─────────────────────────────────────────────────────────────────────────── */
  var A = {
    void: '#060607', gunmetal: '#1B1E22', steel: '#8C96A0', copper: '#B4643C', ink: '#0B0B0D', cotton: '#E8E2D4',
    hot: '#FF7A1F', hairline: '#E6DFD1', label: '#B9B2A4', paper: '#EEE7D8', engrave: '#1C1813', key: 'D',
  };
  var F0 = { steel: new THREE.Vector3(0.58, 0.59, 0.6), copper: new THREE.Vector3(0.93, 0.6, 0.47), typemetal: new THREE.Vector3(0.52, 0.53, 0.55) };
  var FONT = { gar: '"EB Garamond", Georgia, serif', mono: '"JetBrains Mono", "IBM Plex Mono", monospace' };

  /* ── GLYPH GEOMETRY: EB Garamond outlines (01 assets) → THREE.Shape with holes → bevelled extrusions ── */
  function glyphShapes(ch, size, mirror, dx, dy) {
    var g = GLYPHS[ch]; if (!g) return [];
    var sx = mirror ? -size : size, polys = g.c.map(function (c) {
      var pts = []; for (var i = 0; i < c.length; i += 2) pts.push(new THREE.Vector2(c[i] * sx + (dx || 0), c[i + 1] * size + (dy || 0)));
      return pts;
    });
    var area = function (p) { var a = 0; for (var i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j].x - p[i].x) * (p[j].y + p[i].y); return a; };
    var inside = function (pt, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if (((a.y > pt.y) !== (b.y > pt.y)) && (pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; };
    // the outer contours have the larger |area| sign group; decide by containment instead of winding (robust to mirroring)
    var depth = polys.map(function (p, i) { var d = 0; polys.forEach(function (q, j) { if (i !== j && inside(p[0], q)) d++; }); return d; });
    var shapes = [];
    polys.forEach(function (p, i) {
      if (depth[i] % 2) return;
      var pts = area(p) < 0 ? p.slice().reverse() : p, s = new THREE.Shape(pts);
      polys.forEach(function (q, j) { if (depth[j] === depth[i] + 1 && inside(q[0], p)) s.holes.push(new THREE.Path(area(q) > 0 ? q.slice().reverse() : q)); });
      shapes.push(s);
    });
    return shapes;
  }
  function glyphBounds(ch, size, mirror) {
    var g = GLYPHS[ch], b = new THREE.Box2(); g.c.forEach(function (c) { for (var i = 0; i < c.length; i += 2) b.expandByPoint(new THREE.Vector2(c[i] * (mirror ? -size : size), c[i + 1] * size)); });
    return b;
  }
  /** a word as shapes on one baseline (x advances), optionally mirrored as a whole (type is cast reversed) */
  function wordShapes(word, size, mirror, tracking) {
    var x = 0, out = [];
    for (var i = 0; i < word.length; i++) { var ch = word[i]; if (ch !== ' ') out.push({ ch: ch, x: x, shapes: null }); x += (GLYPHS[ch] ? GLYPHS[ch].adv : 0.3) * size + (tracking || 0); }
    var w = x - (tracking || 0);
    out.forEach(function (o) { var cx = mirror ? w - o.x : o.x; o.shapes = glyphShapes(o.ch, size, mirror, mirror ? cx : cx, 0); o.cx = cx; });
    return { items: out, width: w };
  }

  /* ── STUDIO METAL: strip lights on a black void, evaluated in the shader (stylised, readable, no HDRI) ── */
  var STUDIO_GLSL = /* glsl */ `
  float boxL(vec3 r, vec3 d, vec3 u, vec2 hs, float soft){
    vec3 w = normalize(cross(d, u)); float fr = dot(r, d);
    vec2 q = vec2(asin(clamp(dot(r, u), -1.0, 1.0)), asin(clamp(dot(r, w), -1.0, 1.0)));
    vec2 e = abs(q) - hs; float k = 1.0 - smoothstep(-soft, soft, max(e.x, e.y));
    float hot = 0.7 + 0.3 * (1.0 - clamp(length(q / max(hs, vec2(1e-3))), 0.0, 1.0));
    return k * hot * smoothstep(0.0, 0.3, fr);
  }
  vec3 studioEnv(vec3 r, float rough){
    r = normalize(r); float soft = 0.004 + rough * rough * 1.1 + rough * 0.12;
    vec3 c = uVoid + uFloor * smoothstep(0.1, -0.8, r.y) + uSky * smoothstep(0.0, 1.0, r.y) + uHoriz * exp(-pow(r.y / (0.12 + rough * 0.4), 2.0));
    c += uStripA.w * uColA * boxL(r, uDirA, uAxA, uSizeA, soft);
    c += uStripB.w * uColB * boxL(r, uDirB, uAxB, uSizeB, soft);
    c += uStripC.w * uColC * boxL(r, uDirC, uAxC, uSizeC, soft);
    c += uStripD.w * uColD * boxL(r, uDirD, uAxD, uSizeD, soft);
    return max(mix(c, uAvg, clamp(rough * rough * 0.9, 0.0, 0.6)), vec3(0.0));
  }
  vec3 metalShade(vec3 n, vec3 v, vec3 f0, float rough){
    float nv = max(dot(n, v), 1e-3); vec3 F = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - rough) * 0.8;
    return studioEnv(reflect(-v, n), rough) * F;
  }
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  `;
  /** uniforms for one studio: four box lights { dir, axis, size [half-angles rad], color, power } + void/floor/sky/horizon/avg */
  var STRIPS = ['A', 'B', 'C', 'D'];
  function studio(o) {
    var U = { uVoid: { value: new THREE.Color() }, uFloor: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uHoriz: { value: new THREE.Color() }, uAvg: { value: new THREE.Color() } };
    STRIPS.forEach(function (k) {
      U['uDir' + k] = { value: new THREE.Vector3(0, 1, 0) }; U['uAx' + k] = { value: new THREE.Vector3(1, 0, 0) };
      U['uSize' + k] = { value: new THREE.Vector2() }; U['uCol' + k] = { value: new THREE.Color(1, 1, 1) }; U['uStrip' + k] = { value: new THREE.Vector4() };
    });
    if (o) setStudio(U, o, o, 0);
    return U;
  }
  var _sa = new THREE.Vector3(), _sb = new THREE.Vector3();
  /** blend two studio configs into the uniforms (lights move between shots instead of cutting) */
  function setStudio(U, a, b, k) {
    ['void', 'floor', 'sky', 'horiz', 'avg'].forEach(function (n) {
      var key = 'u' + n[0].toUpperCase() + n.slice(1); U[key].value.set(a[n] || 0).lerp(new THREE.Color(b[n] || 0), k);
    });
    STRIPS.forEach(function (n, i) {
      var sa = a.strips[i] || { dir: [0, 1, 0], axis: [1, 0, 0], size: [0, 0], power: 0 }, sb = b.strips[i] || sa;
      U['uDir' + n].value.copy(_sa.fromArray(sa.dir).normalize().lerp(_sb.fromArray(sb.dir).normalize(), k).normalize());
      U['uAx' + n].value.copy(_sa.fromArray(sa.axis).normalize().lerp(_sb.fromArray(sb.axis).normalize(), k).normalize());
      U['uSize' + n].value.set(lerp(sa.size[0], sb.size[0], k), lerp(sa.size[1], sb.size[1], k));
      U['uCol' + n].value.set(sa.color || 0xffffff).lerp(new THREE.Color(sb.color || 0xffffff), k);
      U['uStrip' + n].value.w = lerp(sa.power, sb.power, k);
    });
  }
  function share(dst, src) { for (var k in src) dst[k] = src[k]; return dst; }

  /* ── COPPERPLATE ENGRAVING: world-space hatching, contrast by line width, section caps cross-hatched ── */
  var ENGRAVE_GLSL = /* glsl */ `
  float hline(float s, float w){ float d = abs(fract(s) - 0.5); float fw = max(fwidth(s), 1e-4); return 1.0 - smoothstep(w - fw, w + fw, d); }
  float engraveInk(vec3 p, vec3 n, vec3 L, vec3 dirA, vec3 dirB, float freq, float bias){
    float t = clamp(bias + 0.85 * max(dot(n, L), 0.0), 0.0, 1.0);
    float a = hline(dot(p, dirA) * freq, 0.5 * pow(1.0 - t, 1.4));
    float b = hline(dot(p, dirB) * freq * 1.0, 0.5 * pow(clamp(0.55 - t, 0.0, 1.0) / 0.55, 1.2));
    return max(a, b);
  }
  `;

  /* ── 2D OVERLAY: hairline annotation + labels, drawn in design units on a SharedDrawing ─────────────── */
  function overlay(ctx) {
    var d = new E.SharedDrawing(ctx.gfx, ctx.view), q = new E.Quad({ map: d.texture, order: 10 }), layer = ctx.layer(); layer.add(q);
    return {
      layer: layer, quad: q, draw: d,
      paint: function (key, fn) { q.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h); d.draw(key, function (g, v) { g.clearRect(v.x0, v.y0, v.w, v.h); fn(g, v); }); },
      render: function (target) { layer.render(target); },
    };
  }
  function hair(g, x0, y0, x1, y1, a, col, w) { g.strokeStyle = col || A.hairline; g.globalAlpha = a; g.lineWidth = w || 1.25; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1; }
  /** a line that draws on from (x0,y0) by progress k */
  function hairOn(g, x0, y0, x1, y1, k, a, col, w) { if (k <= 0) return; hair(g, x0, y0, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, a, col, w); }
  function label(g, text, x, y, o) {
    o = o || {}; g.font = (o.weight || 400) + ' ' + (o.size || 22) + 'px ' + (o.font || FONT.mono); g.fillStyle = o.color || A.label;
    g.globalAlpha = o.alpha == null ? 1 : o.alpha; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
    if (o.tracking) { try { g.letterSpacing = o.tracking + 'px'; } catch (e) { /* older canvas */ } }
    g.fillText(text, x, y); g.globalAlpha = 1; try { g.letterSpacing = '0px'; } catch (e) { /* noop */ }
  }
  /** typewriter-like reveal of a label: characters appear by k (0..1) */
  function typedLabel(g, text, x, y, k, o) { if (k <= 0) return; label(g, text.slice(0, Math.ceil(text.length * clamp(k, 0, 1))), x, y, o); }
  var tmpV = new THREE.Vector3();
  function project(p, cam, view) { tmpV.copy(p).project(cam); return view.fromClip(tmpV.x, tmpV.y); }

  /* ── GRADE PRESETS (restrained: low bloom, shoulder tone curve, fine grain) ─────────────────────────── */
  var GRADE = {
    studio: { tone: 'shoulder', knee: 0.8, exposure: 0, bloom: 0.1, bloomThreshold: 1.8, bloomKnee: 0.6, halation: 0.06, contrast: 1.06, saturation: 1.0, vignette: 0.28, grain: 0.022 },
    paper: { tone: 'shoulder', knee: 0.9, exposure: 0, bloom: 0, halation: 0, contrast: 1.0, saturation: 1.0, vignette: 0.12, grain: 0.018 },
  };
  function grade(name, extra) { return share(share({}, GRADE[name]), extra || {}); }

  /* ── SORTS: a piece of type = body + nick + the letter standing proud of the face (reversed, as cast) ── */
  function sortGeometry(ch, o) {
    o = o || {}; var size = o.size || 1.0, body = o.body || size, h = o.height || 2.4, relief = o.relief || 0.06;
    var g = GLYPHS[ch], setW = (g ? g.adv : 0.5) * size + (o.side || 0.04);
    var box = KG.roundedBox(setW, body, h, 0.018, 2);                // x: set width, y: body, z: height
    box.rotateX(-Math.PI / 2); box.translate(0, h / 2, 0);            // stands on y = 0, face at y = h; body depth along z
    var parts = [box];
    if (g && g.c.length) {
      var b = glyphBounds(ch, size, true), ox = 0, oy = -(GMET.xh * size) / 2 + (o.baselineShift || 0);
      var l = new THREE.ExtrudeGeometry(glyphShapes(ch, size, true, -((b.min.x + b.max.x) / 2) + ox, oy), { depth: relief, bevelEnabled: true, bevelThickness: relief * 0.3, bevelSize: relief * 0.22, bevelSegments: 2, curveSegments: 2 });
      l.rotateX(-Math.PI / 2); l.translate(0, h, 0); parts.push(l);
    }
    var m = E.geometry.merge(parts.map(function (p) { var q = p.index ? p.toNonIndexed() : p; q.deleteAttribute && q.attributes.uv && q.deleteAttribute('uv'); return q; }));
    return { geo: m, setW: setW, body: body, h: h, relief: relief };
  }

  /* ── GLYPH ATLAS: Garamond letters as a height map (white = proud), for faces seen from a distance ── */
  function glyphAtlas(chars, cell) {
    cell = cell || 128; var n = chars.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
    var cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = rows * cell;
    var g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '400 ' + Math.round(cell * 0.78) + 'px ' + FONT.gar;
    for (var i = 0; i < n; i++) { var cx = (i % cols) * cell + cell / 2, cy = Math.floor(i / cols) * cell + cell * 0.72; g.save(); g.translate(cx, 0); g.scale(-1, 1); g.fillText(chars[i], 0, cy); g.restore(); }
    var tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace; tex.flipY = false; tex.needsUpdate = true;
    return { tex: tex, cols: cols, rows: rows, n: n };
  }
  /** GLSL: letter mask from the atlas for a face uv (0..1) and glyph index */
  var ATLAS_GLSL = /* glsl */ `
  float atlasAt(vec2 uv, float idx){ float c = mod(idx, uAtlas.x), r = floor(idx / uAtlas.x); vec2 a = (vec2(c, r) + clamp(uv, 0.02, 0.98)) / uAtlas.xy; return texture(tAtlas, a).r; }
  `;

  /* ── DEPTH OF FIELD: a gather pass driven by the depth texture (macro photography needs a focal plane) ── */
  function dofPass(ctx) {
    var gfx = ctx.gfx;
    var pass = gfx.pass(/* glsl */ `
      uniform sampler2D tColor, tDepth; uniform float uNear, uFar, uFocus, uRange, uMaxR, uAsp;
      float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
      float coc(float d){ return clamp(abs(lin(d) - uFocus) / uRange, 0.0, 1.0); }
      void main(){
        float c0 = coc(texture(tDepth, vUv).r); vec3 acc = texture(tColor, vUv).rgb; float w = 1.0;
        for (int i = 0; i < 24; i++){
          float f = (float(i) + 0.5) / 24.0, a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * uMaxR * vec2(1.0 / uAsp, 1.0);
          vec2 uv = vUv + o * c0; float cs = coc(texture(tDepth, uv).r);
          float k = smoothstep(0.0, 0.2, cs + 0.05) ; acc += texture(tColor, uv).rgb * k; w += k;
        }
        fragColor = vec4(acc / w, 1.0);
      }`, { tColor: null, tDepth: null, uNear: 0.1, uFar: 100, uFocus: 5, uRange: 2, uMaxR: 0.012, uAsp: 1.7 });
    return {
      run: function (src, dst, cam, focus, range, maxR) {
        var u = pass.uniforms; u.tColor.value = src.texture; u.tDepth.value = src.depthTexture; u.uNear.value = cam.near; u.uFar.value = cam.far;
        u.uFocus.value = focus; u.uRange.value = range; u.uMaxR.value = maxR == null ? 0.012 : maxR; u.uAsp.value = gfx.aspect; pass.render(dst);
      },
    };
  }
