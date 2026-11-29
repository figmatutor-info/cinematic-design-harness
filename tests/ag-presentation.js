/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════
 * AFTER GENERATION
 * When AI can generate any interface, generating stops being the job. The designer's value becomes the
 * decision: removing all but one, making it specific, and standing behind the reason.
 *
 * Metaphor: every generated interface is a printed glass sheet. Generating again stacks another sheet.
 * Light through the stack is what people actually receive: the average, gray. Every "no" pulls a sheet out
 * and lets light through. Vermilion is the one colour no average can produce: it appears only when a
 * designer decides.
 *
 * Scenes: generate (2D tool + 12-style montage) → portal-in → stack (3D tower, city of averages) → line →
 *         cut (3D rejection, light table) → daybreak → decide (editorial page, averaged vs decided type).
 * Only file written for this presentation. The engine arrives as E (window.CinematicEngine), untouched.
 * ═══════════════════════════════════════════════════════════════════════════════════════════════════════ */
window.CinematicPresentation = function (E) {
  'use strict';
  var THREE = E.THREE;

  /* ── 1. ART DIRECTION TOKENS ─────────────────────────────────────────────────────────────────────────── */
  var C = {
    graphite: '#0D0E11', bone: '#EDE9E2', median: '#8E8B85', vermilion: '#FF4A1C', ink: '#1D1C1A',
    violetA: '#7B5CFF', violetB: '#3DA9FF',
  };
  var INTER = 'Inter', FRA = 'Fraunces', MONO = 'IBM Plex Mono', ARIMO = 'Arimo';
  // embedded faces: Inter 300/400/400i/600/800 · Fraunces 300/300i/400/400i/600/900 · Plex Mono 400/500 · Arimo 400/700
  function F(w, px, fam, it) { return (it ? 'italic ' : '') + w + ' ' + px + 'px "' + fam + '"'; }

  var K = 0.001;                                  // metres per design unit → a sheet is 1.92 × 1.08 m
  var SW = 1.92, SH = 1.08, ST = 0.009, BEV = 0.0015, PITCH = 0.026, NS = 220;
  var TABLE_Y = 0.43, TABLE_HX = 1.15, TABLE_HZ = 0.75;
  var BASE_Y = TABLE_Y + ST * 0.5 + 0.002;        // centre height of the bottom sheet
  var ATTEN = Math.log(1 / 0.11) / NS;            // light left after passing through every sheet ≈ 11 %
  var SPACING = new THREE.Vector2(7.0, 6.0);      // city grid
  var GRID = 24;                                  // ±cells
  var CALLBACK = NS - 3;                          // the opening screen sits third from the top
  var CART = { items: [{ n: 'Canvas tote', d: 'Natural · Large', p: 28 }, { n: 'Ceramic mug', d: 'Ash glaze · 350 ml', p: 14 }], ship: 6, sub: 42, total: 48 };
  var PENTA = [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5, 2, 12 / 5, 8 / 3, 3, 18 / 5, 4];   // A minor pentatonic, just ratios
  var MAJOR = [1, 5 / 4, 3 / 2, 2, 5 / 2, 3, 4];                                 // A major
  function money(n) { return '$' + n.toFixed(2); }
  var smooth = E.smooth, clamp = E.clamp, lerp = E.lerp, invLerp = E.invLerp;
  function win(a, b, x) { return clamp((x - a) / (b - a)); }
  function sm(a, b, x) { return smooth(win(a, b, x)); }

  /* ── 2. CANVAS HELPERS (shared by every 2D drawing and every sheet texture) ──────────────────────────── */
  function rr(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
  }
  function fillRR(g, x, y, w, h, r, c) { rr(g, x, y, w, h, r); g.fillStyle = c; g.fill(); }
  function strokeRR(g, x, y, w, h, r, c, lw) { rr(g, x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw || 1; g.stroke(); }
  /** text with manual tracking (identical in every browser); ls in px */
  function T(g, s, x, y, font, color, align, ls) {
    g.font = font; g.fillStyle = color; g.textBaseline = 'alphabetic';
    if (!ls) { g.textAlign = align || 'left'; g.fillText(s, x, y); return g.measureText(s).width; }
    g.textAlign = 'left';
    var w = 0, i, ws = [];
    for (i = 0; i < s.length; i++) { ws.push(g.measureText(s[i]).width); w += ws[i] + (i < s.length - 1 ? ls : 0); }
    var cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    for (i = 0; i < s.length; i++) { g.fillText(s[i], cx, y); cx += ws[i] + ls; }
    return w;
  }
  function W(g, s, font) { g.font = font; return g.measureText(s).width; }
  function line(g, x0, y0, x1, y1, c, lw) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = c; g.lineWidth = lw || 1; g.stroke(); }
  function circle(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); }
  /** four-point sparkle (the font subsets have no ✦) */
  function sparkle(g, cx, cy, r, c, waist) {
    var k = waist || 0.22;
    g.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2 - Math.PI / 2, b = a + Math.PI / 4;
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.lineTo(cx + Math.cos(b) * r * k, cy + Math.sin(b) * r * k);
    }
    g.closePath(); g.fillStyle = c; g.fill();
  }
  /** arrow glyph drawn as a path (no → in the subsets) */
  function arrow(g, x, y, len, c, lw, dir) {
    var d = dir || 0, ca = Math.cos(d), sa = Math.sin(d), h = Math.max(6, len * 0.36);
    function P(px, py) { return [x + px * ca - py * sa, y + px * sa + py * ca]; }
    var a = P(0, 0), b = P(len, 0), c1 = P(len - h, -h * 0.75), c2 = P(len - h, h * 0.75);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.moveTo(c1[0], c1[1]); g.lineTo(b[0], b[1]); g.lineTo(c2[0], c2[1]);
    g.strokeStyle = c; g.lineWidth = lw || 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  function check(g, x, y, s, c, lw) {
    g.beginPath(); g.moveTo(x, y + s * 0.5); g.lineTo(x + s * 0.38, y + s * 0.86); g.lineTo(x + s, y + s * 0.1);
    g.strokeStyle = c; g.lineWidth = lw || 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  function refreshIcon(g, x, y, r, c, lw) {
    g.beginPath(); g.arc(x, y, r, -Math.PI * 0.15, Math.PI * 1.45); g.strokeStyle = c; g.lineWidth = lw || 2; g.stroke();
    var a = -Math.PI * 0.15, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
    g.beginPath(); g.moveTo(ex - r * 0.55, ey - r * 0.15); g.lineTo(ex + r * 0.05, ey + r * 0.1); g.lineTo(ex + r * 0.25, ey - r * 0.55);
    g.stroke();
  }
  function lockIcon(g, x, y, s, c) {
    g.strokeStyle = c; g.lineWidth = s * 0.12; g.beginPath(); g.arc(x + s / 2, y + s * 0.42, s * 0.26, Math.PI, 0); g.stroke();
    fillRR(g, x + s * 0.12, y + s * 0.42, s * 0.76, s * 0.52, s * 0.1, c);
  }
  function rng(seed) { return E.rng(seed); }
  /** deterministic paper/film grain tile */
  function noiseCanvas(size, seed, a0, a1) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), im = g.createImageData(size, size), r = rng(seed);
    for (var i = 0; i < im.data.length; i += 4) { var v = r(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v < 0.5 ? 0 : 255; im.data[i + 3] = Math.round((a0 + (a1 - a0) * r()) * 255); }
    g.putImageData(im, 0, 0); return c;
  }
  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

  /* ── 3. THE AI TOOL (convention) and its first output: variant 0, the opening screen ─────────────────── */
  var ALL = function () { return 1; };
  /** draw fn with alpha k and an overshooting rise of dy design units */
  function comp(g, k, dy, fn) {
    if (k <= 0) return;
    g.save(); g.globalAlpha *= Math.min(1, k * 1.4);
    g.translate(0, (1 - E.ease.outBack(Math.min(1, k), 1.4)) * dy);
    fn(); g.restore();
  }
  function aiGradient(g, x0, y0, x1, y1) { var gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, C.violetA); gr.addColorStop(1, C.violetB); return gr; }

  /** tool chrome. st: { prompt, pill (0 centre field → 1 top-bar pill), caret, typed, status: 0 none · 1 generating · 2 done,
   *  shimmer, regen (0..1), pressed, sendLit } */
  function drawTool(g, st) {
    g.fillStyle = '#0E0F13'; g.fillRect(-2000, -2000, 6000, 6000);
    // top bar
    g.fillStyle = '#15161B'; g.fillRect(-2000, 0, 6000, 96);
    line(g, -2000, 96.5, 4000, 96.5, '#23252C', 1);
    var lg = aiGradient(g, 44, 28, 84, 68);
    circle(g, 64, 48, 20, '#1E1F27'); sparkle(g, 64, 48, 13, lg, 0.2);
    T(g, 'Forma', 96, 56, F(600, 23, INTER), '#E4E6EC');
    T(g, 'Untitled project', 192, 56, F(400, 19, INTER), '#6A6E78');
    // prompt: a centred field morphing into the top-bar pill
    var p = E.ease.inOutCubic(st.pill || 0);
    var fx = lerp(400, 560, p), fy = lerp(468, 24, p), fw = lerp(1120, 800, p), fh = lerp(112, 48, p), fr = lerp(28, 24, p);
    if (p < 1) {
      g.globalAlpha = 1 - p;
      T(g, 'What should we make?', 960, 404, F(300, 46, INTER), '#D9DCE3', 'center');
      T(g, 'NEW PROJECT', 960, 326, F(500, 16, MONO), '#5C606B', 'center', 3.2);
      g.globalAlpha = 1;
    }
    fillRR(g, fx, fy, fw, fh, fr, '#1B1C22'); strokeRR(g, fx + 0.5, fy + 0.5, fw - 1, fh - 1, fr, p < 1 ? '#30323B' : '#2C2E36', 1.5);
    var fs = lerp(30, 20, p), ty = fy + fh / 2 + fs * 0.36, tx = fx + lerp(40, 54, p);
    sparkle(g, fx + lerp(0, 28, p), fy + fh / 2, lerp(0.01, 8, p), lg, 0.2);
    if (st.typed) {
      var tw = T(g, st.typed, tx, ty, F(400, fs, MONO), '#E6E8EE');
      if (st.caret) { g.fillStyle = '#E6E8EE'; g.fillRect(tx + tw + 4, ty - fs * 0.86, 2.5, fs * 1.08); }
    } else {
      T(g, 'Describe an interface', tx, ty, F(400, fs, MONO), '#4E525C');
      if (st.caret) { g.fillStyle = '#C9CCD3'; g.fillRect(tx - 6, ty - fs * 0.86, 2.5, fs * 1.08); }
    }
    if (p < 1) {   // send button
      g.globalAlpha = 1 - p;
      var bx = fx + fw - 56, by = fy + fh / 2;
      circle(g, bx, by, 30, st.sendLit ? aiGradient(g, bx - 30, by - 30, bx + 30, by + 30) : '#2A2C34');
      g.save(); g.translate(bx, by); g.rotate(-Math.PI / 2); arrow(g, -11, 0, 22, st.sendLit ? '#FFFFFF' : '#5C606B', 3); g.restore();
      g.globalAlpha = 1;
    }
    // status
    if (st.status === 1) {
      var sh = st.shimmer || 0;
      var gx = 1480 + ((sh * 1.6) % 1) * 320;
      var gr = g.createLinearGradient(gx - 160, 0, gx + 160, 0);
      gr.addColorStop(0, '#4A4E5A'); gr.addColorStop(0.5, '#E9E4FF'); gr.addColorStop(1, '#4A4E5A');
      sparkle(g, 1494, 48, 9, lg, 0.2);
      T(g, 'Generating…', 1512, 55, F(400, 19, MONO), gr);
    } else if (st.status === 2) {
      circle(g, 1458, 48, 5, '#43D17A');
      T(g, 'Generated in 0.8s', 1472, 55, F(400, 18, MONO), '#878B95');
    }
    if (st.regen > 0) {
      g.globalAlpha = st.regen;
      fillRR(g, 1690, 26, 190, 44, 22, st.pressed ? '#2C2E38' : '#1B1C22');
      strokeRR(g, 1690.5, 26.5, 189, 43, 22, st.pressed ? '#6E64FF' : '#3A3D47', 1.5);
      refreshIcon(g, 1718, 48, 8, '#C9CCD3', 2);
      T(g, 'Regenerate', 1736, 55, F(400, 18, INTER), '#C9CCD3');
      g.globalAlpha = 1;
    }
  }

  /** the generated page inside the tool canvas. pr(name) → 0..1 component progress */
  function drawDefaultPage(g, pr, label) {
    var lab = label || 'Submit';
    comp(g, pr('page'), 0, function () {
      g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
      fillRR(g, 96, 136, 1728, 796, 18, '#F4F5F7'); g.restore();
    });
    comp(g, pr('head'), 26, function () {
      T(g, 'Cart', 176, 208, F(400, 18, INTER), '#8B90A0');
      T(g, '/', 226, 208, F(400, 18, INTER), '#B8BCC6');
      T(g, 'Shipping', 246, 208, F(400, 18, INTER), '#8B90A0');
      T(g, '/', 334, 208, F(400, 18, INTER), '#B8BCC6');
      T(g, 'Payment', 354, 208, F(600, 18, INTER), '#2B2F3A');
      T(g, 'Checkout', 174, 284, F(600, 54, INTER), '#14161C');
    });
    comp(g, pr('form'), 30, function () {
      T(g, 'Contact', 176, 356, F(600, 20, INTER), '#2B2F3A');
      fillRR(g, 176, 372, 824, 64, 10, '#FFFFFF'); strokeRR(g, 176.5, 372.5, 823, 63, 10, '#D7DAE2', 1.5);
      T(g, 'you@example.com', 200, 412, F(400, 22, INTER), '#9AA0AC');
      T(g, 'Payment', 176, 484, F(600, 20, INTER), '#2B2F3A');
      fillRR(g, 176, 500, 824, 64, 10, '#FFFFFF'); strokeRR(g, 176.5, 500.5, 823, 63, 10, '#D7DAE2', 1.5);
      T(g, 'Card number', 200, 540, F(400, 22, INTER), '#9AA0AC');
      fillRR(g, 900, 520, 38, 24, 4, '#E3E6EC'); fillRR(g, 944, 520, 38, 24, 4, '#E3E6EC');
      fillRR(g, 176, 580, 404, 64, 10, '#FFFFFF'); strokeRR(g, 176.5, 580.5, 403, 63, 10, '#D7DAE2', 1.5);
      T(g, 'MM / YY', 200, 620, F(400, 22, INTER), '#9AA0AC');
      fillRR(g, 596, 580, 404, 64, 10, '#FFFFFF'); strokeRR(g, 596.5, 580.5, 403, 63, 10, '#D7DAE2', 1.5);
      T(g, 'CVC', 620, 620, F(400, 22, INTER), '#9AA0AC');
      strokeRR(g, 177, 683, 22, 22, 5, '#B9BEC9', 1.5);
      T(g, 'Save my details for next time', 214, 701, F(400, 20, INTER), '#4A4F5C');
      lockIcon(g, 176, 840, 18, '#A2A7B2');
      T(g, 'Payments are encrypted end to end', 204, 856, F(400, 18, INTER), '#9AA0AC');
    });
    comp(g, pr('card'), 34, function () {
      g.save(); g.shadowColor = 'rgba(17,24,39,0.10)'; g.shadowBlur = 34; g.shadowOffsetY = 10;
      fillRR(g, 1096, 192, 648, 684, 18, '#FFFFFF'); g.restore();
      T(g, 'Order summary', 1136, 250, F(600, 26, INTER), '#14161C');
    });
    comp(g, pr('items'), 24, function () {
      CART.items.forEach(function (it, i) {
        var y = 286 + i * 100;
        fillRR(g, 1136, y, 72, 72, 12, i ? '#D3D7DB' : '#E9E2D6');
        T(g, it.n, 1228, y + 32, F(600, 22, INTER), '#1B1E26');
        T(g, it.d, 1228, y + 60, F(400, 18, INTER), '#8B90A0');
        T(g, money(it.p), 1704, y + 32, F(600, 22, INTER), '#1B1E26', 'right');
      });
    });
    comp(g, pr('totals'), 20, function () {
      line(g, 1136, 496.5, 1704, 496.5, '#EBEDF1', 1.5);
      T(g, 'Subtotal', 1136, 540, F(400, 20, INTER), '#5B6070'); T(g, money(CART.sub), 1704, 540, F(400, 20, INTER), '#5B6070', 'right');
      T(g, 'Shipping', 1136, 578, F(400, 20, INTER), '#5B6070'); T(g, money(CART.ship), 1704, 578, F(400, 20, INTER), '#5B6070', 'right');
      line(g, 1136, 604.5, 1704, 604.5, '#EBEDF1', 1.5);
      T(g, 'Total', 1136, 652, F(600, 26, INTER), '#14161C'); T(g, money(CART.total), 1704, 652, F(600, 28, INTER), '#14161C', 'right');
      strokeRR(g, 1137, 683, 22, 22, 5, '#B9BEC9', 1.5);
      T(g, 'Add protection plan', 1172, 701, F(400, 20, INTER), '#4A4F5C'); T(g, '+$4.99', 1704, 701, F(400, 20, INTER), '#8B90A0', 'right');
    });
    comp(g, pr('button'), 18, function () {
      var bg = g.createLinearGradient(1136, 0, 1704, 0); bg.addColorStop(0, '#6457F5'); bg.addColorStop(1, '#4F63F2');
      fillRR(g, 1136, 744, 568, 80, 12, bg);
      T(g, lab, 1420, 795, F(600, 26, INTER), '#FFFFFF', 'center');
    });
  }
  var TOOL_DONE = { typed: 'Design a checkout screen.', pill: 1, caret: false, status: 2, regen: 1 };
  function v0(g) { drawTool(g, TOOL_DONE); drawDefaultPage(g, ALL); }

  /* ── 4. TWELVE REGENERATIONS: the same cart, twelve independently art-directed visual languages ─────────
   * Same data (2 items, $48.00), different layout, hierarchy, components, type and graphic grammar.
   * None of them uses vermilion: that colour is reserved for the designer's decision. */

  // 1 · SWISS — asymmetric 12-column grid, giant grotesk, numbers as the hierarchy, black only
  function v1(g) {
    g.fillStyle = '#F2F1EC'; g.fillRect(-2000, -2000, 6000, 6000);
    var col = 1920 / 12;
    for (var i = 1; i < 12; i++) line(g, i * col + 0.5, 0, i * col + 0.5, 1080, 'rgba(0,0,0,0.07)', 1);
    g.fillStyle = '#0A0A0A'; g.fillRect(64, 92, 1792, 8);
    T(g, 'Order 0482', 64, 72, F(600, 22, INTER), '#0A0A0A');
    T(g, '2 items', col * 3 + 8, 72, F(400, 22, INTER), '#0A0A0A');
    T(g, 'Payment step 3 / 3', col * 7 + 8, 72, F(400, 22, INTER), '#0A0A0A');
    T(g, 'Check—', 52, 330, F(800, 224, INTER), '#0A0A0A', 'left', -10);
    T(g, 'out.', 52, 530, F(800, 224, INTER), '#0A0A0A', 'left', -10);
    // left foot: fields as ruled lines
    var fy = [700, 800, 900], fl = ['Email', 'Card number', 'Expiry / CVC'];
    for (i = 0; i < 3; i++) {
      T(g, String(i + 1).padStart(2, '0'), 64, fy[i], F(600, 20, INTER), '#0A0A0A');
      T(g, fl[i], col + 8, fy[i], F(400, 30, INTER), '#0A0A0A');
      line(g, col + 8, fy[i] + 22, col * 6 - 24, fy[i] + 22, '#0A0A0A', 2);
    }
    // right: the table
    var x0 = col * 7 + 8, x1 = 1856;
    T(g, 'Item', x0, 204, F(600, 20, INTER), '#0A0A0A'); T(g, 'Price', x1, 204, F(600, 20, INTER), '#0A0A0A', 'right');
    line(g, x0, 222, x1, 222, '#0A0A0A', 2);
    CART.items.forEach(function (it, k) {
      var y = 300 + k * 104;
      T(g, '0' + (k + 1), x0, y, F(800, 30, INTER), '#0A0A0A');
      T(g, it.n, x0 + 92, y, F(400, 38, INTER), '#0A0A0A');
      T(g, it.d, x0 + 92, y + 36, F(400, 20, INTER), '#5A5A5A');
      T(g, it.p.toFixed(2), x1, y, F(600, 38, INTER), '#0A0A0A', 'right');
      line(g, x0, y + 58, x1, y + 58, 'rgba(0,0,0,0.25)', 1);
    });
    T(g, 'Shipping', x0 + 92, 520, F(400, 30, INTER), '#0A0A0A'); T(g, '6.00', x1, 520, F(600, 30, INTER), '#0A0A0A', 'right');
    line(g, x0, 548, x1, 548, '#0A0A0A', 2);
    T(g, 'Total USD', x0, 600, F(600, 20, INTER), '#0A0A0A');
    T(g, '48.00', x1, 790, F(800, 196, INTER), '#0A0A0A', 'right', -8);
    g.fillStyle = '#0A0A0A'; g.fillRect(x0, 880, x1 - x0, 92);
    T(g, 'Place order', x0 + 36, 939, F(600, 34, INTER), '#F2F1EC');
    arrow(g, x1 - 92, 926, 54, '#F2F1EC', 4);
  }

  // 2 · BRUTALIST — raw web: default face, heavy borders, marquee, mismatched sizes, hard shadow, yellow
  function v2(g) {
    g.fillStyle = '#E9E9E9'; g.fillRect(-2000, -2000, 6000, 6000);
    g.fillStyle = '#000000'; g.fillRect(-2000, 0, 6000, 64);
    var s = 'FREE SHIPPING OVER $40   //   NO REFUNDS ON VIBES   //   ', x = -120;
    while (x < 2100) { x += T(g, s, x, 44, F(700, 28, ARIMO), '#FFE600') + 8; }
    g.save(); g.translate(70, 120); g.rotate(-0.025);
    g.fillStyle = '#FFE600'; g.fillRect(0, 0, 1230, 210);
    g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeRect(0, 0, 1230, 210);
    T(g, 'CHECKOUT!!!', 26, 178, F(700, 176, ARIMO), '#000000');
    g.restore();
    T(g, 'step 3 of 3 (almost)', 1360, 160, F(400, 30, ARIMO), '#000');
    T(g, 'edit cart', 1360, 210, F(400, 30, ARIMO), '#0000EE'); line(g, 1360, 216, 1484, 216, '#0000EE', 2);
    // table with full borders
    var tx = 70, ty = 390, cw = [620, 200, 260];
    g.lineWidth = 6; g.strokeStyle = '#000';
    var rows = [['ITEM', 'QTY', 'PRICE'], ['canvas tote', '1', '$28.00'], ['ceramic mug', '1', '$14.00'], ['shipping', '-', '$6.00']];
    rows.forEach(function (r, k) {
      var cx = tx;
      for (var c = 0; c < 3; c++) {
        if (k === 0) { g.fillStyle = '#000'; g.fillRect(cx, ty + k * 84, cw[c], 84); }
        g.strokeRect(cx, ty + k * 84, cw[c], 84);
        T(g, r[c], cx + 22, ty + k * 84 + 56, F(k === 0 ? 700 : 400, k === 0 ? 30 : 36, ARIMO), k === 0 ? '#FFF' : '#000');
        cx += cw[c];
      }
    });
    T(g, 'TOTAL = $48.00', 70, 820, F(700, 92, ARIMO), '#000');
    // inputs on the right, misaligned
    g.fillStyle = '#FFF'; g.fillRect(1250, 420, 600, 96); g.strokeRect(1250, 420, 600, 96);
    T(g, 'EMAIL:', 1272, 482, F(700, 30, ARIMO), '#000');
    g.fillRect(1290, 548, 560, 96); g.strokeRect(1290, 548, 560, 96);
    T(g, 'CARD #', 1312, 610, F(700, 30, ARIMO), '#000');
    T(g, '* required. obviously.', 1250, 690, F(400, 24, ARIMO), '#000');
    // button with hard shadow, slightly rotated
    g.save(); g.translate(1170, 790); g.rotate(0.02);
    g.fillStyle = '#000'; g.fillRect(16, 16, 640, 140);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 640, 140); g.lineWidth = 8; g.strokeRect(0, 0, 640, 140);
    T(g, 'SUBMIT ORDER', 320, 94, F(700, 58, ARIMO), '#000', 'center');
    g.restore();
  }

  // 3 · GLASS — aurora field, one frosted card, light weights, gradient pill, floating chips
  function v3(g) {
    g.fillStyle = '#090D1C'; g.fillRect(-2000, -2000, 6000, 6000);
    function blob(x, y, r, c) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(9,13,28,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    blob(420, 300, 620, 'rgba(34,211,238,0.55)'); blob(1500, 260, 680, 'rgba(139,92,246,0.6)');
    blob(1220, 900, 600, 'rgba(20,184,166,0.45)'); blob(300, 980, 520, 'rgba(59,130,246,0.5)');
    // side chips
    function chip(x, y, w, s) {
      fillRR(g, x, y, w, 64, 32, 'rgba(255,255,255,0.10)'); strokeRR(g, x + 0.5, y + 0.5, w - 1, 63, 32, 'rgba(255,255,255,0.32)', 1.5);
      T(g, s, x + w / 2, y + 41, F(400, 22, INTER), 'rgba(255,255,255,0.9)', 'center');
    }
    chip(150, 360, 270, 'Secure checkout'); chip(1500, 640, 280, 'Arrives Thursday'); chip(230, 720, 200, '2 items');
    // the card
    g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 60; g.shadowOffsetY = 20;
    fillRR(g, 560, 120, 800, 840, 44, 'rgba(255,255,255,0.11)'); g.restore();
    var hl = g.createLinearGradient(560, 120, 1360, 960); hl.addColorStop(0, 'rgba(255,255,255,0.65)'); hl.addColorStop(0.5, 'rgba(255,255,255,0.12)'); hl.addColorStop(1, 'rgba(255,255,255,0.4)');
    strokeRR(g, 561, 121, 798, 838, 44, hl, 2);
    T(g, 'Checkout', 640, 230, F(300, 64, INTER), '#FFFFFF');
    T(g, 'Review and confirm', 642, 272, F(400, 22, INTER), 'rgba(255,255,255,0.6)');
    CART.items.forEach(function (it, k) {
      var y = 330 + k * 112;
      var sg = g.createRadialGradient(676, y + 30, 4, 690, y + 44, 48);
      sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(0.35, k ? '#A5B4FC' : '#67E8F9'); sg.addColorStop(1, k ? 'rgba(99,102,241,0.15)' : 'rgba(6,182,212,0.15)');
      circle(g, 690, y + 44, 44, sg);
      T(g, it.n, 760, y + 40, F(400, 28, INTER), '#FFFFFF');
      T(g, it.d, 760, y + 72, F(300, 20, INTER), 'rgba(255,255,255,0.6)');
      T(g, money(it.p), 1280, y + 40, F(300, 28, INTER), '#FFFFFF', 'right');
    });
    line(g, 640, 572, 1280, 572, 'rgba(255,255,255,0.22)', 1.5);
    fillRR(g, 640, 600, 640, 64, 32, 'rgba(255,255,255,0.08)');
    fillRR(g, 646, 606, 316, 52, 26, 'rgba(255,255,255,0.22)');
    T(g, 'Card', 804, 640, F(400, 22, INTER), '#FFFFFF', 'center'); T(g, 'Wallet', 1118, 640, F(400, 22, INTER), 'rgba(255,255,255,0.65)', 'center');
    T(g, 'Total', 640, 740, F(400, 22, INTER), 'rgba(255,255,255,0.6)');
    T(g, money(CART.total), 1280, 762, F(300, 84, INTER), '#FFFFFF', 'right');
    var bg = g.createLinearGradient(640, 0, 1280, 0); bg.addColorStop(0, '#22D3EE'); bg.addColorStop(1, '#8B5CF6');
    g.save(); g.shadowColor = 'rgba(139,92,246,0.7)'; g.shadowBlur = 40; fillRR(g, 640, 820, 640, 84, 42, bg); g.restore();
    T(g, 'Continue', 960, 874, F(600, 28, INTER), '#FFFFFF', 'center');
  }

  // 4 · TERMINAL — a console session: ASCII frame, dotted leaders, phosphor glow, scanlines
  function v4(g) {
    g.fillStyle = '#040705'; g.fillRect(-2000, -2000, 6000, 6000);
    var G = '#3BFF7E', D = '#1E8F4A';
    g.save(); g.shadowColor = 'rgba(59,255,126,0.65)'; g.shadowBlur = 14;
    var f = F(400, 30, MONO), y = 120, lh = 46;
    function L(s, c) { T(g, s, 120, y, f, c || G); y += lh; }
    L('checkout v2.1 — tty1', D); L('');
    L('$ cart --checkout --user mira');
    L('> resolving cart ................... ok', D);
    L('> pricing .......................... ok', D);
    L('+--------------------------------------------+');
    L('| ITEM                  QTY          PRICE   |');
    L('| canvas_tote             1         $28.00   |');
    L('| ceramic_mug             1         $14.00   |');
    L('| shipping                           $6.00   |');
    L('+--------------------------------------------+');
    L('| TOTAL                              $48.00   |');
    L('+--------------------------------------------+');
    L('');
    L('email ...... mira@studio.io');
    L('card ....... **** **** **** 4242');
    y += 10;
    fillRR(g, 112, y - 36, 236, 52, 2, G); T(g, '[ CONFIRM ]', 126, y, f, '#040705');
    T(g, '[ cancel ]', 392, y, f, D);
    g.fillStyle = G; g.fillRect(640, y - 32, 18, 36);
    // right column: a receipt in ASCII
    var rx = 1300, ry = 300;
    ['  RECEIPT PREVIEW', '  ---------------', '  2 items', '  subtotal  42.00', '  shipping   6.00', '  ---------------', '  total     48.00', '', '  thank you :)'].forEach(function (s, k) { T(g, s, rx, ry + k * 46, f, k === 6 ? G : D); });
    g.restore();
    for (var sy = 0; sy < 1080; sy += 4) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-2000, sy, 6000, 1.6); }
    var vg = g.createRadialGradient(960, 540, 300, 960, 540, 1150); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.75)');
    g.fillStyle = vg; g.fillRect(-2000, -2000, 6000, 6000);
  }

  // 5 · EDITORIAL — a magazine spread: masthead, mixed serif display, three columns, leaders, text-link CTA
  function v5(g, paper) {
    g.fillStyle = '#F3EDE2'; g.fillRect(-2000, -2000, 6000, 6000);
    if (paper) { g.globalAlpha = 0.5; g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(0, 0, 1920, 1080); g.globalAlpha = 1; }
    var ink = '#1C1A17', gr = '#2F4A3A';
    line(g, 96, 84, 1824, 84, ink, 1.5); line(g, 96, 132, 1824, 132, ink, 1.5);
    T(g, 'THE CHECKOUT', 96, 117, F(600, 22, FRA), ink, 'left', 6);
    T(g, 'Issue No. 48 — Spring', 1824, 117, F(400, 22, FRA, true), ink, 'right');
    T(g, 'Your order,', 92, 330, F(300, 168, FRA, true), ink);
    T(g, 'considered.', 92, 500, F(900, 168, FRA), ink, 'left', -3);
    line(g, 96, 560, 1824, 560, ink, 1);
    // col 1: drop cap prose
    T(g, 'T', 96, 690, F(900, 120, FRA), gr);
    var prose = ['wo objects, chosen slowly: a tote', 'that will outlive its fashion and', 'a mug glazed the colour of rain.', 'They leave the shop on Thursday', 'and arrive, we promise, unhurried.'];
    prose.forEach(function (s, k) { T(g, s, k < 2 ? 184 : 96, 616 + k * 40, F(400, 26, FRA), ink); });
    // col 2: items with leaders
    var cx = 760;
    T(g, 'THE LIST', cx, 606, F(600, 18, INTER), ink, 'left', 3);
    CART.items.concat([{ n: 'Delivery', p: CART.ship }]).forEach(function (it, k) {
      var y = 660 + k * 56;
      var w = T(g, it.n, cx, y, F(400, 30, FRA), ink);
      g.fillStyle = ink; for (var d = cx + w + 12; d < cx + 470; d += 12) g.fillRect(d, y - 6, 2.5, 2.5);
      T(g, '$' + it.p, cx + 540, y, F(400, 30, FRA), ink, 'right');
    });
    // col 3: the pull-quote total
    T(g, 'IN ALL', 1400, 606, F(600, 18, INTER), ink, 'left', 3);
    T(g, '$48', 1392, 780, F(300, 190, FRA), ink);
    T(g, 'Complete purchase', 1400, 880, F(400, 40, FRA, true), gr);
    line(g, 1400, 892, 1720, 892, gr, 2);
    arrow(g, 1736, 868, 48, gr, 2.5);
    T(g, '48', 1824, 1020, F(400, 20, FRA), ink, 'right');
  }

  // 6 · NEUMORPHIC — one extruded device, inset wells, steppers, toggle, everything the same gray-blue
  function v6(g) {
    var B = '#E4E7EC', D = '#B9C0CB', Lc = '#FFFFFF', tx = '#5A6170';
    g.fillStyle = B; g.fillRect(-2000, -2000, 6000, 6000);
    function puff(x, y, w, h, r, inset) {
      if (!inset) {
        g.save(); g.shadowColor = D; g.shadowBlur = 40; g.shadowOffsetX = 18; g.shadowOffsetY = 18; fillRR(g, x, y, w, h, r, B); g.restore();
        g.save(); g.shadowColor = Lc; g.shadowBlur = 40; g.shadowOffsetX = -16; g.shadowOffsetY = -16; fillRR(g, x, y, w, h, r, B); g.restore();
      } else {
        fillRR(g, x, y, w, h, r, '#DADEE5');
        g.save(); rr(g, x, y, w, h, r); g.clip();
        g.shadowColor = D; g.shadowBlur = 18; g.shadowOffsetX = 8; g.shadowOffsetY = 8; g.lineWidth = 16; g.strokeStyle = '#DADEE5';
        rr(g, x - 8, y - 8, w + 16, h + 16, r + 8); g.stroke(); g.restore();
      }
    }
    puff(600, 90, 720, 900, 56);
    puff(660, 150, 84, 84, 42); arrow(g, 724, 192, 26, tx, 3, Math.PI);
    T(g, 'Checkout', 960, 206, F(600, 44, INTER), tx, 'center');
    CART.items.forEach(function (it, k) {
      var y = 290 + k * 150;
      puff(668, y, 584, 118, 30, true);
      puff(694, y + 20, 78, 78, 22);
      T(g, it.n, 800, y + 54, F(600, 26, INTER), tx);
      T(g, money(it.p), 800, y + 88, F(400, 22, INTER), '#8A92A1');
      puff(1080, y + 34, 50, 50, 25); T(g, '−', 1105, y + 69, F(400, 30, INTER), tx, 'center');
      T(g, '1', 1158, y + 69, F(600, 26, INTER), tx, 'center');
      puff(1186, y + 34, 50, 50, 25); T(g, '+', 1211, y + 69, F(400, 30, INTER), tx, 'center');
    });
    T(g, 'Express delivery', 690, 640, F(400, 24, INTER), tx);
    puff(1130, 608, 120, 50, 25, true); puff(1196, 612, 42, 42, 21);
    T(g, 'Total', 690, 740, F(400, 24, INTER), '#8A92A1');
    T(g, money(CART.total), 1236, 748, F(600, 56, INTER), tx, 'right');
    puff(668, 810, 584, 104, 52);
    T(g, 'Pay now', 960, 874, F(600, 30, INTER), tx, 'center');
    // floating controls for composition
    puff(300, 420, 120, 120, 60); lockIcon(g, 340, 456, 40, '#8A92A1');
    puff(1500, 300, 140, 140, 70); fillRR(g, 1534, 350, 72, 46, 8, '#C9CED7');
    puff(1520, 720, 100, 100, 50); check(g, 1552, 752, 36, '#8A92A1', 4);
  }

  // 7 · Y2K CHROME — lilac haze, sparkles, orbit lines, chrome lettering, glossy capsules
  function v7(g) {
    var bg = g.createLinearGradient(0, 0, 1920, 1080); bg.addColorStop(0, '#CFC8FF'); bg.addColorStop(0.55, '#F2D9FF'); bg.addColorStop(1, '#BFE7FF');
    g.fillStyle = '#D9D2FF'; g.fillRect(-2000, -2000, 6000, 6000); g.fillStyle = bg; g.fillRect(0, 0, 1920, 1080);
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(960, 560, 900, 230, -0.12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(960, 560, 760, 330, 0.2, 0, Math.PI * 2); g.stroke();
    var r = rng(77);
    for (var i = 0; i < 26; i++) sparkle(g, r() * 1920, r() * 1080, 8 + r() * 26, 'rgba(255,255,255,' + (0.55 + r() * 0.45) + ')', 0.16);
    // chrome title (oblique by skew; no italic face needed)
    g.save(); g.translate(960, 300); g.transform(1, 0, -0.22, 1, 0, 0);
    var ch = g.createLinearGradient(0, -150, 0, 30);
    ch.addColorStop(0, '#FFFFFF'); ch.addColorStop(0.42, '#9AA3B8'); ch.addColorStop(0.5, '#4E566C'); ch.addColorStop(0.58, '#F4F7FF'); ch.addColorStop(1, '#8A93AA');
    g.font = F(800, 190, INTER); g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#3B3F5C'; g.lineJoin = 'round'; g.strokeText('CHECKOUT', 0, 0);
    g.fillStyle = ch; g.fillText('CHECKOUT', 0, 0); g.lineJoin = 'miter';
    g.restore();
    sparkle(g, 1590, 150, 44, '#FFFFFF', 0.14); sparkle(g, 330, 320, 30, '#FFFFFF', 0.14);
    function capsule(x, y, w, h, top, bot) {
      var gg = g.createLinearGradient(0, y, 0, y + h); gg.addColorStop(0, top); gg.addColorStop(1, bot);
      g.save(); g.shadowColor = 'rgba(70,60,140,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 10; fillRR(g, x, y, w, h, h / 2, gg); g.restore();
      strokeRR(g, x + 1, y + 1, w - 2, h - 2, h / 2, 'rgba(255,255,255,0.9)', 2);
      fillRR(g, x + h * 0.3, y + h * 0.12, w - h * 0.6, h * 0.3, h * 0.15, 'rgba(255,255,255,0.55)');
    }
    CART.items.forEach(function (it, k) {
      var y = 450 + k * 132;
      capsule(420, y, 1080, 104, '#FFFFFF', '#D8D2FF');
      g.save(); g.translate(500, y + 52); g.rotate(Math.PI / 4); var gem = g.createLinearGradient(-30, -30, 30, 30); gem.addColorStop(0, '#E9D5FF'); gem.addColorStop(1, '#7C6CF2'); g.fillStyle = gem; g.fillRect(-28, -28, 56, 56); g.restore();
      T(g, it.n.toUpperCase(), 570, y + 64, F(800, 34, INTER), '#3B3F5C', 'left', 2);
      T(g, money(it.p), 1440, y + 64, F(800, 34, INTER), '#3B3F5C', 'right');
    });
    T(g, 'TOTAL ' + money(CART.total), 960, 800, F(800, 52, INTER), '#3B3F5C', 'center', 3);
    capsule(690, 850, 540, 120, '#B9F3FF', '#7C6CF2');
    T(g, 'BUY NOW', 930, 928, F(800, 46, INTER), '#FFFFFF', 'center', 4);
    sparkle(g, 1112, 908, 18, '#FFFFFF', 0.16);
  }

  // 8 · PIXEL — 8-bit RPG: pixel lettering, sprites, a dialogue box, a step meter
  var PX = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01111100001000010000100001000001111',
    D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', G: '01111100001000010011100011000101111',
    H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111', K: '10001100101010011000101001001010001',
    L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001',
    O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', R: '11110100011000111110101001001010001',
    S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
    W: '10001100011000110101101011101110001', Y: '10001100010101000100001000010000100', '0': '01110100111010111001100011000101110',
    '1': '00100011000010000100001000010001110', '2': '01110100010000100110010001000011111', '3': '11110000010000101110000010000111110',
    '4': '00010001100101010010111110001000010', '8': '01110100011000101110100011000101110', '$': '00100011111010001110001011111000100',
    '.': '00000000000000000000000000110001100', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000',
    '!': '00100001000010000100001000000000100', ' ': '00000000000000000000000000000000000', '-': '00000000000000011111000000000000000',
  };
  function pixText(g, s, x, y, px, c) {
    g.fillStyle = c;
    for (var i = 0; i < s.length; i++) {
      var m = PX[s[i]] || PX[' '];
      for (var k = 0; k < 35; k++) if (m[k] === '1') g.fillRect(x + (i * 6 + (k % 5)) * px, y + Math.floor(k / 5) * px, px, px);
    }
    return s.length * 6 * px;
  }
  function sprite(g, rows, x, y, px, pal) {
    rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) { var c = pal[row[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i * px, y + j * px, px, px); } } });
  }
  function v8(g) {
    var bgc = '#1A1C2C', white = '#F4F4F4', lime = '#A7F070', cyan = '#41A6F6', ice = '#73EFF7', yel = '#FFCD75', blu = '#3B5DC9', gray = '#566C86';
    g.fillStyle = bgc; g.fillRect(-2000, -2000, 6000, 6000);
    for (var y = 0; y < 1080; y += 16) for (var x = (y / 16) % 2 ? 8 : 0; x < 1920; x += 48) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(x, y, 8, 8); }
    pixText(g, 'CHECKOUT', 120, 96, 16, blu); pixText(g, 'CHECKOUT', 112, 88, 16, ice);
    // step meter
    pixText(g, 'STEP 3/3', 1320, 104, 6, white);
    g.fillStyle = white; g.fillRect(1320, 160, 480, 40); g.fillStyle = bgc; g.fillRect(1328, 168, 464, 24);
    g.fillStyle = lime; g.fillRect(1332, 172, 456, 16);
    // sprites: tote and mug
    var tote = ['..XXXX..', '.X....X.', '.X....X.', 'YYYYYYYY', 'YwYYYYYY', 'YYYYYYYY', 'YYYYYYwY', 'YYYYYYYY'];
    var mug = ['........', '.CCCCC..', '.CwCCCCC', '.CCCCC.C', '.CCCCC.C', '.CCCCCCC', '.CCCCC..', '..CCC...'];
    var pal = { X: white, Y: yel, w: white, C: cyan };
    [tote, mug].forEach(function (sp, k) {
      var yy = 340 + k * 170;
      g.fillStyle = '#29366F'; g.fillRect(120, yy - 16, 1100, 136);
      sprite(g, sp, 152, yy, 13, pal);
      pixText(g, k ? 'MUG' : 'TOTE', 300, yy + 12, 8, white);
      pixText(g, k ? '$14.00' : '$28.00', 300, yy + 76, 5, gray);
      pixText(g, 'X1', 1080, yy + 30, 8, lime);
    });
    // coins
    for (var i = 0; i < 4; i++) { g.fillStyle = yel; g.fillRect(1440 + i * 70, 420, 40, 40); g.fillStyle = '#C78F3A'; g.fillRect(1452 + i * 70, 428, 16, 24); }
    pixText(g, '+6 SHIP', 1440, 500, 6, white);
    // dialogue box
    g.fillStyle = white; g.fillRect(112, 720, 1696, 280); g.fillStyle = bgc; g.fillRect(124, 732, 1672, 256);
    g.fillStyle = white; g.fillRect(136, 744, 1648, 4); g.fillRect(136, 972, 1648, 4);
    pixText(g, 'TOTAL: $48.00', 180, 800, 12, white);
    pixText(g, 'PAY WITH CARD?', 180, 920, 6, gray);
    g.fillStyle = lime; g.beginPath(); g.moveTo(1380, 800); g.lineTo(1420, 840); g.lineTo(1380, 880); g.fill();
    pixText(g, 'BUY', 1452, 800, 12, lime);
  }

  // 9 · BLUEPRINT — the screen as a technical drawing: grid, outlines, dimensions, callouts, title block
  function v9(g) {
    var bg = '#0E2F57', lc = '#CFE3FF', dim = 'rgba(207,227,255,0.7)';
    g.fillStyle = bg; g.fillRect(-2000, -2000, 6000, 6000);
    for (var x = -480; x < 2400; x += 24) line(g, x + 0.5, -400, x + 0.5, 1480, x % 120 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)', 1);
    for (var y = -400; y < 1480; y += 24) line(g, -480, y + 0.5, 2400, y + 0.5, y % 120 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)', 1);
    g.setLineDash([]);
    function box(x0, y0, w, h, dash) { g.setLineDash(dash ? [10, 8] : []); g.strokeStyle = lc; g.lineWidth = 2; g.strokeRect(x0, y0, w, h); g.setLineDash([]); }
    function dimH(x0, x1, yy, s) { line(g, x0, yy, x1, yy, dim, 1.5); line(g, x0, yy - 10, x0, yy + 10, dim, 1.5); line(g, x1, yy - 10, x1, yy + 10, dim, 1.5); arrow(g, (x0 + x1) / 2, yy, (x1 - x0) / 2 - 2, dim, 1.5); arrow(g, (x0 + x1) / 2, yy, (x1 - x0) / 2 - 2, dim, 1.5, Math.PI); fillRR(g, (x0 + x1) / 2 - 34, yy - 14, 68, 28, 2, bg); T(g, s, (x0 + x1) / 2, yy + 7, F(400, 18, MONO), lc, 'center'); }
    function call(x0, y0, x1, y1, s) { line(g, x0, y0, x1, y1, dim, 1.5); circle(g, x0, y0, 4, lc); T(g, s, x1 + 10, y1 + 6, F(400, 20, MONO), lc); }
    box(160, 120, 1200, 760);                       // frame
    box(200, 160, 520, 60, true); call(720, 190, 780, 150, 'H1 / "Checkout" 54/600');
    box(200, 270, 520, 64); box(200, 360, 520, 64); box(200, 450, 250, 64); box(470, 450, 250, 64);
    call(720, 302, 790, 282, 'INPUT/EMAIL  h=64  r=10');
    call(720, 392, 790, 372, 'INPUT/CARD');
    box(800, 420, 520, 420);                        // summary card
    box(830, 450, 72, 72); box(830, 550, 72, 72); call(902, 486, 960, 466, 'THUMB 72');
    line(g, 830, 650, 1290, 650, lc, 1.5); line(g, 830, 700, 1290, 700, lc, 1.5);
    box(830, 740, 460, 76); T(g, "'Proceed'", 1060, 788, F(400, 22, MONO), lc, 'center');
    call(1290, 778, 1400, 830, 'BTN/PRIMARY  w=fill  h=76');
    dimH(160, 1360, 940, '1200'); dimH(800, 1320, 400, '520');
    line(g, 128, 120, 128, 880, dim, 1.5); fillRR(g, 112, 480, 32, 60, 2, bg); T(g, '760', 128, 520, F(400, 18, MONO), lc, 'center');
    // title block
    g.strokeStyle = lc; g.lineWidth = 2; g.strokeRect(1440, 700, 400, 300);
    [['PROJECT', 'CHECKOUT'], ['DWG NO.', 'CHK-01'], ['SCALE', '1:1'], ['REV', 'C'], ['TOTAL', '$48.00']].forEach(function (r, k) {
      var yy = 700 + k * 60; if (k) line(g, 1440, yy, 1840, yy, lc, 1.5);
      T(g, r[0], 1460, yy + 38, F(400, 16, MONO), dim); T(g, r[1], 1820, yy + 40, F(500, 24, MONO), lc, 'right');
    });
    T(g, 'SHEET 3 OF 3 — PAYMENT', 1440, 680, F(500, 18, MONO), lc, 'left', 2);
  }

  // 10 · PLAYFUL — blobs, stickers with outlines and offset shadows, a speech bubble, tilted everything
  function v10(g) {
    var ink = '#2B2240';
    g.fillStyle = '#FFF1D6'; g.fillRect(-2000, -2000, 6000, 6000);
    function blob(cx, cy, r, c, seed) {
      var q = rng(seed), n = 9, pts = [];
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rr2 = r * (0.78 + q() * 0.4); pts.push([cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2]); }
      g.beginPath();
      for (i = 0; i < n; i++) { var p0 = pts[i], p1 = pts[(i + 1) % n]; var mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p0[0], p0[1], mx, my); }
      var p = pts[0], m0 = [(pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2]; g.quadraticCurveTo(pts[0][0], pts[0][1], (pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
      void m0; g.fillStyle = c; g.fill();
    }
    blob(260, 240, 300, '#FF9EC7', 3); blob(1700, 220, 260, '#A7C7FF', 5); blob(1580, 900, 340, '#8FE3C8', 9); blob(200, 960, 240, '#FFE27A', 11);
    g.save(); g.translate(150, 250); g.rotate(-0.07);
    T(g, 'Checkout time!', 0, 0, F(800, 132, INTER), ink, 'left', -2); g.restore();
    function sticker(x, y, w, h, rot, fill, fn) {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot);
      fillRR(g, -w / 2 + 12, -h / 2 + 12, w, h, 30, ink); fillRR(g, -w / 2, -h / 2, w, h, 30, fill); strokeRR(g, -w / 2, -h / 2, w, h, 30, ink, 6);
      fn(-w / 2, -h / 2); g.restore();
    }
    function face(cx, cy, r, c) { circle(g, cx, cy, r, c); g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); circle(g, cx - r * 0.3, cy - r * 0.1, r * 0.1, ink); circle(g, cx + r * 0.3, cy - r * 0.1, r * 0.1, ink); g.beginPath(); g.arc(cx, cy + r * 0.12, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    sticker(170, 360, 760, 190, -0.03, '#FFFFFF', function (x, y) { face(x + 96, y + 95, 56, '#FFE27A'); T(g, 'Canvas tote', x + 180, y + 86, F(800, 40, INTER), ink); T(g, '$28 · comfy forever', x + 180, y + 132, F(400, 26, INTER), ink); });
    sticker(240, 590, 760, 190, 0.025, '#FFFFFF', function (x, y) { face(x + 96, y + 95, 56, '#A7C7FF'); T(g, 'Ceramic mug', x + 180, y + 86, F(800, 40, INTER), ink); T(g, '$14 · for tea moods', x + 180, y + 132, F(400, 26, INTER), ink); });
    // speech bubble with total
    g.save(); g.translate(1280, 420); g.rotate(0.05);
    fillRR(g, 12, 12, 460, 220, 40, ink); fillRR(g, 0, 0, 460, 220, 40, '#FFE27A'); strokeRR(g, 0, 0, 460, 220, 40, ink, 6);
    g.beginPath(); g.moveTo(60, 216); g.lineTo(40, 290); g.lineTo(130, 216); g.fillStyle = '#FFE27A'; g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
    T(g, 'Total', 40, 76, F(600, 30, INTER), ink); T(g, '$48!', 40, 180, F(800, 104, INTER), ink);
    g.restore();
    // button blob
    g.save(); g.translate(1270, 800); g.rotate(0.06);
    fillRR(g, 14, 14, 520, 140, 70, '#FF9EC7'); fillRR(g, 0, 0, 520, 140, 70, ink);
    T(g, "Let's go!", 260, 92, F(800, 54, INTER), '#FFF1D6', 'center');
    g.restore();
    sparkle(g, 1830, 760, 30, ink, 0.2); sparkle(g, 1180, 360, 20, ink, 0.2);
  }

  // 11 · DARK LUXURY — black, champagne hairlines, tracked micro-labels, centred, line illustrations
  function v11(g) {
    var ch = '#C9B68C', tx = '#EDE6D6';
    g.fillStyle = '#0A0908'; g.fillRect(-2000, -2000, 6000, 6000);
    T(g, 'MAISON — ORDER 0482', 960, 132, F(300, 17, INTER), ch, 'center', 7);
    T(g, 'Checkout', 960, 282, F(300, 112, FRA), tx, 'center', 2);
    line(g, 900, 330, 1020, 330, ch, 1);
    // line illustrations
    g.strokeStyle = ch; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(600, 470); g.lineTo(740, 470); g.lineTo(760, 640); g.lineTo(580, 640); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(630, 470); g.bezierCurveTo(630, 400, 710, 400, 710, 470); g.stroke();
    g.beginPath(); g.moveTo(1180, 500); g.lineTo(1300, 500); g.lineTo(1290, 640); g.lineTo(1190, 640); g.closePath(); g.stroke();
    g.beginPath(); g.ellipse(1316, 568, 30, 40, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
    T(g, 'CANVAS TOTE', 670, 700, F(300, 16, INTER), ch, 'center', 5); T(g, '28', 670, 760, F(300, 40, FRA), tx, 'center');
    T(g, 'CERAMIC MUG', 1245, 700, F(300, 16, INTER), ch, 'center', 5); T(g, '14', 1245, 760, F(300, 40, FRA), tx, 'center');
    line(g, 760, 830, 1160, 830, 'rgba(201,182,140,0.4)', 1);
    T(g, 'TOTAL, DELIVERED', 960, 870, F(300, 15, INTER), ch, 'center', 6);
    T(g, '48.00', 960, 940, F(300, 52, FRA), tx, 'center');
    g.strokeStyle = ch; g.lineWidth = 1.2; g.strokeRect(830, 970, 260, 64);
    T(g, 'CONFIRM', 960, 1010, F(400, 18, INTER), ch, 'center', 8);
  }

  // 12 · MATERIAL DEFAULT — app bar, stepper, elevated card, outlined fields, full-width primary button
  function v12(g) {
    var blue = '#1A73E8', tx = '#202124', mu = '#5F6368';
    g.fillStyle = '#F1F3F4'; g.fillRect(-2000, -2000, 6000, 6000);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = blue; g.fillRect(-2000, 0, 6000, 112); g.restore();
    arrow(g, 98, 56, 34, '#FFFFFF', 4, Math.PI);
    T(g, 'Checkout', 150, 70, F(400, 40, ARIMO), '#FFFFFF');
    // stepper
    var steps = ['Cart', 'Shipping', 'Payment'];
    steps.forEach(function (s, k) {
      var x = 620 + k * 340;
      circle(g, x, 186, 22, k < 2 ? blue : '#FFFFFF');
      if (k === 2) { g.strokeStyle = blue; g.lineWidth = 3; g.beginPath(); g.arc(x, 186, 21, 0, Math.PI * 2); g.stroke(); T(g, '3', x, 195, F(700, 22, ARIMO), blue, 'center'); }
      else check(g, x - 10, 176, 20, '#FFFFFF', 3);
      T(g, s, x + 36, 195, F(k === 2 ? 700 : 400, 24, ARIMO), k === 2 ? tx : mu);
      if (k < 2) line(g, x + 150, 186, x + 300, 186, '#BDC1C6', 2);
    });
    g.save(); g.shadowColor = 'rgba(60,64,67,0.25)'; g.shadowBlur = 18; g.shadowOffsetY = 6; fillRR(g, 460, 250, 1000, 790, 8, '#FFFFFF'); g.restore();
    function field(x, y, w, lab, val) {
      strokeRR(g, x, y, w, 72, 6, '#80868B', 1.5); fillRR(g, x + 14, y - 12, W(g, lab, F(400, 18, ARIMO)) + 12, 24, 2, '#FFFFFF');
      T(g, lab, x + 20, y + 6, F(400, 18, ARIMO), mu); T(g, val, x + 20, y + 46, F(400, 24, ARIMO), tx);
    }
    field(520, 310, 880, 'Email', 'mira@studio.io');
    field(520, 418, 880, 'Card number', '4242 4242 4242 4242');
    field(520, 526, 430, 'Expiry', '12/28'); field(970, 526, 430, 'CVC', '•••');
    T(g, 'Order summary', 520, 668, F(700, 26, ARIMO), tx);
    CART.items.forEach(function (it, k) { T(g, it.n, 520, 714 + k * 40, F(400, 24, ARIMO), mu); T(g, money(it.p), 1400, 714 + k * 40, F(400, 24, ARIMO), mu, 'right'); });
    line(g, 520, 800, 1400, 800, '#E8EAED', 2);
    T(g, 'Total', 520, 846, F(700, 26, ARIMO), tx); T(g, money(CART.total), 1400, 846, F(700, 26, ARIMO), tx, 'right');
    g.save(); g.shadowColor = 'rgba(26,115,232,0.4)'; g.shadowBlur = 10; g.shadowOffsetY = 3; fillRR(g, 520, 900, 880, 84, 6, blue); g.restore();
    T(g, 'NEXT', 960, 954, F(700, 28, ARIMO), '#FFFFFF', 'center', 3);
  }

  /* ── 5. THE ONE THAT SHIPS: total first, nothing extra, a label that says what happens ───────────────── */
  var CH_BTN = { x: 1100, y: 768, w: 620, h: 100 };          // design-space rect of the button (projected in 3D)
  /** st: { label, caret, sel 0..1 (text selection), pay 0..1 (gray → vermilion) } */
  function drawChosen(g, st) {
    st = st || {};
    var ink = C.ink, mu = '#6E6A63', hair = '#DCD6CC';
    g.fillStyle = '#FAF8F4'; g.fillRect(-2000, -2000, 6000, 6000);
    T(g, 'CHECKOUT', 200, 150, F(600, 18, INTER), '#8E8B85', 'left', 3.5);
    T(g, 'Step 3 of 3', 1720, 150, F(400, 20, INTER), '#8E8B85', 'right');
    line(g, 200, 176, 1720, 176, hair, 1.5);
    T(g, 'Total', 200, 262, F(400, 28, INTER), mu);
    T(g, '$48.00', 192, 420, F(300, 168, FRA), ink, 'left', -3);
    T(g, 'Includes $6.00 shipping · Arrives Thursday', 202, 482, F(400, 27, INTER), mu);
    // items
    CART.items.forEach(function (it, k) {
      var y = 560 + k * 112;
      fillRR(g, 200, y, 84, 84, 12, k ? '#D8DADB' : '#E6DDCF');
      if (!k) { g.strokeStyle = '#B9A98F'; g.lineWidth = 3; g.beginPath(); g.moveTo(226, y + 30); g.bezierCurveTo(226, y + 10, 258, y + 10, 258, y + 30); g.stroke(); }
      else { strokeRR(g, 222, y + 26, 34, 40, 6, '#9EA2A4', 3); }
      T(g, it.n, 312, y + 38, F(600, 27, INTER), ink);
      T(g, it.d, 312, y + 72, F(400, 21, INTER), mu);
      T(g, money(it.p), 980, y + 38, F(400, 27, INTER), ink, 'right');
      line(g, 200, y + 100, 980, y + 100, hair, 1.5);
    });
    strokeRR(g, 201, 813, 24, 24, 6, '#B5AFA5', 1.8);
    T(g, 'Add protection plan?', 242, 834, F(400, 23, INTER), mu);
    T(g, '+$4.99', 980, 834, F(400, 23, INTER), mu, 'right');
    // payment
    T(g, 'Pay with card', 1100, 540, F(600, 25, INTER), ink);
    fillRR(g, 1100, 564, 620, 76, 14, '#FFFFFF'); strokeRR(g, 1100.75, 564.75, 618.5, 74.5, 14, hair, 1.5);
    T(g, '4242  4242  4242  4242', 1130, 612, F(400, 26, INTER), ink);
    fillRR(g, 1648, 588, 44, 28, 5, '#E7E2D9');
    fillRR(g, 1100, 656, 302, 76, 14, '#FFFFFF'); strokeRR(g, 1100.75, 656.75, 300.5, 74.5, 14, hair, 1.5);
    T(g, '12 / 28', 1130, 704, F(400, 26, INTER), ink);
    fillRR(g, 1418, 656, 302, 76, 14, '#FFFFFF'); strokeRR(g, 1418.75, 656.75, 300.5, 74.5, 14, hair, 1.5);
    T(g, 'CVC', 1448, 704, F(400, 26, INTER), '#A8A29A');
    var b = CH_BTN, k = clamp(st.pay || 0);
    fillRR(g, b.x, b.y, b.w, b.h, 16, E.mixHex(C.median, C.vermilion, k));
    var lab = st.label === undefined ? 'Submit' : st.label, f = F(600, 33, INTER);
    var tw = W(g, lab, f), tx = b.x + b.w / 2 - tw / 2, ty = b.y + b.h / 2 + 12;
    if (st.sel > 0 && lab) { g.globalAlpha = st.sel; fillRR(g, tx - 6, b.y + 26, tw + 12, 48, 4, 'rgba(255,255,255,0.32)'); g.globalAlpha = 1; }
    T(g, lab, tx, ty, f, '#FFFFFF');
    if (st.caret) { g.fillStyle = '#FFFFFF'; g.fillRect(tx + tw + 4, b.y + 28, 3, 44); }
    lockIcon(g, 1100, 904, 18, '#A8A29A');
    T(g, 'Secure payment · Free returns within 30 days', 1128, 920, F(400, 20, INTER), '#9A958C');
  }
  var CHOSEN_SUBMIT = { label: 'Submit', pay: 0 };
  var CHOSEN_FINAL = { label: 'Pay $48.00', pay: 1 };

  /* ── 6. REGISTRY ───────────────────────────────────────────────────────────────────────────────────── */
  var VARIANTS = [v0, v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11, v12];
  var VNAMES = ['default', 'swiss', 'brutalist', 'glass', 'terminal', 'editorial', 'neumorphic', 'y2k', 'pixel', 'blueprint', 'playful', 'luxury', 'material'];
  var MONTAGE = [1, 4, 5, 3, 2, 8, 6, 9, 10, 11, 7, 12];   // alternates light and dark; ≤ 2.4 full-frame cuts per second
  var OUTER = ['#0E0F13', '#F2F1EC', '#E9E9E9', '#090D1C', '#040705', '#F3EDE2', '#E4E7EC', '#D9D2FF', '#1A1C2C', '#0E2F57', '#FFF1D6', '#0A0908', '#F1F3F4'];

  /* ── 7. SHARED CACHES: built once, used by the 2D montage, the median, every glass sheet and the page ───
   * low[i]   : variant i at half resolution with a margin (so jittered copies always cover the frame)
   * median   : the real running mean of 52 jittered regenerations (13 variants × 4), then pulled to gray
   * atlas    : 4 × 4 tiles of 1024 × 576 for the 3D sheets: 0–12 variants · 13 chosen (Submit) · 14 chosen (Pay) · 15 median
   * hero     : 2048 × 1152 live texture of the chosen sheet (the label is retyped on it in scene 3)       */
  var MX = 240, MY = 135, LOW = 0.5;
  var CACHE = { low: [], median: null, lastFull: null, atlas: null, atlasTex: null, hero: null, heroTex: null, heroKey: '', paper: null, chosenFinal: null, outerMean: '#5d5c5a', layers: [] };
  (function () {   // the 52 layers of the average: order of arrival, jitter grows with each round
    var order = [12, 7, 11, 10, 9, 6, 8, 2, 3, 5, 4, 1, 0], q = rng(4242);
    for (var rep = 0; rep < 4; rep++) order.forEach(function (idx, k) {
      var j = rep === 0 && k === 0 ? 0 : 14 + rep * 26;
      CACHE.layers.push({ v: idx, dx: (q() * 2 - 1) * j, dy: (q() * 2 - 1) * j * 0.7, s: 1 + (q() * 2 - 1) * 0.012 * rep });
    });
  })();
  function drawLayerLow(g, L, alpha) {
    var c = CACHE.low[L.v], w = (1920 + 2 * MX) * L.s, h = (1080 + 2 * MY) * L.s;
    g.globalAlpha = alpha; g.drawImage(c, 960 - w / 2 + L.dx, 540 - h / 2 + L.dy, w, h); g.globalAlpha = 1;
  }
  function desaturate(g, v, a) {
    if (a <= 0) return;
    g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = a; g.fillStyle = '#808080'; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20); g.restore();
  }
  var DESAT = 0.62;
  function drawMedianFinal(g, v) {
    g.fillStyle = CACHE.outerMean; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20);
    g.drawImage(CACHE.median, -MX, -MY, 1920 + 2 * MX, 1080 + 2 * MY);
  }
  function setHero(st) {
    var key = (st.label === undefined ? 'Submit' : st.label) + '|' + (st.caret ? 1 : 0) + '|' + (st.sel || 0).toFixed(2) + '|' + (st.pay || 0).toFixed(2);
    if (!CACHE.hero || key === CACHE.heroKey) return;
    CACHE.heroKey = key;
    var g = CACHE.hero.getContext('2d'); g.setTransform(2048 / 1920, 0, 0, 1152 / 1080, 0, 0); drawChosen(g, st);
    CACHE.heroTex.needsUpdate = true;
  }
  function* buildCacheGen() {
    CACHE.paper = noiseCanvas(256, 9, 0.0, 0.09);
    for (var i = 0; i < VARIANTS.length; i++) {
      var c = mkCanvas((1920 + 2 * MX) * LOW, (1080 + 2 * MY) * LOW), g = c.getContext('2d');
      g.scale(LOW, LOW); g.translate(MX, MY); VARIANTS[i](g, CACHE.paper); CACHE.low.push(c); yield;
    }
    CACHE.lastFull = mkCanvas(1920, 1080); VARIANTS[MONTAGE[MONTAGE.length - 1]](CACHE.lastFull.getContext('2d'), CACHE.paper); yield;
    // the median: a true running mean (layer i at alpha 1/(i+1)), then the same desaturation as the live composite
    var m = mkCanvas((1920 + 2 * MX) * LOW, (1080 + 2 * MY) * LOW), mg = m.getContext('2d');
    mg.scale(LOW, LOW); mg.translate(MX, MY);
    CACHE.layers.forEach(function (L, k) { drawLayerLow(mg, L, 1 / (k + 1)); });
    desaturate(mg, { x0: -MX, y0: -MY, w: 1920 + 2 * MX, h: 1080 + 2 * MY }, DESAT);
    CACHE.median = m;
    var px = mg.getImageData(0, 0, 4, 4).data, r = 0, gg = 0, b = 0;
    for (i = 0; i < 64; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; }
    CACHE.outerMean = 'rgb(' + Math.round(r / 16) + ',' + Math.round(gg / 16) + ',' + Math.round(b / 16) + ')';
    yield;
    CACHE.chosenFinal = mkCanvas(1440, 810);
    var cg = CACHE.chosenFinal.getContext('2d'); cg.scale(0.75, 0.75); drawChosen(cg, CHOSEN_FINAL); yield;
    // atlas
    var A = mkCanvas(4096, 2304), ag = A.getContext('2d');
    function cell(t) { return { x: (t % 4) * 1024 + 4, y: Math.floor(t / 4) * 576 + 4, w: 1016, h: 568 }; }
    for (i = 0; i < 13; i++) { var cl = cell(i); ag.drawImage(CACHE.low[i], MX * LOW, MY * LOW, 960, 540, cl.x, cl.y, cl.w, cl.h); }
    yield;
    [13, 14].forEach(function (t) { var cl = cell(t); ag.save(); ag.translate(cl.x, cl.y); ag.scale(cl.w / 1920, cl.h / 1080); drawChosen(ag, t === 13 ? CHOSEN_SUBMIT : CHOSEN_FINAL); ag.restore(); });
    var mc = cell(15); ag.drawImage(CACHE.median, MX * LOW, MY * LOW, 960, 540, mc.x, mc.y, mc.w, mc.h);
    CACHE.atlas = A;
    CACHE.atlasTex = new THREE.CanvasTexture(A);
    CACHE.atlasTex.generateMipmaps = true; CACHE.atlasTex.minFilter = THREE.LinearMipmapLinearFilter; CACHE.atlasTex.anisotropy = 8;
    yield;
    CACHE.hero = mkCanvas(2048, 1152);
    CACHE.heroTex = new THREE.CanvasTexture(CACHE.hero);
    CACHE.heroTex.generateMipmaps = true; CACHE.heroTex.minFilter = THREE.LinearMipmapLinearFilter; CACHE.heroTex.anisotropy = 8;
    setHero(CHOSEN_SUBMIT);
  }
  var cachePromise = null;
  function ensureCache() {
    if (!cachePromise) cachePromise = new Promise(function (resolve) {
      var it = buildCacheGen();
      (function step() {
        var t0 = performance.now(), r;
        do { r = it.next(); } while (!r.done && performance.now() - t0 < 24);
        if (r.done) resolve(); else setTimeout(step, 0);
      })();
    });
    return cachePromise;
  }

  /* ── 9. THE WORLD (scenes 2 and 3 build it from the same code) ─────────────────────────────────────────
   * One motivated key: the light table under each tower. Everything else is a dim moon for glints. */
  var GLASS_PRELUDE = [
    'vec2 tileUV(float t, vec2 uv){',
    '  float c = mod(t + 0.01, 4.0) - 0.01; float r = floor(t / 4.0 + 0.001);',
    '  vec2 ins = vec2(4.0 / 1024.0, 4.0 / 576.0); vec2 u = ins + uv * (1.0 - 2.0 * ins);',
    '  return vec2((floor(c + 0.5) + u.x) / 4.0, 1.0 - (r + 1.0 - u.y) / 4.0); }',
  ].join('\n');
  var GLASS_SURFACE = [
    'float T2 = uThick * 0.5;',
    'float faceK = smoothstep(T2 - 0.0012, T2 - 0.0003, abs(vL.z));',
    'float topK = step(0.0, vL.z);',
    'vec2 uv = clamp(vec2(vL.x / uSize.x + 0.5, vL.y / uSize.y + 0.5), 0.0, 1.0);',
    'vec3 own = toLinear(texture(tAtlas, tileUV(vData.x, uv)).rgb);',
    'vec3 heroC = toLinear(texture(tHero, uv).rgb);',
    'vec3 chosenC = mix(toLinear(texture(tAtlas, tileUV(13.0, uv)).rgb), heroC, uHero);',
    'own = mix(own, heroC, uHero);',
    'vec3 med = toLinear(texture(tAtlas, tileUV(15.0, uv)).rgb);',
    'float isTop = vInst.r * topK;',
    'vec3 print = mix(own, mix(med, chosenC, uClarity), isTop);',
    'float Lr = vData.y * vInst.g;',
    // the face: a printed film lit from below; the top of the stack shows what the whole stack adds up to
    'vec3 faceEm = print * uTint * mix(Lr * uFaceI * mix(0.25, 1.0, topK), uTopI * vInst.g, isTop);',
    // the edge: dark glass with a thin piped-light core (acrylic edge glow)
    'float core = exp(-pow(vL.z / (T2 * 0.55), 2.0));',
    'float nv = max(dot(n, v), 0.0);',
    'float fres = pow(1.0 - nv, 3.0);',
    'float wob = 0.8 + 0.4 * vnoise(vec2((vL.x + vL.y) * 2.3 + vData.z * 37.0, vData.z * 11.0));',
    'float Le = pow(vData.y, 0.62) * vInst.g;',
    'float corner = smoothstep(0.75, 1.0, max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0);',
    'vec3 edgeEm = uTint * uEdgeTint * Le * uEdgeI * (0.3 + 0.7 * core) * (0.7 + 1.0 * fres) * (wob + 0.6 * corner);',
    'vec2 dq = max(abs(vW.xz) - vec2(1.15, 0.75), 0.0);',
    'float pool = exp(-length(dq) * 2.6) * uPoolI * (1.0 - vInst.g);',
    'float dark = 1.0 - vInst.g;',
    'emissive = mix(edgeEm, faceEm, faceK) + uTint * pool * (print * 0.03 * faceK + 0.08 * fres) + print * faceK * dark * 0.022 * mix(0.4, 1.0, topK);',
    'albedo = mix(vec3(0.008, 0.009, 0.011), print * 0.04, faceK);',
    'vec3 rv = reflect(-v, n);',
    'float band = exp(-pow((rv.y - 0.22) / 0.2, 2.0)) * (0.6 + 0.4 * fbm2(rv.xz * 3.0 + 4.0));',
    'float sky = smoothstep(-0.05, 0.6, rv.y) * 0.25;',
    'emissive += uEnv * (band + sky) * (0.03 + 0.97 * pow(1.0 - nv, 4.0)) * mix(0.5, 2.2, faceK * topK);',
  ].join('\n');

  function roundedRect(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function sheetGeometry() {
    var depth = ST - 2 * BEV;
    var geo = new THREE.ExtrudeGeometry(roundedRect(SW - 2 * BEV, SH - 2 * BEV, 0.018), { depth: depth, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 2, curveSegments: 6, steps: 1 });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }
  var Q_FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);   // local z → up, local y → −z

  function buildWorld(ctx, opt) {
    var W = {}, scene = new THREE.Scene();
    W.scene = scene;
    var moon = { dir: new THREE.Vector3(-0.32, 0.86, 0.4).normalize(), color: new THREE.Color(0.11, 0.12, 0.145), sky: new THREE.Color(0.010, 0.012, 0.017), ground: new THREE.Color(0.004, 0.004, 0.005), rim: 0.0, spec: 1.1, gloss: 120, wrap: 0.0 };
    var fogC = new THREE.Color(0.017, 0.018, 0.023);
    var fog = { color: fogC, density: opt.fogD || 0.011, height: 0.05 };
    W.fog = fogC;
    var U = {   // shared uniform objects (same objects in several materials). tint is a colour (≈1); intensities are separate
      tint: { value: new THREE.Vector3(0.9, 0.98, 1.1) },
      cityCol: { value: new THREE.Vector3(1.0, 0.99, 0.97) },
      clarity: { value: 0 }, poolI: { value: 1 }, cityPool: { value: 1 }, ripple: { value: 1000 },
      env: { value: new THREE.Vector3(0.035, 0.04, 0.052) }, edgeI: { value: 2.4 }, faceI: { value: 0.8 }, topI: { value: 1.0 },
      tableI: { value: 2.6 }, cityEdge: { value: 1.1 },
    };
    W.U = U;
    function glassMat(hero) {
      return E.litMaterial({
        instanced: true, light: moon, fog: fog, side: THREE.FrontSide,
        uniforms: {
          tAtlas: { value: null }, tHero: { value: null }, uHero: { value: hero ? 1 : 0 },
          uSize: { value: new THREE.Vector2(SW, SH) }, uThick: { value: ST },
          uTint: U.tint, uEdgeTint: { value: new THREE.Vector3(0.66, 0.94, 1.0) }, uClarity: U.clarity,
          uFaceI: U.faceI, uTopI: U.topI, uEdgeI: U.edgeI, uPoolI: U.poolI, uEnv: U.env,
        },
        prelude: GLASS_PRELUDE, surface: GLASS_SURFACE,
      });
    }
    var geo = sheetGeometry();
    W.glass = glassMat(false); W.glassHero = glassMat(true);
    W.field = new E.InstancedField(geo, NS - 1, W.glass);      // sheets 1 … NS−1
    W.hero = new E.InstancedField(geo, 1, W.glassHero);        // sheet 0: the chosen one (live texture)
    scene.add(W.field.mesh, W.hero.mesh);

    // per-sheet state (CPU, derived from s every frame by the scenes)
    var S = W.S = { x: new Float32Array(NS), y: new Float32Array(NS), z: new Float32Array(NS), q: [], lit: new Float32Array(NS), L: new Float32Array(NS), top: new Float32Array(NS), tile: new Float32Array(NS), seed: new Float32Array(NS), yaw: new Float32Array(NS), ox: new Float32Array(NS), oz: new Float32Array(NS) };
    var r = rng(220), prev = -1;
    for (var i = 0; i < NS; i++) {
      var t = 1 + Math.floor(r() * 12); if (t === prev) t = 1 + (t % 12); prev = t;
      S.tile[i] = i === 0 ? 13 : i === CALLBACK ? 0 : t;
      S.seed[i] = r(); S.yaw[i] = (r() - 0.5) * 0.012; S.ox[i] = (r() - 0.5) * 0.006; S.oz[i] = (r() - 0.5) * 0.006;
      S.q.push(new THREE.Quaternion());
    }
    var qy = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0);
    W.restPose = function (i, below) {   // a sheet resting in the stack with `below` sheets under it
      S.x[i] = S.ox[i]; S.z[i] = S.oz[i]; S.y[i] = BASE_Y + below * PITCH;
      qy.setFromAxisAngle(yAxis, S.yaw[i]); S.q[i].copy(qy).multiply(Q_FLAT);
      S.L[i] = Math.exp(-ATTEN * below); S.lit[i] = 1; S.top[i] = 0;
    };
    W.commit = function () {
      var write = function (i, o) { o.pos.set(S.x[i], S.y[i], S.z[i]); o.scale = 1; o.quat.copy(S.q[i]); o.color.setRGB(S.top[i], S.lit[i], 0); o.mix = 0; o.data.set(S.tile[i], S.L[i], S.seed[i], 0); };
      W.field.each(function (k, o) { write(k + 1, o); });
      W.hero.each(function (k, o) { write(0, o); });
    };

    // ── light table: recessed base, bevelled anodised frame with a light seam, frosted diffuser ──
    var base = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.026, 1.38), E.litMaterial({ color: '#060607', light: moon, fog: fog }));
    base.position.y = 0.013; scene.add(base);
    var frameH = TABLE_Y - 0.004 - 0.026;
    var fgeo = new THREE.ExtrudeGeometry(roundedRect(2.3 - 0.02, 1.5 - 0.02, 0.05), { depth: frameH - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 6 });
    fgeo.rotateX(-Math.PI / 2); fgeo.translate(0, 0.026 + 0.01, 0);
    W.frameMat = E.litMaterial({
      color: '#141518', light: moon, fog: fog,
      uniforms: { uTint: U.tint, uTableI: U.tableI, uTopY: { value: TABLE_Y - 0.004 } },
      surface: [
        'float seam = smoothstep(uTopY - 0.012, uTopY - 0.002, vW.y) * (1.0 - step(0.6, n.y));',
        'float inner = step(0.6, n.y) * (1.0 - smoothstep(0.0, 0.05, min(1.15 - abs(vW.x), 0.75 - abs(vW.z))));',
        'float brush = 0.85 + 0.3 * vnoise(vec2(vW.x * 220.0, vW.z * 3.0 + vW.y * 220.0));',
        'albedo *= brush;',
        'emissive += uTint * uTableI * (seam * 0.35 + step(0.6, n.y) * (0.02 + 0.06 * (1.0 - inner)));',
      ].join('\n'),
    });
    scene.add(new THREE.Mesh(fgeo, W.frameMat));
    W.diffMat = E.litMaterial({
      color: '#000000', light: moon, fog: false, unlit: true,
      uniforms: { uTint: U.tint, uTableI: U.tableI },
      surface: [
        'vec2 p = vW.xz;',
        'vec2 g2 = abs(fract(p / 0.05) - 0.5);',
        'float grid = 1.0 - 0.07 * (1.0 - smoothstep(0.0, 0.06, min(g2.x, g2.y)));',
        'float edge = smoothstep(0.0, 0.18, min(1.1 - abs(p.x), 0.7 - abs(p.y)));',
        'emissive = uTint * uTableI * grid * (0.6 + 0.4 * edge) * (0.94 + 0.06 * vnoise(p * 30.0));',
      ].join('\n'),
    });
    var diff = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), W.diffMat);
    diff.rotation.x = -Math.PI / 2; diff.position.y = TABLE_Y - 0.0025; scene.add(diff);

    // ── ground: basalt, the table's light pool with contact darkening, the city's pools ──
    W.groundMat = E.litMaterial({
      color: '#000000', light: { dir: moon.dir, color: moon.color, sky: moon.sky, ground: moon.ground, rim: 0, spec: 0.25, gloss: 16, wrap: 0 }, fog: fog,
      uniforms: { uTint: U.tint, uTableI: U.tableI, uCityCol: U.cityCol, uPoolI: U.poolI, uCityPool: U.cityPool, uRipple: U.ripple, uSpacing: { value: SPACING }, uGrid: { value: GRID } },
      surface: [
        'vec2 p = vW.xz;',
        'float m = fbm2(p * 0.45) * 0.65 + vnoise(p * 7.0) * 0.35;',
        'albedo = vec3(0.05, 0.051, 0.056) * (0.7 + 0.6 * m);',
        'vec2 dq = max(abs(p) - vec2(1.15, 0.75), 0.0); float d = length(dq);',
        'float ao = smoothstep(0.0, 0.14, d) * (0.5 + 0.5 * smoothstep(0.0, 0.7, d));',
        'float pool = exp(-d * 1.35) * ao * uPoolI;',
        'vec2 cell = floor((p + uSpacing * 0.5) / uSpacing); vec2 lp = p - cell * uSpacing;',
        'vec2 dq2 = max(abs(lp) - vec2(1.15, 0.75), 0.0); float d2 = length(dq2);',
        'float has = step(1.5, max(abs(cell.x), abs(cell.y))) * step(max(abs(cell.x), abs(cell.y)), uGrid + 0.5);',
        'float clit = smoothstep(uRipple, uRipple - 16.0, length(cell * uSpacing)) * has * smoothstep(9.0, 20.0, length(p));',
        'float pool2 = exp(-d2 * 1.5) * smoothstep(0.0, 0.14, d2) * clit * uCityPool;',
        'emissive = albedo * (uTint * uTableI * pool * 2.6 + uCityCol * pool2 * 5.0);',
      ].join('\n'),
    });
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), W.groundMat);
    ground.rotation.x = -Math.PI / 2; scene.add(ground);

    // ── contact shadows for sheets that leave the light (one soft quad per sheet) ──
    W.shadowMat = E.litMaterial({
      instanced: true, transparent: true, depthWrite: false, fog: false, color: '#000000',
      light: { dir: moon.dir, color: new THREE.Color(0, 0, 0), sky: new THREE.Color(0, 0, 0), ground: new THREE.Color(0, 0, 0), rim: 0, spec: 0, gloss: 1, wrap: 0 },
      surface: 'vec2 q = abs(vUv - 0.5) * 2.0; float d = max(q.x * 1.0, q.y); alpha = (1.0 - smoothstep(0.55, 1.0, d)) * vData.x;',
      post: 'col = vec3(0.0);',
    });
    W.shadowMat.polygonOffset = true; W.shadowMat.polygonOffsetFactor = -2; W.shadowMat.polygonOffsetUnits = -2;
    var sg = new THREE.PlaneGeometry(SW * 1.16, SH * 1.28); sg.rotateX(-Math.PI / 2);
    W.shadows = new E.InstancedField(sg, NS, W.shadowMat);
    W.shadows.mesh.renderOrder = 2;
    scene.add(W.shadows.mesh);
    W.shadows.each(function (k, o) { o.scale = 0.0001; });

    // ── the city: every tower the same stack under the same gray light ──
    if (opt.city) {
      var pl = new THREE.BoxGeometry(2.3, TABLE_Y - 0.004, 1.5); pl.translate(0, (TABLE_Y - 0.004) / 2, 0);
      var colH = NS * PITCH, cg = new THREE.BoxGeometry(SW, colH, SH); cg.translate(0, TABLE_Y + colH / 2, 0);
      var tgeo = E.geometry.merge([pl, cg]);
      W.cityMat = E.litMaterial({
        instanced: true, color: '#000000', light: moon, fog: fog,
        uniforms: { tAtlas: { value: null }, uCityCol: U.cityCol, uRipple: U.ripple, uEdge: U.cityEdge, uBase: { value: BASE_Y }, uPitch: { value: PITCH }, uAttTot: { value: Math.log(1 / 0.11) }, uNS: { value: NS }, uTopY: { value: TABLE_Y } },
        deform: 'if (p.y > ' + (TABLE_Y + 0.01).toFixed(3) + ') p.y = ' + TABLE_Y.toFixed(3) + ' + (p.y - ' + TABLE_Y.toFixed(3) + ') * iData.x;',
        prelude: GLASS_PRELUDE,
        surface: [
          'float lit = smoothstep(uRipple, uRipple - 16.0, vData.y);',
          'float topF = step(0.7, n.y) * step(uTopY + 0.05, vW.y);',
          'float colF = step(uTopY + 0.003, vW.y) * (1.0 - topF);',
          'vec2 uv = clamp(vec2(vL.x / 1.92 + 0.5, 0.5 - vL.z / 1.08), 0.0, 1.0);',
          'vec3 med = toLinear(texture(tAtlas, tileUV(15.0, uv)).rgb);',
          'float s = (vW.y - uBase) / uPitch; float f = fract(s);',
          'float ln = exp(-pow((f - 0.5) / 0.06, 2.0));',
          'ln = mix(ln, 0.05, smoothstep(0.12, 0.6, fwidth(s)));',
          'float att = exp(-uAttTot * clamp(s / (uNS * vData.x), 0.0, 1.0));',
          'float plTop = step(0.7, n.y) * step(vW.y, uTopY + 0.004) * step(uTopY - 0.03, vW.y);',
          'float seam = smoothstep(uTopY - 0.035, uTopY - 0.003, vW.y) * step(vW.y, uTopY) * (1.0 - step(0.6, abs(n.y)));',
          'vec3 rv = reflect(-v, n); float band = exp(-pow((rv.y - 0.3) / 0.25, 2.0));',
          'emissive = (med * uCityCol * 1.35 * topF + uCityCol * vec3(0.7, 0.92, 1.0) * ln * att * uEdge * 0.7 * colF + uCityCol * (2.0 * plTop + 0.3 * seam) + vec3(0.03, 0.034, 0.045) * band * pow(1.0 - max(dot(n, v), 0.0), 3.0)) * lit;',
          'albedo = vec3(0.004, 0.0045, 0.0055);',
        ].join('\n'),
      });
      var cells = [];
      for (var gx = -GRID; gx <= GRID; gx++) for (var gz = -GRID; gz <= GRID; gz++) if (Math.max(Math.abs(gx), Math.abs(gz)) > 1) cells.push([gx, gz]);
      W.city = new E.InstancedField(tgeo, cells.length, W.cityMat);
      var cr = rng(31);
      W.city.each(function (k, o) {
        var c = cells[k], x = c[0] * SPACING.x, z = c[1] * SPACING.y;
        o.pos.set(x, 0, z); o.scale = 1; o.quat.identity();
        o.data.set(0.72 + cr() * 0.5, Math.sqrt(x * x + z * z), cr(), 0);
      });
      scene.add(W.city.mesh);
    }

    // ── sky ──
    W.sky = ctx.gfx.pass(E.NOISE + E.CAMERA_RAY + [
      'uniform vec3 uZen, uHor, uGlow; uniform float uLook;',
      'void main(){',
      '  vec3 rd = cameraRay(vUv); float y = rd.y;',
      '  vec3 c = mix(uHor, uZen, pow(clamp(y, 0.0, 1.0), 0.5));',
      '  c = mix(c, uHor * 0.75, smoothstep(0.0, -0.3, y));',
      '  c += uGlow * exp(-max(y, 0.0) * 13.0) * smoothstep(-0.25, 0.0, y);',
      '  fragColor = vec4(c * uLook, 1.0); }',
    ].join('\n'), Object.assign(E.framing.rayUniforms(), { uZen: new THREE.Vector3(0.004, 0.005, 0.008), uHor: new THREE.Vector3(fogC.r, fogC.g, fogC.b), uGlow: new THREE.Vector3(0, 0, 0), uLook: 1 }));

    W.bind = function () {   // textures exist once the cache is built
      [W.glass, W.glassHero].forEach(function (m) { m.uniforms.tAtlas.value = CACHE.atlasTex; m.uniforms.tHero.value = CACHE.heroTex; });
      if (W.cityMat) W.cityMat.uniforms.tAtlas.value = CACHE.atlasTex;
    };
    W.time = function (t) { [W.glass, W.glassHero, W.groundMat, W.frameMat, W.diffMat].concat(W.cityMat ? [W.cityMat] : []).forEach(function (m) { m.uniforms.uTime.value = t; }); };
    for (i = 0; i < NS; i++) W.restPose(i, i);
    return W;
  }

  /** a column of light rising out of one sheet: the image carried upward (analytic box, half resolution) */
  function lightColumnPass(ctx) {
    return ctx.gfx.pass(E.NOISE + E.COLOR + E.CAMERA_RAY + [
      'uniform sampler2D tImg; uniform vec3 uBoxMin, uBoxMax; uniform float uInt, uT;',
      'vec2 boxHit(vec3 ro, vec3 rd, vec3 bmin, vec3 bmax){ vec3 inv = 1.0 / rd; vec3 t0 = (bmin - ro) * inv, t1 = (bmax - ro) * inv;',
      '  vec3 a = min(t0, t1), b = max(t0, t1); return vec2(max(max(a.x, a.y), a.z), min(min(b.x, b.y), b.z)); }',
      'void main(){',
      '  vec3 rd = cameraRay(vUv);',
      '  vec2 h = boxHit(uCamPos, rd, uBoxMin, uBoxMax);',
      '  if (uInt <= 0.0 || h.y <= max(h.x, 0.0)) { fragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }',
      '  float t0 = max(h.x, 0.0), t1 = h.y, dt = (t1 - t0) / 30.0, j = ign(gl_FragCoord.xy + fract(uT * 3.7) * 47.0);',
      '  vec3 acc = vec3(0.0);',
      '  for (int i = 0; i < 30; i++) {',
      '    vec3 p = uCamPos + rd * (t0 + (float(i) + j) * dt);',
      '    float hg = clamp((p.y - uBoxMin.y) / (uBoxMax.y - uBoxMin.y), 0.0, 1.0);',
      '    float sp = 1.0 + hg * 0.32;',
      '    vec2 q = vec2(p.x / sp / 1.92 + 0.5, -p.z / sp / 1.08 + 0.5);',
      '    float ed = smoothstep(0.0, 0.05, q.x) * smoothstep(1.0, 0.95, q.x) * smoothstep(0.0, 0.07, q.y) * smoothstep(1.0, 0.93, q.y);',
      '    vec3 img = toLinear(texture(tImg, clamp(q, 0.0, 1.0)).rgb);',
      '    float dust = 0.5 + 1.0 * vnoise(p.xz * 6.0 + vec2(p.y * 2.3 - uT * 0.06, uT * 0.04)) * vnoise(p.xy * 3.1 + uT * 0.03);',
      '    acc += img * ed * dust * exp(-hg * 2.4) * dt;',
      '  }',
      '  fragColor = vec4(acc * uInt, 1.0); }',
    ].join('\n'), Object.assign(E.framing.rayUniforms(), { tImg: null, uBoxMin: new THREE.Vector3(-1.3, 0, -0.73), uBoxMax: new THREE.Vector3(1.3, 4, 0.73), uInt: 0, uT: 0 }));
  }

  /** camera from target / distance / elevation / azimuth; straight-down safe (portal hand-off) */
  var _f = new THREE.Vector3();
  function orbitPose(pose, target, dist, elDeg, azDeg) {
    var el = elDeg * Math.PI / 180, az = azDeg * Math.PI / 180;
    pose.look.copy(target);
    pose.pos.set(target.x + dist * Math.cos(el) * Math.sin(az), target.y + dist * Math.sin(el), target.z + dist * Math.cos(el) * Math.cos(az));
    return pose;
  }
  function applyCam(cam, pose, aspect) {
    cam.position.copy(pose.pos);
    _f.subVectors(pose.look, pose.pos).normalize();
    if (Math.abs(_f.y) > 0.99999) cam.up.set(0, 0, -1); else cam.up.set(0, 1, 0);
    cam.lookAt(pose.look);
    if (pose.roll) cam.rotateZ(pose.roll);
    cam.fov = pose.fov; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  }
  function logLerp(a, b, t) { return Math.exp(lerp(Math.log(a), Math.log(b), t)); }

  /* ── 8. SCENE 1 · GENERATE (2D): the convention, played straight, then the flood ─────────────────────── */
  var PROMPT = 'Design a checkout screen.';
  var CUT_T = (function () {   // montage cut times (s into beat 2): intervals shrink 0.9 → 0.42 s
    var iv = [0.9, 0.82, 0.75, 0.68, 0.62, 0.57, 0.53, 0.5, 0.47, 0.45, 0.43, 0.42], t = 0.52, out = [], sum = 0;
    iv.forEach(function (d) { sum += d; });
    var k = (7.32 - t) / sum;
    iv.forEach(function (d) { out.push(t); t += d * k; });
    return out;
  })();
  var GEN_COMPS = [['page', 0.5], ['head', 0.75], ['form', 0.95], ['card', 1.1], ['items', 1.3], ['totals', 1.5], ['button', 1.75]];
  function counterPill(g, s, a) {
    if (a <= 0) return;
    g.globalAlpha = a;
    fillRR(g, 1648, 34, 212, 50, 25, 'rgba(14,15,19,0.82)'); strokeRR(g, 1648.5, 34.5, 211, 49, 25, 'rgba(255,255,255,0.16)', 1);
    refreshIcon(g, 1676, 59, 8, '#C9CCD3', 2);
    T(g, s, 1696, 66, F(500, 19, MONO), '#E6E8EE');
    g.globalAlpha = 1;
  }
  function drawCursor(g, x, y, pressed) {
    g.save(); g.translate(x, y); if (pressed) g.scale(0.9, 0.9);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); g.lineTo(9, 26); g.lineTo(16, 41); g.lineTo(22, 38); g.lineTo(15, 23); g.lineTo(26, 23); g.closePath();
    g.fillStyle = '#FFFFFF'; g.fill(); g.strokeStyle = '#111111'; g.lineWidth = 2; g.stroke(); g.restore();
  }
  function skeleton(g, k, t) {
    if (k <= 0) return;
    g.globalAlpha = k;
    fillRR(g, 96, 136, 1728, 796, 18, '#1A1B21');
    var sx = 96 + ((t * 0.9) % 1.4) * 1400;
    var bars = [[176, 250, 360, 40], [176, 372, 824, 64], [176, 500, 824, 64], [176, 580, 404, 64], [596, 580, 404, 64], [1096, 192, 648, 684]];
    bars.forEach(function (b, i) {
      var gr = g.createLinearGradient(sx - 200, 0, sx + 200, 0); gr.addColorStop(0, '#24262E'); gr.addColorStop(0.5, '#34363F'); gr.addColorStop(1, '#24262E');
      fillRR(g, b[0], b[1], b[2], b[3], i === 5 ? 18 : 10, gr);
    });
    g.globalAlpha = 1;
  }
  /** scene-1 frame from beat-local times; returns a memo key and a draw function */
  function genFrame(s) {
    var a0 = s.at(0), a1 = s.at(1), a2 = s.at(2), a3 = s.at(3);
    if (s.p[3] >= 1) return ['median-final', function (g, v) { drawMedianFinal(g, v); }];
    if (s.p[3] > 0) {
      var u = win(0.15, 3.55, a3), n = Math.max(1, Math.min(CACHE.layers.length, 1 + Math.floor(51 * Math.pow(u, 1.35))));
      var kd = DESAT * sm(0.8, 3.7, a3), f = sm(3.55, 4.5, a3);
      var cnt = Math.round(lerp(13, 1000, Math.pow(u, 2.4))), ca = 1 - sm(3.3, 3.9, a3);
      return ['comp|' + n + '|' + kd.toFixed(3) + '|' + f.toFixed(3) + '|' + cnt + '|' + ca.toFixed(2), function (g, v) {
        g.fillStyle = OUTER[12]; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20);
        g.drawImage(CACHE.lastFull, 0, 0, 1920, 1080);
        for (var i = 1; i < n; i++) drawLayerLow(g, CACHE.layers[i], 1 / (i + 1));
        desaturate(g, v, kd);
        if (f > 0) { g.globalAlpha = f; drawMedianFinal(g, v); g.globalAlpha = 1; }
        counterPill(g, 'variant ' + cnt.toLocaleString('en-US'), ca);
      }];
    }
    if (s.p[2] > 0) {
      var c = -1; for (var j = 0; j < CUT_T.length; j++) if (a2 >= CUT_T[j]) c = j;
      if (c < 0) {
        var mt = E.ease.inOutCubic(win(0, 0.4, a2)), px = lerp(1180, 1782, mt), py = lerp(760, 50, mt), pressed = a2 > 0.38 && a2 < 0.5;
        return ['click|' + px.toFixed(1) + '|' + (pressed ? 1 : 0), function (g) {
          drawTool(g, { typed: PROMPT, pill: 1, status: 2, regen: 1, pressed: pressed }); drawDefaultPage(g, ALL); drawCursor(g, px, py, pressed);
        }];
      }
      var ghost = c >= 8 ? 0.82 - 0.07 * (c - 8) : 1;
      return ['cut|' + c, function (g, v) {
        if (ghost < 1) {
          g.fillStyle = OUTER[MONTAGE[c - 1]]; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20); VARIANTS[MONTAGE[c - 1]](g, CACHE.paper);
          if (c >= 10) { g.globalAlpha = 0.5; VARIANTS[MONTAGE[c - 2]](g, CACHE.paper); g.globalAlpha = 1; }
          g.globalAlpha = ghost;
        }
        g.fillStyle = OUTER[MONTAGE[c]]; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20); VARIANTS[MONTAGE[c]](g, CACHE.paper);
        g.globalAlpha = 1;
        counterPill(g, 'variant ' + String(c + 2).padStart(3, '0'), 1);
      }];
    }
    if (s.p[1] > 0) {
      var st = a1 < 1.85 ? 1 : 2, sk = sm(0.1, 0.35, a1) * (1 - sm(0.7, 1.1, a1)), rg = sm(2.2, 2.6, a1);
      var pr = function (name) { for (var q = 0; q < GEN_COMPS.length; q++) if (GEN_COMPS[q][0] === name) return clamp((a1 - GEN_COMPS[q][1]) / 0.5); return 1; };
      var key = 'gen|' + (s.p[1] >= 1 ? 'done' : a1.toFixed(2));
      return [key, function (g) {
        drawTool(g, { typed: PROMPT, pill: 1, status: st, shimmer: a1, regen: rg });
        skeleton(g, sk, a1);
        drawDefaultPage(g, s.p[1] >= 1 ? ALL : pr);
      }];
    }
    var typedS = E.typed(PROMPT, a0, 0.9, 16), pill = win(3.0, 3.6, a0);
    var caret = a0 < 2.9 && (typedS.length > 0 && typedS.length < PROMPT.length ? true : Math.floor(s.t * 2.2) % 2 === 0);
    return ['prompt|' + typedS.length + '|' + (caret ? 1 : 0) + '|' + pill.toFixed(3), function (g) {
      drawTool(g, { typed: typedS, pill: pill, caret: caret, sendLit: typedS.length > 0, status: 0, regen: 0 });
    }];
  }

  var generateScene = {
    id: 'generate',
    title: 'Generate',
    enterWith: 'fade',
    beats: [
      { dur: 3.6, hold: 0.6, label: 'Prompt' },
      { dur: 3.2, hold: 1.8, label: 'Generated' },
      { dur: 7.5, hold: 0.3, label: 'Regenerate' },
      { dur: 4.5, hold: 1.0, label: 'Superimpose' },
    ],
    notes: [
      'Let the prompt type itself. Say nothing yet.',
      'A good screen in under a second. Let the room feel that it is good.',
      'Regenerate. Twelve answers, twelve visual languages, the same cart. Do not talk over the montage.',
      'Stack them and they average. Wait for the gray to settle before the portal.',
    ],
    create: function (ctx) {
      var layer = ctx.layer(), draw = new E.SharedDrawing(ctx.gfx, ctx.view);
      var bg = new E.Quad({ map: draw.texture, order: -10 });
      var cap1 = ctx.text('Good enough to ship.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#ECE8E1' });
      var cap2 = ctx.text('A thousand answers. One average.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#141414' });
      layer.add(bg, cap1, cap2);
      var cues = new E.Cues();
      return {
        init: function () { return ensureCache(); },
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var fr = genFrame(s);
          draw.draw(fr[0], fr[1]);
          var a0 = s.at(0), a1 = s.at(1), a2 = s.at(2), a3 = s.at(3);
          cap1.show(s.win(1, 2.4, 3.1), { style: 'rise', by: 'word', exit: s.win(2, 0, 0.35), exitStyle: 'fade' });
          cap2.show(s.win(3, 1.3, 2.1), { style: 'blur', by: 'word', exit: s.win(3, 3.4, 3.95), exitStyle: 'fade' });
          // sound: every keystroke in the key of A; assembly ticks rise; one pluck per regeneration
          var nT = E.typed(PROMPT, a0, 0.9, 16).length;
          for (var i = 0; i < PROMPT.length; i++) (function (i) { cues.at('k' + i, nT > i && s.beat === 0, s, function () { if (PROMPT[i] !== ' ') ctx.sfx('tap', { gain: 0.55, pitch: PENTA[(i * 3) % 6] }); }); })(i);
          cues.at('enter', a0 > 2.9 && s.beat === 0, s, function () { ctx.sfx('tick', { gain: 0.5 }); });
          GEN_COMPS.forEach(function (cp, k) { cues.at('c' + k, a1 > cp[1] + 0.05 && s.beat === 1, s, function () { ctx.sfx('tap', { gain: 0.4, pitch: PENTA[k + 2] }); }); });
          cues.at('done', a1 > 1.9 && s.beat === 1, s, function () { ctx.sfx('glass', { gain: 0.55 }); });
          cues.at('regen', a2 > 0.4 && s.beat === 2, s, function () { ctx.sfx('click', { gain: 0.7 }); });
          CUT_T.forEach(function (t, k) { cues.at('cut' + k, a2 > t && s.beat === 2, s, function () { ctx.sfx('pluck', { gain: 0.5 + 0.03 * k, pitch: PENTA[Math.min(k, PENTA.length - 1)] }); }); });
          cues.at('cluster', a3 > 0.5 && s.beat === 3, s, function () { ctx.sfx('cluster', { gain: 0.6 }); });
          ctx.audio.param('gray', s.p[3] > 0 ? sm(0.3, 3.6, a3) : 0);
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 10. SCENE 2 · THE MEDIAN (3D): the gray frame was the top of a tower; the tower is one of thousands ── */
  var TOP_Y = BASE_Y + (NS - 1) * PITCH + ST / 2;
  var stackScene = {
    id: 'stack',
    title: 'The median',
    enterWith: 'portal-in',
    beats: [
      { dur: 5.5, delay: 3.4, hold: 0.8, label: 'Depth' },
      { dur: 7.0, hold: 1.5, label: 'Scale' },
      { dur: 3.2, hold: 2.5, label: 'Question' },
    ],
    notes: [
      'The screen was only the top sheet. Two hundred and twenty answers underneath, and light comes out gray.',
      'Everyone prompts the same models. Let the city light up before you speak.',
      'Ask it plainly, then wait.',
    ],
    create: function (ctx) {
      var gfx = ctx.gfx;
      var rt = gfx.target({ depth: true, samples: 4 });
      var Wd = buildWorld(ctx, { city: true });
      var cam = new THREE.PerspectiveCamera(40, 1, 0.05, 900);
      var draw = new E.SharedDrawing(gfx, ctx.view, { mips: true });
      var portalMat = E.litMaterial({ map: draw.texture, color: '#ffffff', fog: false, transparent: true, post: 'col = albedo;' });
      var pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
      var plane = new THREE.Mesh(pg, portalMat); plane.renderOrder = 5; Wd.scene.add(plane);
      var layer = ctx.layer();
      var cap1 = ctx.text('More options. Less signal.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#ECE8E1' });
      var cap2 = ctx.text('Everyone gets the same screen.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#ECE8E1' });
      var qn = ctx.text('So what is a designer for?', { x: 960, y: 262, size: 78, font: 'serifLight', color: '#EFEBE4', align: 'center' });
      layer.add(cap1, cap2, qn);
      var surf, surfC = new THREE.Vector3(), corners = [];
      function layout() {
        surf = E.framing.viewSurface(ctx.view, K, new THREE.Vector3(0, 0, 0));
        surfC.set(surf.center.x, TOP_Y + 0.0006, -surf.center.y);
        plane.position.copy(surfC); plane.scale.set(surf.w, 1, surf.h);
        corners = surf.corners.map(function (c) { return new THREE.Vector3(c.x, TOP_Y + 0.0006, -c.y); });
      }
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40, roll: 0 };
      var tgt = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(0, 0, -55);
      var look = 0, cues = new E.Cues();
      function stackPose(s) {
        var D0 = E.framing.fillDistance(surf.h, 40);
        var c = 0.42 * E.ease.inOutSine(clamp(s.enter / 0.98)) + 0.58 * E.ease.inOutSine(s.win(0, 0, 5.5, E.ease.linear));
        var ed = smooth(c), eel = smooth(clamp((c - 0.04) / 0.96)), eaz = smooth(clamp((c - 0.22) / 0.78));
        var az = 34 * eaz, azr = 34 * Math.PI / 180;
        T1.set(-1.55 * Math.cos(azr), 3.35, 1.55 * Math.sin(azr));
        tgt.lerpVectors(surfC, T1, smooth(c));
        var dist = logLerp(D0, 10.8, ed), el = 90 - 55 * eel, fov = 40;
        if (s.p[1] > 0) {   // the crane: log-space distance, separate curves for look, elevation, azimuth and fov
          var x = s.win(1, 0, 7.0, E.ease.linear);
          var eD = E.ease.inOutSine(x), eL = 1 - Math.pow(1 - smooth(x), 2.2), eF = smooth(clamp((x - 0.15) / 0.85));
          dist = logLerp(10.8, 238, eD); el = lerp(35, 27, eD) + 9 * Math.sin(Math.PI * clamp(x / 0.6)) ; az = lerp(34, 22, eD);   // rise before travelling out
          tgt.lerpVectors(T1, T2, eL); fov = lerp(40, 27, eF);
          if (s.p[2] > 0) dist *= 1 + 0.035 * clamp(s.since(2) / 6);
        }
        orbitPose(pose, tgt, dist, el, az);
        if (s.p[1] > 0) pose.pos.y = Math.max(pose.pos.y, lerp(9.0, 10.5, smooth(clamp(s.win(1, 0, 7.0, E.ease.linear) / 0.2))));   // never fly between the towers (floor eases in: no pop at the beat)
        pose.fov = fov; pose.roll = 0;
        var e = smooth(clamp(s.enter / 0.95));
        E.handheld(pose, s.t, (0.006 + 0.0015 * dist) * e);
        pose.fov = lerp(pose.fov, E.framing.fovForAspect(pose.fov, gfx.aspect), e);
        return pose;
      }
      return {
        init: function () { layout(); return ensureCache().then(function () { Wd.bind(); }); },
        resize: layout,
        enter: function () { cues.reset(); },
        update: function (s) {
          draw.draw('median-final', function (g, v) { drawMedianFinal(g, v); });
          look = smooth(invLerp(0.25, 0.95, s.enter));
          portalMat.uniforms.uOpacity.value = 1 - sm(0.3, 0.62, s.enter);
          plane.visible = portalMat.uniforms.uOpacity.value > 0.001;
          // the tower: 220 sheets at rest, the top one shows what the stack adds up to
          for (var i = 0; i < NS; i++) Wd.restPose(i, i);
          Wd.S.top[NS - 1] = 1;
          Wd.commit();
          setHero(CHOSEN_SUBMIT);
          var rx = s.win(1, 0.0, 6.0, E.ease.linear);
          var rip = s.p[1] > 0 ? lerp(4, 240, 0.35 * E.ease.outCubic(clamp(rx / 0.25)) + 0.65 * E.ease.inOutSine(rx)) : 0;   // neighbours light first, then the wave runs out
          Wd.U.ripple.value = rip; Wd.U.clarity.value = 0; Wd.U.poolI.value = 0.35 + 0.65 * look;
          Wd.U.tableI.value = 2.6 * (0.3 + 0.7 * look);
          Wd.U.tint.value.set(0.9, 0.98, 1.1); Wd.U.topI.value = 1.0; Wd.U.faceI.value = 0.8; Wd.U.edgeI.value = 2.4;
          var cityK = clamp(rip / 240);
          Wd.sky.uniforms.uGlow.value.set(0.02, 0.019, 0.017).multiplyScalar(0.25 + 1.6 * cityK);
          Wd.sky.uniforms.uLook.value = look;
          Wd.time(s.t);
          applyCam(cam, stackPose(s), gfx.aspect);
          E.framing.rayBasis(cam, Wd.sky.uniforms);
          var inK = smooth(invLerp(0.82, 1, s.enter));
          cap1.show(s.win(0, 2.2, 3.0) * inK, { style: 'rise', by: 'word', exit: s.win(1, 0.2, 0.7), exitStyle: 'fade' });
          cap2.show(s.win(1, 3.9, 4.7), { style: 'rise', by: 'word', exit: s.win(2, 0.0, 0.4), exitStyle: 'fade' });
          qn.show(s.win(2, 0.5, 2.3), { style: 'blur', by: 'word', stagger: 0.55 });
          cues.at('reveal', s.at(0) > 0.6 && s.beat === 0, s, function () { ctx.sfx('subdrop', { gain: 0.55 }); });
          cues.at('city', s.at(1) > 0.4 && s.beat === 1, s, function () { ctx.sfx('swarm', { gain: 0.55 }); });
          cues.at('ask', s.at(2) > 0.45 && s.beat === 2, s, function () { ctx.sfx('bell', { gain: 0.35, pitch: 1 }); });
          ctx.audio.param('crowd', cityK);
          ctx.audio.param('thin', s.p[2]);
        },
        render: function (target, s) {
          Wd.sky.render(rt, true);
          gfx.draw(Wd.scene, cam, rt, { clear: false });
          ctx.post.run(rt, target, { amount: look, tone: 'shoulder', knee: 0.82, exposure: 0.0, bloom: 0.42, bloomThreshold: 1.0, bloomKnee: 0.6, halation: 0.16,
            contrast: 0.96, saturation: 0.55, temperature: -0.1, lift: [0.006, 0.007, 0.01], gain: [0.98, 0.99, 1.0], vignette: 0.34, grain: 0.03, time: s.t });
          layer.render(target);
        },
        portal: {
          in: function (s) {
            var c = s.enter <= 0 ? E.framing.FULL_QUAD : E.framing.projectQuad(corners, cam);
            return { corners: c, alpha: 1 - smooth(invLerp(0.06, 0.34, s.enter)) };
          },
        },
      };
    },
  };

  /* ── 11. SCENE 3 · THE CUT (3D, intimate): every no lets light through ───────────────────────────────── */
  // removal schedule (beat-1 seconds). Individual sheets first, then batches that accelerate.
  var REM = (function () {
    var r = rng(9177), list = [], taken = {}, i;
    taken[0] = taken[1] = 1;
    function add(idx, t, dir, sd) { list.push({ i: idx, t: t, dir: dir, sd: sd }); taken[idx] = 1; }
    add(CALLBACK, 0.25, 0, 1.15);                                          // the opening screen goes first, to the left
    [[161, 2.05, 2], [199, 3.1, 1], [118, 3.95, 0], [86, 4.62, 2], [208, 5.15, 1]].forEach(function (a) { add(a[0], a[1], a[2], 0.62); });
    var rest = []; for (i = 2; i < NS; i++) if (!taken[i]) rest.push(i);
    for (i = rest.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp; }
    var t = 5.6, gap = 0.36, size = 2, k = 0;
    while (k < rest.length) {
      for (var n = 0; n < size && k < rest.length; n++, k++) add(rest[k], t + r() * 0.14, Math.floor(r() * 3), 0.34);
      t += gap; gap = Math.max(0.12, gap * 0.9); size = Math.min(26, Math.ceil(size * 1.32));
    }
    list.sort(function (a, b) { return a.t - b.t; });
    return list;
  })();
  var LAST_T = { i: 1, t: 1.9, dir: 0, sd: 0.75 };     // beat 2: the runner-up leaves
  var DIRS = [[-1, 0], [1, 0], [0, -1]];
  var PRESENT_LAG = 0.72;                             // sheets above settle once the leaver is mostly out
  function presentAt(rm, tau) { var a = rm.t + rm.sd * PRESENT_LAG; return 1 - smooth(win(a, a + 0.22, tau)); }
  // where every leaver lands: a deterministic heap built with a height map
  var HEAP = (function () {
    var cell = 0.18, N = 100, H = new Float32Array(N * N), r = rng(5150), out = {};
    function key(x, z) { return [Math.floor(x / cell + N / 2), Math.floor(z / cell + N / 2)]; }
    function place(rm) {
      var d = DIRS[rm.dir], out0 = d[0] ? SW + 0.16 : SH + 0.16;
      var sx = d[0] * out0, sz = d[1] * out0;
      var drift = 0.25 + r() * 0.9, side = (r() - 0.5) * 2.2;
      var x = sx + d[0] * drift + (d[0] ? 0 : side), z = sz + d[1] * drift + (d[1] ? 0 : side * 0.7);
      if (rm.i === CALLBACK) { x = -2.55; z = 0.55; }
      var yaw = (r() - 0.5) * 1.1, ca = Math.abs(Math.cos(yaw)), sa = Math.abs(Math.sin(yaw));
      var hx = (SW * ca + SH * sa) / 2, hz = (SW * sa + SH * ca) / 2;
      // keep off the light table
      if (Math.abs(x) < TABLE_HX + hx + 0.05 && Math.abs(z) < TABLE_HZ + hz + 0.05) { if (d[0]) x = d[0] * (TABLE_HX + hx + 0.08); else z = d[1] * (TABLE_HZ + hz + 0.08); }
      var a = key(x - hx, z - hz), b = key(x + hx, z + hz), top = 0, ix, iz;
      for (ix = Math.max(0, a[0]); ix <= Math.min(N - 1, b[0]); ix++) for (iz = Math.max(0, a[1]); iz <= Math.min(N - 1, b[1]); iz++) top = Math.max(top, H[ix * N + iz]);
      var y = top + ST / 2 + 0.0015;
      for (ix = Math.max(0, a[0]); ix <= Math.min(N - 1, b[0]); ix++) for (iz = Math.max(0, a[1]); iz <= Math.min(N - 1, b[1]); iz++) H[ix * N + iz] = y + ST / 2;
      var tilt = top > 0.001 ? 0.035 : 0;
      out[rm.i] = { x: x, y: y, z: z, yaw: yaw, tx: (r() - 0.5) * tilt, tz: (r() - 0.5) * tilt, sx: sx, sz: sz };
    }
    REM.forEach(place); place(LAST_T);
    return out;
  })();
  // sheets below each leaver at the moment it leaves (its own height while sliding)
  var FROZEN = (function () {
    var f = {};
    REM.concat([LAST_T]).forEach(function (rm) {
      var below = 0, isLast = rm === LAST_T;
      for (var k = 0; k < rm.i; k++) {
        var p = 1;
        if (!isLast) { for (var q = 0; q < REM.length; q++) if (REM[q].i === k) { p = presentAt(REM[q], rm.t); break; } }
        else p = k <= 1 ? 1 : 0;
        below += p;
      }
      f[rm.i] = below;
    });
    return f;
  })();
  var REM_BY = {}; REM.forEach(function (rm) { REM_BY[rm.i] = rm; });

  var _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ax = new THREE.Vector3(), _yA = new THREE.Vector3(0, 1, 0);
  /** pose of a leaving sheet u seconds after its removal began; returns { lit, shadow, h } */
  function leaverPose(S, rm, u) {
    var i = rm.i, hp = HEAP[i], d = DIRS[rm.dir], y0 = BASE_Y + FROZEN[i] * PITCH;
    var x0 = S.ox[i], z0 = S.oz[i], res = { lit: 1, shadow: 0, h: y0 };
    var su = clamp(u / rm.sd), se = E.ease.inOutCubic(su);
    var xe = hp.sx, ze = hp.sz;
    if (u <= rm.sd) {
      S.x[i] = lerp(x0, xe, se); S.z[i] = lerp(z0, ze, se); S.y[i] = y0;
      _qa.setFromAxisAngle(_yA, S.yaw[i]); S.q[i].copy(_qa).multiply(Q_FLAT);
      res.lit = 1 - smooth(win(0.72, 1.0, su));
      res.h = y0;
      return res;
    }
    var fd = clamp(Math.sqrt(2 * Math.max(0.05, y0 - hp.y) / 9.81) * 1.18, 0.32, 1.25);
    var fu = clamp((u - rm.sd) / fd), drop = fu * fu;
    S.x[i] = lerp(xe, hp.x, E.ease.outQuad(fu)); S.z[i] = lerp(ze, hp.z, E.ease.outQuad(fu));
    var land = u - rm.sd - fd, bounce = land > 0 ? Math.sin(Math.min(land, 0.3) / 0.3 * Math.PI) * 0.012 * Math.exp(-land * 6) : 0;
    S.y[i] = lerp(y0, hp.y, drop) + bounce;
    var tip = Math.sin(fu * Math.PI) * 0.55 * (1 - 0.3 * fu);
    _ax.set(d[1], 0, -d[0]);              // tip away, around the edge it slid over
    _qa.setFromAxisAngle(_yA, lerp(S.yaw[i], hp.yaw, smooth(fu)));
    _qb.setFromAxisAngle(_ax, -tip + (fu >= 1 ? 0 : 0));
    S.q[i].copy(_qb).multiply(_qa).multiply(Q_FLAT);
    if (fu >= 1) { _qb.setFromEuler(new THREE.Euler(hp.tx, 0, hp.tz)); S.q[i].premultiply(_qb); }
    res.lit = 0; res.h = S.y[i];
    res.shadow = 0.9 * Math.exp(-Math.max(0, S.y[i] - hp.y) * 1.1) * smooth(fu * 1.4);
    return res;
  }

  /** 2D selection marquee in the design tool's grammar: box, 8 handles, a name tag */
  function Marquee(ctx, layer) {
    var M = { q: [], tag: null, tagBg: null };
    for (var i = 0; i < 4; i++) { var q = new E.Quad({ color: C.vermilion, order: 20 }); layer.add(q); M.q.push(q); }
    M.h = []; for (i = 0; i < 8; i++) { var o = new E.Quad({ color: C.vermilion, order: 21 }), w = new E.Quad({ color: '#FFFFFF', order: 22 }); layer.add(o, w); M.h.push([o, w]); }
    M.tagBg = new E.Quad({ color: C.vermilion, order: 21, radius: 6 }); layer.add(M.tagBg);
    M.tag = ctx.text('x', { size: 17, font: 'monoMedium', color: '#FFFFFF', order: 23 }); layer.add(M.tag);
    M.set = function (x0, y0, x1, y1, a, label) {
      var vis = a > 0.004;
      M.q.forEach(function (q) { q.alpha(vis ? a : 0); });
      var lw = 2.2;
      M.q[0].set(x0, y0 - lw / 2, x1 - x0, lw); M.q[1].set(x0, y1 - lw / 2, x1 - x0, lw);
      M.q[2].set(x0 - lw / 2, y0, lw, y1 - y0); M.q[3].set(x1 - lw / 2, y0, lw, y1 - y0);
      var hx = [x0, (x0 + x1) / 2, x1, x1, x1, (x0 + x1) / 2, x0, x0], hy = [y0, y0, y0, (y0 + y1) / 2, y1, y1, y1, (y0 + y1) / 2];
      M.h.forEach(function (h, k) { h[0].set(hx[k] - 6, hy[k] - 6, 12, 12).alpha(vis ? a : 0); h[1].set(hx[k] - 4, hy[k] - 4, 8, 8).alpha(vis ? a : 0); });
      M.tag.set(label || ' '); M.tag.x = x0 + 9; M.tag.y = y0 - 15; M.tag.alpha = vis ? a : 0;
      M.tagBg.set(x0, y0 - 38, M.tag.width + 18, 30).alpha(vis ? a : 0);
    };
    return M;
  }
  var _pv = new THREE.Vector3();
  function projectBox(ctx, cam, pts) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (p) { _pv.copy(p).project(cam); var xy = ctx.view.fromClip(_pv.x, _pv.y); x0 = Math.min(x0, xy[0]); y0 = Math.min(y0, xy[1]); x1 = Math.max(x1, xy[0]); y1 = Math.max(y1, xy[1]); });
    return [x0, y0, x1, y1];
  }
  function sheetCorners(S, i, out) {
    var m = new THREE.Matrix4().compose(new THREE.Vector3(S.x[i], S.y[i], S.z[i]), S.q[i], new THREE.Vector3(1, 1, 1)), k = 0;
    for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) for (var c = -1; c <= 1; c += 2) { out[k] = (out[k] || new THREE.Vector3()).set(a * SW / 2, b * SH / 2, c * ST / 2).applyMatrix4(m); k++; }
    return out;
  }
  var NO_NOTES = [1, 3 / 2, 2, 9 / 4, 3, 8 / 3, 10 / 3, 4];   // A major without its third: the third is earned
  var RETYPE = 'Pay $48.00';

  var cutScene = {
    id: 'cut',
    title: 'The cut',
    enterWith: 'line',
    beats: [
      { dur: 3.2, delay: 1.6, hold: 0.8, label: 'Select' },
      { dur: 10.0, hold: 1.0, label: 'Reject' },
      { dur: 3.5, hold: 1.5, label: 'Last two' },
      { dur: 4.0, hold: 1.2, label: 'Specific' },
      { dur: 2.5, hold: 0.3, label: 'Light' },
    ],
    notes: [
      'The first decision is a no. Note which one it is.',
      'The screen from the opening goes first. Every sheet that leaves lets more light through.',
      'Two left. Hold. Then one.',
      'Choosing is not enough: "Submit" becomes "Pay $48.00". Plausible is free; specific is designed.',
      'Let the light carry it out.',
    ],
    create: function (ctx) {
      var gfx = ctx.gfx;
      var rt = gfx.target({ depth: true, samples: 4 }), vol = gfx.target({ scale: 0.5 }), comp = gfx.target({});
      var Wd = buildWorld(ctx, { city: true, fogD: 0.017 });
      var colPass = lightColumnPass(ctx);
      var compPass = gfx.pass('uniform sampler2D tA, tV; void main(){ fragColor = vec4(texture(tA, vUv).rgb + texture(tV, vUv).rgb, 1.0); }', { tA: null, tV: null });
      var cam = new THREE.PerspectiveCamera(40, 1, 0.03, 900);
      var layer = ctx.layer(), mq = Marquee(ctx, layer);
      var cap0 = ctx.text('The work starts with no.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#ECE8E1' });
      var cap1 = ctx.text('Every no lets light through.', { x: 120, y: 1012, size: 40, font: 'serifLight', color: '#ECE8E1' });
      var cap3 = ctx.text([{ t: 'Plausible is free. ', font: 'serifLight' }, { t: 'Specific is designed.', font: 'serifLightItalic' }], { x: 120, y: 1012, size: 40, color: '#ECE8E1' });
      layer.add(cap0, cap1, cap3);
      var pose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, roll: 0 };
      var tgt = new THREE.Vector3(), cues = new E.Cues(), corners = [], look = 1, colInt = 0, expo = 0, clar = 0;
      var present = new Float32Array(NS), below = new Float32Array(NS);
      function remainingAt(tau, tau2) {
        var R = 0;
        for (var i = 0; i < NS; i++) {
          var p = REM_BY[i] ? presentAt(REM_BY[i], tau) : 1;
          if (i === 1) p = presentAt(LAST_T, tau2);
          R += p;
        }
        return R;
      }
      function topYAt(tau, tau2) { return BASE_Y + (remainingAt(tau, tau2) - 1) * PITCH + ST / 2; }
      function camPose(s, a1, a2) {
        var a0 = s.at(0), a3 = s.at(3), a4 = s.at(4);
        var ySel = BASE_Y + CALLBACK * PITCH;
        // beat 0: beside the top of the tower, slightly above the sheet that will leave
        var dist = lerp(5.0, 4.6, s.win(0, 0, 3.2, E.ease.inOutSine)), el = 18, az = 26;
        tgt.set(-0.82, ySel - 0.45, 0.1);
        if (s.p[1] > 0) {
          // ride the data: the camera height follows a smoothed top of the stack
          var ys = 0; for (var k = 0; k < 6; k++) ys += topYAt(Math.max(0, a1 - k * 0.12), 0); ys /= 6;
          var fol = smooth(win(0.5, 1.2, a1)) * (1 - smooth(win(1.4, 2.4, a1)));
          var cb = leaverPose(Wd.S, REM_BY[CALLBACK], Math.max(0, a1 - REM_BY[CALLBACK].t));
          var ty = Math.max(TABLE_Y + 0.1, ys - 0.45);
          tgt.set(lerp(-0.82, -0.45, smooth(win(1.6, 4, a1))), lerp(ySel - 0.45, ty, smooth(win(1.2, 2.6, a1))), lerp(0.1, 0.0, smooth(win(1.6, 4, a1))));
          tgt.x += (Wd.S.x[CALLBACK] - tgt.x) * 0.22 * fol; tgt.y += (cb.h - tgt.y) * 0.25 * fol;
          var rem = remainingAt(a1, 0);
          dist = lerp(4.6, 5.4, smooth(win(1.8, 5.5, a1)));
          dist = lerp(dist, 3.8, smooth(win(7.0, 10.0, a1)));
          el = lerp(18, 23, smooth(win(1.5, 6.0, a1))); az = lerp(26, 38, smooth(win(2.0, 9.5, a1)));
          void rem;
        }
        if (s.p[2] > 0) {
          var e2 = smooth(s.win(2, 0, 1.3, E.ease.linear));
          tgt.lerp(new THREE.Vector3(0.05, TABLE_Y + 0.05, 0.02), e2); dist = lerp(dist, 2.65, e2); el = lerp(el, 22, e2); az = lerp(az, 36, e2);
        }
        if (s.p[3] > 0) {
          var e3 = E.ease.inOutSine(s.win(3, 0, 3.6, E.ease.linear));
          tgt.lerp(new THREE.Vector3(0.22, TABLE_Y + 0.02, 0.1), e3); dist = lerp(dist, 3.0, e3); el = lerp(el, 58, e3); az = lerp(az, 14, e3);
        }
        if (s.p[4] > 0) {
          var e4 = E.ease.inOutSine(s.win(4, 0, 2.5, E.ease.linear));
          dist = lerp(dist, 2.45, e4); el = lerp(el, 67, e4); tgt.y += 0.25 * e4;
        }
        orbitPose(pose, tgt, dist, el, az);
        pose.fov = 38; pose.roll = 0;
        E.handheld(pose, s.t, 0.006);
        pose.fov = E.framing.fovForAspect(pose.fov, gfx.aspect);
        void a0; void a2; void a3; void a4;
        return pose;
      }
      return {
        init: function () { return ensureCache().then(function () { Wd.bind(); colPass.uniforms.tImg.value = CACHE.heroTex; }); },
        enter: function () { cues.reset(); },
        update: function (s) {
          var a1 = s.p[1] > 0 ? s.at(1) : 0, a2 = s.p[2] > 0 ? s.at(2) : 0, a3 = s.at(3);
          var S = Wd.S, i;
          // 1 · who is still in the stack
          for (i = 0; i < NS; i++) present[i] = REM_BY[i] ? presentAt(REM_BY[i], a1) : 1;
          present[1] = presentAt(LAST_T, a2);
          var acc = 0, R = 0;
          for (i = 0; i < NS; i++) { below[i] = acc; acc += present[i]; }
          R = acc;
          // 2 · poses: resting sheets settle; leavers slide, tip, fall, land
          var topIdx = 0;
          Wd.shadows.each(function (k, o) { o.scale = 0.0001; o.data.x = 0; });
          for (i = 0; i < NS; i++) {
            var rm = i === 1 ? LAST_T : REM_BY[i], tau = i === 1 ? a2 : a1;
            if (rm && tau >= rm.t) {
              var res = leaverPose(S, rm, tau - rm.t);
              S.lit[i] = res.lit; S.top[i] = 0; S.L[i] = Math.exp(-ATTEN * FROZEN[i]);
              if (res.shadow > 0.002) (function (i, sh) { Wd.shadows.each(function (k, o) { o.pos.set(S.x[i], 0.004, S.z[i]); o.scale = 1 + Math.max(0, S.y[i] - 0.1) * 0.35; o.quat.setFromAxisAngle(_yA, HEAP[i].yaw); o.data.x = sh; }, i, i + 1); })(i, res.shadow);
            } else {
              Wd.restPose(i, below[i]);
              if (present[i] > 0.5) topIdx = i;
            }
          }
          S.top[topIdx] = 1;
          Wd.commit();
          // 3 · light: fewer sheets, brighter and warmer; the grade follows the count
          clar = Math.pow(clamp(1 - (R - 1) / (NS - 1)), 1.7);
          Wd.U.tint.value.set(lerp(0.9, 1.08, clar), 0.98, lerp(1.1, 0.86, clar));
          Wd.U.faceI.value = 0.8 + 0.15 * clar; Wd.U.edgeI.value = 2.4; Wd.U.topI.value = lerp(1.0, 0.92, clar);
          Wd.U.clarity.value = clar; Wd.U.ripple.value = 240; Wd.U.poolI.value = 1;
          Wd.U.tableI.value = 2.6 * (1 + 0.2 * clar) * (1 + 0.8 * s.win(4, 0.3, 2.5));
          Wd.sky.uniforms.uGlow.value.set(0.02, 0.019, 0.017).multiplyScalar(1.85);
          Wd.sky.uniforms.uLook.value = 1;
          Wd.time(s.t);
          // 4 · the label is retyped on the glass itself
          var sel = s.win(3, 0.7, 0.95), typedS = a3 < 1.1 ? 'Submit' : E.typed(RETYPE, a3, 1.25, 9);
          var caret = a3 > 1.1 && a3 < 2.9 && (typedS.length < RETYPE.length || Math.floor(s.t * 2.4) % 2 === 0);
          setHero({ label: typedS, caret: caret, sel: a3 < 1.1 ? sel : 0, pay: s.win(3, 2.5, 3.1) });
          // 5 · camera and light column
          applyCam(cam, camPose(s, a1, a2), gfx.aspect);
          E.framing.rayBasis(cam, Wd.sky.uniforms); E.framing.rayBasis(cam, colPass.uniforms);
          colInt = s.p[2] > 0 ? sm(2.2, 3.4, a2) * 0.2 : 0;
          colInt = colInt * (1 - 0.6 * s.win(3, 0, 1.5)) + 0.04 * s.win(3, 0, 2) + 0.42 * s.win(4, 0, 2.5);
          colPass.uniforms.uInt.value = colInt; colPass.uniforms.uT.value = s.t;
          colPass.uniforms.uBoxMin.value.set(-1.3, TABLE_Y + 0.008, -0.73); colPass.uniforms.uBoxMax.value.set(1.3, TABLE_Y + 4.2, 0.73);
          expo = 0.85 * s.win(4, 0.2, 2.5, E.ease.inCubic);
          // 6 · marquee: the opening screen, then the button
          var mA = 0, box = null, label = '';
          if (s.p[1] < 1 && a1 < 1.5) {
            sheetCorners(S, CALLBACK, corners);
            box = projectBox(ctx, cam, corners);
            var snap = s.win(0, 0.55, 0.95, E.ease.linear);
            var grow = (1 - E.ease.outBack(snap, 1.6)) * 46;
            box = [box[0] - 12 - grow, box[1] - 12 - grow, box[2] + 12 + grow, box[3] + 12 + grow];
            mA = snap * (1 - sm(0.75, 1.25, a1));
            label = 'variant 001';
          }
          if (s.p[3] > 0) {
            var b = CH_BTN, pts = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].map(function (p) {
              return new THREE.Vector3((p[0] / 1920 - 0.5) * SW + S.x[0], S.y[0] + ST / 2, -(0.5 - p[1] / 1080) * SH + S.z[0]);
            });
            var bb = projectBox(ctx, cam, pts), sa = s.win(3, 0.5, 0.85, E.ease.linear);
            var gr2 = (1 - E.ease.outBack(sa, 1.6)) * 30;
            box = [bb[0] - 8 - gr2, bb[1] - 8 - gr2, bb[2] + 8 + gr2, bb[3] + 8 + gr2];
            mA = sa * (1 - s.win(3, 3.2, 3.7)); label = 'Button / Primary';
          }
          if (box) mq.set(box[0], box[1], box[2], box[3], mA, label); else mq.set(0, 0, 1, 1, 0, '');
          var inK = smooth(invLerp(0.7, 1, s.enter));
          cap0.show(s.win(0, 1.3, 2.1) * inK, { style: 'rise', by: 'word', exit: s.win(1, 0.1, 0.5), exitStyle: 'fade' });
          cap1.show(s.win(1, 2.3, 3.1), { style: 'rise', by: 'word', exit: s.win(1, 8.4, 9.0), exitStyle: 'fade' });
          cap3.show(s.win(3, 2.9, 3.8), { style: 'rise', by: 'word', exit: s.win(4, 0.6, 1.2), exitStyle: 'fade' });
          // 7 · sound: every no is a note; the third waits for the last sheet
          cues.at('snap', s.at(0) > 0.62 && s.beat === 0, s, function () { ctx.sfx('click', { gain: 0.6 }); ctx.sfx('bell', { gain: 0.3, pitch: 2 }); });
          var nIdx = 0;
          REM.forEach(function (rm, k) {
            var solo = k < 6, first = solo || k === 6 || Math.abs(rm.t - (REM[k - 1] ? REM[k - 1].t : -9)) > 0.2;
            if (!first) return;
            var note = NO_NOTES[Math.min(nIdx, NO_NOTES.length - 1)], nk = nIdx; nIdx++;
            cues.at('rm' + k, a1 > rm.t && s.beat === 1, s, function () { ctx.sfx('slide', { gain: solo ? 0.55 : 0.4, pitch: 0.9 + 0.05 * (nk % 4) }); if (nk < 8) ctx.sfx('bell', { gain: 0.32, pitch: note }); });
            var land = rm.t + rm.sd + 0.5;
            cues.at('ld' + k, a1 > land && s.beat === 1, s, function () { ctx.sfx('thud', { gain: solo ? 0.5 : 0.35, pitch: 0.85 + 0.1 * (nk % 3) }); });
          });
          cues.at('last', a2 > LAST_T.t && s.beat === 2, s, function () { ctx.sfx('slide', { gain: 0.6, pitch: 0.85 }); });
          cues.at('lastLand', a2 > LAST_T.t + 1.2 && s.beat === 2, s, function () { ctx.sfx('thud', { gain: 0.45, pitch: 0.8 }); });
          cues.at('third', a2 > 2.55 && s.beat === 2, s, function () { ctx.sfx('third', { gain: 0.6 }); });
          cues.at('sel', a3 > 0.55 && s.beat === 3, s, function () { ctx.sfx('click', { gain: 0.55 }); });
          for (i = 0; i < RETYPE.length; i++) (function (i) { cues.at('t' + i, typedS.length > i && s.beat === 3, s, function () { if (RETYPE[i] !== ' ') ctx.sfx('tap', { gain: 0.5, pitch: MAJOR[i % 3] * 2 }); }); })(i);
          cues.at('pay', a3 > 2.5 && s.beat === 3, s, function () { ctx.sfx('glass', { gain: 0.5, pitch: 1.25 }); });
          cues.at('rise', s.at(4) > 0.2 && s.beat === 4, s, function () { ctx.sfx('swell', { gain: 0.6 }); });
          ctx.audio.param('clarity', clar);
        },
        render: function (target, s) {
          Wd.sky.render(rt, true);
          gfx.draw(Wd.scene, cam, rt, { clear: false });
          var src = rt;
          if (colInt > 0.001) {
            colPass.render(vol);
            compPass.uniforms.tA.value = rt.texture; compPass.uniforms.tV.value = vol.texture; compPass.render(comp);
            src = comp;
          }
          ctx.post.run(src, target, { amount: 1, tone: 'shoulder', knee: 0.82, exposure: expo, bloom: lerp(0.4, 0.46, clar), bloomThreshold: 1.1, bloomKnee: 0.6, halation: lerp(0.16, 0.22, clar),
            contrast: lerp(0.96, 1.1, clar), saturation: lerp(0.55, 1.06, Math.pow(clar, 0.7)), temperature: lerp(-0.1, 0.07, clar), lift: [0.006, 0.007, 0.01], gain: [1.0, 0.99, 0.97], vignette: 0.34, grain: 0.028, time: s.t });
          layer.render(target);
        },
      };
    },
  };

  /* ── 12. SCENE 4 · THE DECISION (editorial): the reasons, then the line ──────────────────────────────── */
  var PR = { x: 120, y: 292, w: 800, h: 450 };   // the printed screen on the page
  function prX(x) { return PR.x + x / 1920 * PR.w; }
  function prY(y) { return PR.y + y / 1080 * PR.h; }
  /** a marker stroke through pts, revealed to k (0..1), with a hand-made wobble */
  function marker(g, pts, k, seed, lw) {
    if (k <= 0) return;
    var segs = [], total = 0, i;
    for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
    var want = total * k, run = 0;
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) {
      var p0 = pts[i - 1], p1 = pts[i], L = segs[i - 1];
      var steps = Math.max(2, Math.round(L / 6));
      for (var j = 1; j <= steps; j++) {
        var u = j / steps;
        if (run + L * u > want) { i = pts.length; break; }
        var w = E.noise1(seed + (run + L * u) * 0.02) * 2.2;
        var nx = -(p1[1] - p0[1]) / L, ny = (p1[0] - p0[0]) / L;
        g.lineTo(lerp(p0[0], p1[0], u) + nx * w, lerp(p0[1], p1[1], u) + ny * w);
      }
      run += L;
    }
    var ga = g.globalAlpha; g.strokeStyle = C.vermilion; g.lineWidth = lw || 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.92 * ga; g.stroke(); g.globalAlpha = ga; g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  function ellipsePts(cx, cy, rx, ry, a0, turns) {
    var out = []; for (var i = 0; i <= 64; i++) { var a = a0 + i / 64 * Math.PI * 2 * turns; out.push([cx + Math.cos(a) * rx * (1 + 0.03 * Math.sin(a * 3)), cy + Math.sin(a) * ry]); } return out;
  }
  function handNote(g, s, x, y, k) {   // the note writes itself left to right
    if (k <= 0) return;
    var f = F(300, 34, FRA, true), w = W(g, s, f);
    g.save(); g.beginPath(); g.rect(x - 4, y - 44, (w + 12) * clamp(k), 64); g.clip();
    T(g, s, x, y, f, C.vermilion); g.restore();
  }
  function drawPage(g, v, k) {
    g.fillStyle = C.bone; g.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20);
    g.save(); g.globalAlpha = 0.55; g.fillStyle = g.createPattern(CACHE.paper, 'repeat'); g.fillRect(v.x0, v.y0, v.w, v.h); g.restore();
    var vg = g.createRadialGradient(960, 520, 500, 960, 540, 1300); vg.addColorStop(0, 'rgba(60,45,30,0)'); vg.addColorStop(1, 'rgba(60,45,30,0.10)');
    g.fillStyle = vg; g.fillRect(v.x0, v.y0, v.w, v.h);
    T(g, 'REVIEW — CHECKOUT, V3', 120, 132, F(500, 17, MONO), '#7D786F', 'left', 2.6);
    var sw = T(g, 'SHIPPED', 1800, 132, F(500, 17, MONO), '#7D786F', 'right', 2.6);
    circle(g, 1800 - sw - 16, 126, 5.5, C.vermilion);
    line(g, 120, 160, 1800, 160, 'rgba(29,28,26,0.18)', 1.2);
    // the print (and the reasons) recede when the line arrives: dimmed in place, never covered
    var la = 1 - 0.58 * (k.dim || 0);
    g.globalAlpha = la;
    g.save(); g.shadowColor = 'rgba(40,30,20,0.22)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
    g.drawImage(CACHE.chosenFinal, PR.x, PR.y, PR.w, PR.h); g.restore();
    g.globalAlpha = la; g.strokeStyle = 'rgba(29,28,26,0.14)'; g.lineWidth = 1; g.strokeRect(PR.x + 0.5, PR.y + 0.5, PR.w - 1, PR.h - 1);
    // reason 1: total first
    handNote(g, 'Total first. No surprises.', 122, 232, win(0, 0.45, k.a));
    var ap = [], ax0 = 556, ay0 = 220, cx = 760, cy = 222, ax1 = prX(705), ay1 = prY(292);
    for (var q = 0; q <= 24; q++) { var u = q / 24; ap.push([(1 - u) * (1 - u) * ax0 + 2 * u * (1 - u) * cx + u * u * ax1, (1 - u) * (1 - u) * ay0 + 2 * u * (1 - u) * cy + u * u * ay1]); }
    marker(g, ap, win(0.4, 0.92, k.a), 3.1, 4.5);
    var tx = ax1 - cx, ty = ay1 - cy, tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
    marker(g, [[ax1 - tx * 24 - ty * 13, ay1 - ty * 24 + tx * 13], [ax1, ay1], [ax1 - tx * 24 + ty * 13, ay1 - ty * 24 - tx * 13]], smooth(win(0.9, 1, k.a)), 7.7, 4.5);
    // reason 2: the upsell does not belong at the last step
    marker(g, [[prX(190), prY(825)], [prX(990), prY(821)]], win(0, 0.35, k.b), 11.3, 5);
    marker(g, [[prX(520), prY(870)], [prX(520), prY(1080) + 44]], win(0.32, 0.55, k.b), 13.9, 3.5);
    handNote(g, 'Not at the last step.', prX(330), prY(1080) + 92, win(0.5, 1, k.b));
    // reason 3: say what happens
    var b = CH_BTN;
    marker(g, ellipsePts(prX(b.x + b.w / 2), prY(b.y + b.h / 2), b.w * PR.w / 1920 * 0.66, b.h * PR.h / 1080 * 1.05, -2.4, 1.08), win(0, 0.45, k.c), 17.2, 5);
    marker(g, [[prX(b.x + b.w * 0.55), prY(b.y + b.h) + 22], [prX(b.x + b.w * 0.58), prY(1080) + 44]], win(0.42, 0.6, k.c), 19.5, 3.5);
    handNote(g, 'Say what happens.', prX(1210), prY(1080) + 92, win(0.55, 1, k.c));
    g.globalAlpha = 1;
  }

  var AVG_FONTS = ['sansLight', 'sans', 'sansBold', 'serifLight', 'serifBold', 'mono', 'arial', 'serifItalic'];
  var PAY = { x: 1012, y1: 498, y2: 618, size: 72 };
  var decideScene = {
    id: 'decide',
    title: 'The decision',
    enterWith: 'daybreak',
    beats: [
      { dur: 4.0, delay: 2.6, hold: 2.0, label: 'Reasons' },
      { dur: 3.0, hold: 1.2, label: 'Averages' },
      { dur: 3.0, hold: 5.5, label: 'Decides' },
    ],
    notes: [
      'Each mark is a decision with a reason. Read none of them aloud; let them land.',
      'The machine averages.',
      'The designer decides. Then stop talking.',
    ],
    create: function (ctx) {
      var layer = ctx.layer(), draw = new E.SharedDrawing(ctx.gfx, ctx.view);
      var bg = new E.Quad({ map: draw.texture, order: -10 });
      layer.add(bg);
      function stack(text, y) {
        return AVG_FONTS.map(function (f, k) { var b = ctx.text(text, { x: PAY.x, y: y, size: PAY.size, font: f, color: C.ink, order: k }); layer.add(b); return b; });
      }
      var l1 = stack('The machine averages.', PAY.y1), l2 = stack('The designer decides.', PAY.y2);
      var truth = ctx.text([{ t: 'The designer ', font: 'serifLight' }, { t: 'decides.', font: 'serifItalic', color: C.vermilion }], { x: PAY.x, y: PAY.y2, size: PAY.size, color: C.ink, order: 10 });
      var foot = ctx.text('AFTER GENERATION  ·  ILLUSTRATIVE INTERFACES, NO REAL PRODUCT DATA', { x: 120, y: 1012, size: 16, font: 'mono', color: '#8A857C', tracking: 0.12 });
      layer.add(truth, foot);
      var cues = new E.Cues(), JX = [-3, 2.5, -1.5, 3.5, -2.5, 1.5, -3.5, 2], JY = [1.5, -2, 2.5, -1, -2.5, 1, 2, -1.5];
      function averaged(b, k, p, t, fade, ref) {
        b.alpha = p > 0 ? 1 : 0;
        var kx = ref.width / Math.max(1, b.width);   // every face squeezed to the same measure: the average of one phrase
        b.animate(function (gl, m) {
          var u = clamp(p * 1.6 - gl.cx / Math.max(1, b.width) * 0.6);
          m.dx += gl.cx * kx - gl.cx; m.sx *= kx;
          m.alpha *= u * 0.125 * (1 - fade);
          m.dx += JX[k] + Math.sin(t * 0.9 + k * 1.7 + gl.n * 0.3) * 1.6;
          m.dy += JY[k] + (1 - E.ease.outCubic(u)) * 18;
          m.blur = 1.2 + 4 * fade;
        });
      }
      return {
        init: function () { return ensureCache(); },
        enter: function () { cues.reset(); },
        update: function (s) {
          bg.set(ctx.view.x0, ctx.view.y0, ctx.view.w, ctx.view.h);
          var a0 = s.at(0);
          var k = { a: s.p[0] >= 1 ? 1 : win(0.2, 1.5, a0), b: s.p[0] >= 1 ? 1 : win(1.5, 2.6, a0), c: s.p[0] >= 1 ? 1 : win(2.6, 3.9, a0), dim: s.win(1, 0, 1.0) };
          draw.draw('page|' + k.a.toFixed(3) + '|' + k.b.toFixed(3) + '|' + k.c.toFixed(3) + '|' + k.dim.toFixed(3), function (g, v) { drawPage(g, v, k); });
          var p1 = s.win(1, 0.3, 1.8, E.ease.linear), p2 = s.win(2, 0.05, 0.9, E.ease.linear), snap = s.win(2, 0.95, 2.3, E.ease.linear);
          l1.forEach(function (b, i) { averaged(b, i, p1, s.t, 0, l1[3]); });
          l2.forEach(function (b, i) { averaged(b, i, p2, s.t, smooth(snap), truth); });
          truth.alpha = snap > 0 ? 1 : 0;
          truth.animate(function (gl, m) {
            var u = clamp(snap * 1.7 - gl.cx / Math.max(1, truth.width) * 0.7), e = E.ease.outCubic(u);
            m.alpha *= e; m.blur = (1 - e) * 5; m.dy += (1 - e) * 6;
          });
          foot.show(s.win(2, 2.0, 2.8), { style: 'fade', by: 'line' });
          // sound: a marker scratch per stroke, one note of A major per reason; the averaged line smears, the decision rings
          [[0.25, 1], [0.9, 1.5], [1.55, 5 / 4], [2.0, 2], [2.65, 3 / 2], [3.2, 2]].forEach(function (c, i) {
            cues.at('mk' + i, a0 > c[0] && s.beat === 0, s, function () { ctx.sfx('scratch', { gain: 0.45, pitch: 0.9 + 0.08 * i }); if (i % 2) ctx.sfx('bell', { gain: 0.22, pitch: c[1] }); });
          });
          cues.at('smear', s.at(1) > 0.35 && s.beat === 1, s, function () { ctx.sfx('smear', { gain: 0.55 }); });
          cues.at('decide', s.at(2) > 1.0 && s.beat === 2, s, function () { ctx.sfx('click', { gain: 0.6 }); ctx.sfx('resolve', { gain: 0.7 }); });
        },
        render: function (target) { layer.render(target); },
      };
    },
  };

  /* ── 13. SOUND (everything synthesized at load, all in A) ─────────────────────────────────────────────
   * Machine: dry A minor pentatonic. Gray: open fifths and noise, no third. Decision: the major third (C#)
   * arrives with the last sheet; the page resolves in A major. */
  var dsp = E.dsp;
  function fin(o, peak) { return dsp.finish(o, peak || 0.5); }
  function bell(o, f, amp, dec, at) {
    [[1, 1, 1], [2.0, 0.5, 0.62], [2.76, 0.34, 0.45], [4.07, 0.2, 0.3], [5.4, 0.1, 0.2]].forEach(function (p) { dsp.partial(o, f * p[0], amp * p[1], dec * p[2], { at: at || 0, attack: 0.003 }); });
  }
  var audio = {
    bank: {
      'pad.room': { prio: 3, make: function () { return dsp.loopNoise({ seconds: 6, seed: 3, lp: 700, hp: 90 }); } },
      'pad.gray': { prio: 3, make: function () { return dsp.loopNoise({ seconds: 7, seed: 8, lp: 3600, hp: 260 }); } },
      'pad.air': { prio: 4, make: function () { return dsp.loopNoise({ seconds: 6, seed: 5, lp: 1500, hp: 240 }); } },
      'pad.fifth': { prio: 3, make: function () { return dsp.loopPad({ base: 55, partials: [[1, 1], [2, 0.7], [3, 0.42], [4, 0.24], [6, 0.17], [8, 0.08], [12, 0.05]], seconds: 10, seed: 11, drift: 0.35 }); } },
      'pad.major': { prio: 4, make: function () { return dsp.loopPad({ base: 110, partials: [[1, 1], [1.25, 0.55], [1.5, 0.6], [2, 0.42], [2.5, 0.26], [3, 0.2], [4, 0.1]], seconds: 10, seed: 17, drift: 0.3 }); } },
      'pad.shimmer': { prio: 5, make: function* () {
        var o = dsp.buf(8, 2), r = dsp.noiseGen(23);
        for (var i = 0; i < 360; i++) {
          var ch = o[i % 2], f = 880 * PENTA[Math.floor((r() * 0.5 + 0.5) * 7)] * (r() < 0.5 ? 1 : 2);
          dsp.partial(ch, f, 0.05 + 0.05 * (r() * 0.5 + 0.5), 0.18 + 0.3 * (r() * 0.5 + 0.5), { at: (r() * 0.5 + 0.5) * 7.6, attack: 0.002 });
          if (i % 40 === 0) yield;
        }
        return fin(o, 0.35);
      } },
      tap: { prio: 1, make: function () { var o = dsp.buf(0.2); dsp.filteredNoise(o[0], dsp.noiseGen(4), { dur: 0.012, mode: 'hp', freq: function () { return 3500; }, env: function (u) { return 1 - u; }, gain: 0.5 }); dsp.partial(o[0], 880, 0.6, 0.09, { attack: 0.001 }); dsp.partial(o[0], 1760, 0.15, 0.05); return fin(o, 0.42); } },
      pluck: { prio: 1, make: function () { var o = dsp.buf(1.6); [[220, 1, 1.2], [440, 0.55, 0.8], [660, 0.32, 0.5], [880, 0.2, 0.35], [1320, 0.08, 0.2]].forEach(function (p) { dsp.partial(o[0], p[0], p[1], p[2], { attack: 0.002 }); }); dsp.filteredNoise(o[0], dsp.noiseGen(6), { dur: 0.02, mode: 'bp', freq: function () { return 2400; }, q: 1, env: function (u) { return 1 - u; }, gain: 0.3 }); return fin(o, 0.45); } },
      glass: { prio: 1, make: function () { var o = dsp.buf(2.4, 2); [o[0], o[1]].forEach(function (c, k) { dsp.partial(c, 880 + k * 0.7, 0.7, 1.8); dsp.partial(c, 1320, 0.45, 1.4, { at: 0.06 }); dsp.partial(c, 1760 * 1.001, 0.2, 0.9, { at: 0.06 }); }); return fin(o, 0.42); } },
      cluster: { prio: 2, make: function () { var o = dsp.buf(3, 2), r = dsp.noiseGen(31); for (var i = 0; i < 30; i++) { var f = 110 * PENTA[i % 11] * (1 + (r() * 0.006)); dsp.partial(o[i % 2], f, 0.12, 1.8 + r() * 0.6, { at: Math.abs(r()) * 0.6, attack: 0.25 }); } return fin(o, 0.45); } },
      subdrop: { prio: 2, make: function () { var o = dsp.buf(2.4); dsp.sweep(o[0], { dur: 2.2, freq: function (u) { return 70 - 38 * u; }, env: function (u) { return Math.min(1, u * 8) * (1 - u) * (1 - u); }, gain: 0.9 }); return fin(o, 0.6); } },
      swarm: { prio: 3, make: function* () { var o = dsp.buf(4, 2), r = dsp.noiseGen(41); for (var i = 0; i < 520; i++) { var u = Math.pow((r() * 0.5 + 0.5), 0.6) * 3.6; dsp.partial(o[i % 2], 1320 * PENTA[Math.floor((r() * 0.5 + 0.5) * 6)], 0.04, 0.12, { at: u, attack: 0.001 }); if (i % 60 === 0) yield; } dsp.filteredNoise(o[0], dsp.noiseGen(42), { dur: 3.8, mode: 'bp', freq: function (u) { return 1200 + 2400 * u; }, q: 0.6, env: function (u) { return Math.sin(Math.PI * u) * 0.25; } }); return fin(o, 0.4); } },
      bell: { prio: 1, make: function () { var o = dsp.buf(3); bell(o[0], 440, 0.6, 2.6); return fin(o, 0.42); } },
      third: { prio: 2, make: function () { var o = dsp.buf(6, 2); [o[0], o[1]].forEach(function (c, k) { bell(c, 550 * (1 + k * 0.0012), 0.55, 4.2); dsp.partial(c, 275, 0.25, 5, { attack: 0.8 }); dsp.partial(c, 220, 0.2, 5, { attack: 1.0 }); dsp.partial(c, 330, 0.18, 5, { attack: 1.0 }); }); return fin(o, 0.5); } },
      slide: { prio: 1, make: function () { var o = dsp.buf(0.8, 2); [o[0], o[1]].forEach(function (c, k) { dsp.filteredNoise(c, dsp.noiseGen(51 + k), { dur: 0.6, mode: 'bp', freq: function (u) { return 700 + 2200 * Math.sin(Math.PI * u * 0.8); }, q: 2.2, env: function (u) { return Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u * 0.5); }, gain: 0.6 }); dsp.partial(c, 1780, 0.05, 0.5, { at: 0.05 }); }); return fin(o, 0.35); } },
      thud: { prio: 1, make: function () { var o = dsp.buf(1.2); dsp.sweep(o[0], { dur: 0.6, freq: function (u) { return 92 - 46 * u; }, env: function (u) { return (1 - u) * (1 - u); }, gain: 0.9 }); dsp.filteredNoise(o[0], dsp.noiseGen(61), { dur: 0.22, mode: 'lp', freq: function () { return 380; }, env: function (u) { return 1 - u; }, gain: 0.5 }); dsp.partial(o[0], 1320, 0.04, 0.3, { at: 0.004 }); return fin(o, 0.5); } },
      swell: { prio: 2, make: function () { var o = dsp.buf(4, 2); [o[0], o[1]].forEach(function (c, k) { [220, 275, 330, 440, 550, 660].forEach(function (f, i) { dsp.partial(c, f * (1 + k * 0.001), 0.2 - i * 0.02, 3.4, { attack: 1.6 }); }); }); return fin(o, 0.45); } },
      scratch: { prio: 2, make: function () { var o = dsp.buf(0.6), r = dsp.noiseGen(71); dsp.filteredNoise(o[0], dsp.noiseGen(72), { dur: 0.5, mode: 'bp', freq: function (u) { return 2400 + 900 * Math.sin(u * 19); }, q: 1.4, env: function (u) { return (0.5 + 0.5 * Math.abs(r())) * Math.sin(Math.PI * u); }, gain: 0.7 }); return fin(o, 0.3); } },
      smear: { prio: 2, make: function () { var o = dsp.buf(3.2, 2); [o[0], o[1]].forEach(function (c, k) { [220, 275, 330, 440].forEach(function (f) { dsp.partial(c, f * 1.006, 0.14, 2.6, { attack: 0.5 }); dsp.partial(c, f * 0.994, 0.14, 2.6, { attack: 0.55 }); dsp.partial(c, f * (k ? 1.012 : 0.988), 0.07, 2.2, { attack: 0.6 }); }); }); return fin(o, 0.4); } },
      resolve: { prio: 2, make: function () { var o = dsp.buf(6, 2); [o[0], o[1]].forEach(function (c, k) { bell(c, 440, 0.4, 3.2); [110, 220, 275, 330, 440, 550].forEach(function (f, i) { dsp.partial(c, f * (1 + k * 0.0008), 0.22 - i * 0.025, 5.2, { attack: 0.02 + i * 0.01 }); }); }); return fin(o, 0.5); } },
      'trx.portal': { prio: 2, make: function () { var o = dsp.buf(5, 2); [o[0], o[1]].forEach(function (c, k) { dsp.filteredNoise(c, dsp.noiseGen(81 + k), { dur: 4.4, mode: 'bp', freq: function (u) { return 300 + 1800 * u * u; }, q: 0.8, env: function (u) { return Math.pow(u, 1.5) * (1 - Math.pow(u, 8)) * 0.5; } }); [110, 165, 220].forEach(function (f) { dsp.partial(c, f, 0.18, 2.4, { at: 3.6, attack: 0.3 }); }); }); dsp.sweep(o[0], { at: 3.5, dur: 1.4, freq: function (u) { return 60 - 25 * u; }, env: function (u) { return (1 - u); }, gain: 0.7 }); return fin(o, 0.5); } },
      'trx.line': { prio: 2, make: function () { var o = dsp.buf(2.8, 2); [o[0], o[1]].forEach(function (c) { dsp.sweep(c, { dur: 1.0, freq: function (u) { return 880 - 770 * u; }, env: function (u) { return 0.4 * (1 - u * 0.6); }, gain: 0.5 }); dsp.partial(c, 110, 0.35, 1.2, { at: 0.9, attack: 0.05 }); dsp.sweep(c, { at: 1.5, dur: 0.6, freq: function (u) { return 220 + 660 * u * u; }, env: function (u) { return 0.3 * Math.sin(Math.PI * u); }, gain: 0.4 }); }); return fin(o, 0.45); } },
      'trx.daybreak': { prio: 2, make: function () { var o = dsp.buf(4, 2); [o[0], o[1]].forEach(function (c, k) { [220, 275, 330, 440, 550, 660, 880, 1100].forEach(function (f, i) { dsp.partial(c, f * (1 + k * 0.001), 0.12, 2.2, { at: 0.15 * i, attack: 0.6 }); }); dsp.filteredNoise(c, dsp.noiseGen(91 + k), { dur: 3.2, mode: 'hp', freq: function (u) { return 2000 + 5000 * u; }, env: function (u) { return Math.sin(Math.PI * u) * 0.12; } }); }); return fin(o, 0.45); } },
    },
    hits: {
      tap: { variants: ['tap'], gain: 0.7, bus: 'ui', send: 0.12, gap: 0.02 },
      pluck: { variants: ['pluck'], gain: 0.75, bus: 'fx', send: 0.3 },
      glass: { variants: ['glass'], gain: 0.7, bus: 'fx', send: 0.4 },
      cluster: { variants: ['cluster'], gain: 0.7, bus: 'fx', send: 0.5 },
      subdrop: { variants: ['subdrop'], gain: 0.8, bus: 'fx', send: 0.3 },
      swarm: { variants: ['swarm'], gain: 0.7, bus: 'fx', send: 0.5 },
      bell: { variants: ['bell'], gain: 0.7, bus: 'fx', send: 0.55, gap: 0.05 },
      third: { variants: ['third'], gain: 0.85, bus: 'fx', send: 0.6 },
      slide: { variants: ['slide'], gain: 0.6, bus: 'fx', send: 0.25, jitter: 0.05, gap: 0.04 },
      thud: { variants: ['thud'], gain: 0.7, bus: 'fx', send: 0.45, jitter: 0.06, gap: 0.05 },
      swell: { variants: ['swell'], gain: 0.75, bus: 'fx', send: 0.55 },
      scratch: { variants: ['scratch'], gain: 0.6, bus: 'ui', send: 0.1, jitter: 0.08 },
      smear: { variants: ['smear'], gain: 0.7, bus: 'fx', send: 0.5 },
      resolve: { variants: ['resolve'], gain: 0.85, bus: 'fx', send: 0.6 },
    },
    beds: {
      generate: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.room = this.pad('pad.room', { lowpass: 900, send: 0.1 }); this.gray = this.pad('pad.gray', { lowpass: 600, send: 0.4 }); this.room.level(0.05, 1.5); this.gray.level(0, 0.5); }
          onParam(n, v) { if (n === 'gray') { this.gray.level(0.22 * v, 0.4); this.gray.cutoff(600 + 3000 * v, 0.4); } }
        };
        return new B(kit);
      },
      stack: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.fifth = this.pad('pad.fifth', { lowpass: 700, send: 0.5 }); this.air = this.pad('pad.air', { lowpass: 1300, send: 0.3 }); this.sh = this.pad('pad.shimmer', { lowpass: 7000, send: 0.6 }); this.fifth.level(0.14, 2.5); this.air.level(0.045, 2); this.sh.level(0.03, 2); }
          onParam(n, v) {
            if (n === 'crowd') { this.sh.level(0.03 + 0.11 * v, 0.6); this.fifth.cutoff(700 + 500 * v, 0.6); }
            if (n === 'thin') { this.fifth.level(0.14 - 0.06 * v, 1.2); this.sh.level(Math.max(0.0, 0.14 - 0.13 * v), 1.2); }
          }
        };
        return new B(kit);
      },
      cut: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.fifth = this.pad('pad.fifth', { lowpass: 500, send: 0.5 }); this.major = this.pad('pad.major', { lowpass: 1600, send: 0.55 }); this.air = this.pad('pad.air', { lowpass: 1200, send: 0.3 }); this.fifth.level(0.12, 2); this.major.level(0, 1); this.air.level(0.035, 2); }
          onParam(n, v) { if (n === 'clarity') { this.fifth.cutoff(500 + 2400 * v, 0.5); this.fifth.level(0.12 * (1 - 0.5 * v * v), 0.8); this.major.level(0.17 * v * v * v, 0.8); } }
        };
        return new B(kit);
      },
      decide: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.major = this.pad('pad.major', { lowpass: 1500, send: 0.55 }); this.room = this.pad('pad.room', { lowpass: 800, send: 0.1 }); this.major.level(0.1, 2.5); this.room.level(0.04, 2); }
          onBeat(b) { this.major.level(b >= 2 ? 0.13 : 0.1, 2); }
        };
        return new B(kit);
      },
    },
    transitions: {
      'portal-in': function (kit, info) { kit.play('trx.portal', kit.now(), { bus: 'transition', send: 0.45, gain: info.reverse ? 0.4 : 0.8, rate: clamp(4 / Math.max(0.2, info.dur), 0.5, 2) }); },
      line: function (kit, info) { kit.play('trx.line', kit.now(), { bus: 'transition', send: 0.4, gain: info.reverse ? 0.4 : 0.75, rate: clamp(2.4 / Math.max(0.2, info.dur), 0.5, 2) }); },
      daybreak: function (kit, info) { kit.play('trx.daybreak', kit.now(), { bus: 'transition', send: 0.5, gain: info.reverse ? 0.4 : 0.8, rate: clamp(3.2 / Math.max(0.2, info.dur), 0.5, 2) }); },
    },
  };

  /* ── 14. REGISTRATION ─────────────────────────────────────────────────────────────────────────────── */
  return {
    title: 'After Generation',
    scenes: [generateScene, stackScene, cutScene, decideScene],
    audio: audio,
  };
};
