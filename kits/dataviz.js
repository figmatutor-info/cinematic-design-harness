/* Cinematic kit: dataviz 1.0.0 (V2, optional). Layouts and animated drawing for charts on a 2D canvas, on top of the
 * engine's E.dataviz scales/axes. Data in, geometry out; colours and type are the caller's.
 *   D.format(123456789, { style: 'ko' }) // '1.2억'     D.treemap([5, 3, 2], 0, 0, 800, 400)
 *   D.drawLineProgress(g, pts, p, { color, width })     D.counter(0, 4800, p, { style: 'short' })   */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).dataviz = function (E) {
  'use strict';
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  function format(n, o) {
    o = o || {}; var d = o.decimals == null ? 1 : o.decimals, a = Math.abs(n), sign = n < 0 ? '-' : '';
    var trim = function (v) { return (+v.toFixed(d)).toString(); };
    if (o.style === 'percent') return trim(n * 100) + '%';
    if (o.style === 'ko') { if (a >= 1e12) return sign + trim(a / 1e12) + '조'; if (a >= 1e8) return sign + trim(a / 1e8) + '억'; if (a >= 1e4) return sign + trim(a / 1e4) + '만'; return sign + trim(a); }
    if (o.style === 'short') { if (a >= 1e9) return sign + trim(a / 1e9) + 'B'; if (a >= 1e6) return sign + trim(a / 1e6) + 'M'; if (a >= 1e3) return sign + trim(a / 1e3) + 'K'; return sign + trim(a); }
    return n.toLocaleString(o.locale || 'en-US', { maximumFractionDigits: d });
  }
  function counter(from, to, p, o) { o = o || {}; var k = o.ease ? E.ease[o.ease](clamp(p)) : clamp(p); return (o.prefix || '') + format(from + (to - from) * k, o) + (o.suffix || ''); }
  /** polyline truncated at fraction p of its length (draw-on animation) */
  function partialPath(pts, p) {
    var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var target = L[L.length - 1] * clamp(p), out = [pts[0]];
    for (var j = 1; j < pts.length; j++) {
      if (L[j] <= target) { out.push(pts[j]); continue; }
      var u = (target - L[j - 1]) / Math.max(1e-9, L[j] - L[j - 1]); out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * u, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * u]); break;
    }
    return out;
  }
  function drawLineProgress(g, pts, p, o) { E.dataviz.drawLine(g, partialPath(pts, p), o || {}); }
  /** squarified treemap: values -> [{x, y, w, h, i, v}] */
  function treemap(values, x, y, w, h) {
    var items = values.map(function (v, i) { return { v: v, i: i }; }).sort(function (a, b) { return b.v - a.v; }), out = [];
    var total = items.reduce(function (a, b) { return a + b.v; }, 0), scale = (w * h) / Math.max(1e-9, total);
    var worst = function (row, side) { var s = 0, mx = 0, mn = Infinity; row.forEach(function (r) { var a = r.v * scale; s += a; mx = Math.max(mx, a); mn = Math.min(mn, a); }); return Math.max(side * side * mx / (s * s), (s * s) / (side * side * mn)); };
    var rx = x, ry = y, rw = w, rh = h, row = [];
    var layout = function (row) {
      var s = row.reduce(function (a, r) { return a + r.v * scale; }, 0);
      if (rw >= rh) { var cw = s / rh, cy = ry; row.forEach(function (r) { var ch = r.v * scale / cw; out.push({ x: rx, y: cy, w: cw, h: ch, i: r.i, v: r.v }); cy += ch; }); rx += cw; rw -= cw; }
      else { var chh = s / rw, cx = rx; row.forEach(function (r) { var cww = r.v * scale / chh; out.push({ x: cx, y: ry, w: cww, h: chh, i: r.i, v: r.v }); cx += cww; }); ry += chh; rh -= chh; }
    };
    items.forEach(function (it) { var side = Math.min(rw, rh); if (!row.length || worst(row.concat([it]), side) <= worst(row, side)) row.push(it); else { layout(row); row = [it]; } });
    if (row.length) layout(row);
    return out.sort(function (a, b) { return a.i - b.i; });
  }
  /** waffle: cols x rows cells, the first round(value/total*n) are on */
  function waffle(value, total, cols, rows) { var n = cols * rows, on = Math.round(clamp(value / total) * n), out = []; for (var i = 0; i < n; i++) out.push({ c: i % cols, r: Math.floor(i / cols), on: i < on, i: i }); return out; }
  function stack(series) { var n = series[0].length, base = new Array(n).fill(0); return series.map(function (s) { var r = s.map(function (v, i) { var y0 = base[i]; base[i] += v; return [y0, base[i]]; }); return r; }); }
  function pie(values, o) { o = o || {}; var total = values.reduce(function (a, b) { return a + b; }, 0), a = o.start == null ? -Math.PI / 2 : o.start, pad = o.pad || 0; return values.map(function (v, i) { var span = (v / total) * Math.PI * 2, r = { a0: a + pad / 2, a1: a + span - pad / 2, v: v, i: i }; a += span; return r; }); }
  function drawDonut(g, cx, cy, r0, r1, arcs, colors, p) {
    var lim = arcs.length ? arcs[0].a0 + (arcs[arcs.length - 1].a1 - arcs[0].a0) * clamp(p == null ? 1 : p) : 0;
    arcs.forEach(function (a, i) { var a1 = Math.min(a.a1, lim); if (a1 <= a.a0) return; g.beginPath(); g.arc(cx, cy, r1, a.a0, a1); g.arc(cx, cy, r0, a1, a.a0, true); g.closePath(); g.fillStyle = colors[i % colors.length]; g.fill(); });
  }
  /** bars from a baseline; p grows them (optionally staggered) */
  function drawBars(g, values, sx, sy, o) {
    o = o || {}; var p = o.p == null ? 1 : o.p, w = o.width || 20, base = sy(o.baseline || 0);
    values.forEach(function (v, i) { var k = o.stagger ? clamp((p - i / values.length * o.stagger) / Math.max(1e-6, 1 - o.stagger)) : clamp(p); var y = sy(v * (o.ease ? E.ease[o.ease](k) : k)); g.fillStyle = typeof o.color === 'function' ? o.color(i, v) : (o.color || '#333'); g.fillRect(sx(i) - w / 2, Math.min(y, base), w, Math.abs(base - y)); });
  }
  /** 1D beeswarm: x positions -> [{x, y}] with circles of radius r packed without overlap */
  function beeswarm(xs, r) {
    var placed = [], order = xs.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return a[0] - b[0]; }), out = new Array(xs.length);
    order.forEach(function (o) { var y = 0, k = 0; while (placed.some(function (q) { return Math.hypot(q.x - o[0], q.y - y) < r * 2; })) { k++; y = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * r * 1.05; } var pnt = { x: o[0], y: y }; placed.push(pnt); out[o[1]] = pnt; });
    return out;
  }
  return { version: '1.0.0', format: format, counter: counter, partialPath: partialPath, drawLineProgress: drawLineProgress, treemap: treemap, waffle: waffle, stack: stack, pie: pie, drawDonut: drawDonut, drawBars: drawBars, beeswarm: beeswarm,
    scale: { linear: E.dataviz.linearScale, log: E.dataviz.logScale, band: E.dataviz.bandScale }, ticks: E.dataviz.niceTicks };
};
