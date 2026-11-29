/* Cinematic kit: ui 1.0.0 (V2, optional). Interface components drawn on a 2D canvas for scenes that show software
 * (generated screens, edits, flows). Everything takes a theme: the kit has structure, the theme has the look —
 * define a theme per art direction; the defaults are deliberately plain. Uses E.kits.icons when loaded.
 *   var th = U.theme({ accent: '#e4572e', radius: 14, font: '"Inter"' });
 *   U.card(g, 100, 100, 520, 320, th); U.button(g, 140, 340, 200, 52, 'Pay $48.00', th, { variant: 'primary' });   */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).ui = function (E) {
  'use strict';
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  function theme(t) {
    var d = { bg: '#f4f4f2', surface: '#ffffff', text: '#1b1c1e', muted: '#7b7e84', line: '#e2e2de', accent: '#3555f5', accentText: '#ffffff',
      danger: '#d6453d', success: '#2f9e5a', radius: 12, font: '"Inter"', fallback: '"CE Sans KR", "Pretendard", Arial, sans-serif', shadow: 'rgba(15,20,30,0.10)', scale: 1 };
    var o = {}; for (var k in d) o[k] = d[k]; for (var j in (t || {})) o[j] = t[j]; return o;
  }
  var font = function (th, weight, size) { return weight + ' ' + Math.round(size * th.scale) + 'px ' + th.font + ', ' + th.fallback; };
  function rr(g, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  var icon = function (g, name, x, y, s, color) { var I = E.kits && E.kits.icons; if (I) I.draw(g, name, x, y, s, { color: color }); };
  function text(g, str, x, y, th, o) { o = o || {}; g.font = font(th, o.weight || 400, o.size || 16); g.fillStyle = o.color || th.text; g.textAlign = o.align || 'left'; g.textBaseline = o.baseline || 'middle'; g.fillText(str, x, y); var w = g.measureText(str).width; g.textAlign = 'left'; return w; }
  function card(g, x, y, w, h, th, o) {
    o = o || {}; var e = o.elevation == null ? 1 : o.elevation;
    g.save(); if (e > 0) { g.shadowColor = th.shadow; g.shadowBlur = 24 * e * th.scale; g.shadowOffsetY = 8 * e * th.scale; }
    rr(g, x, y, w, h, o.radius == null ? th.radius : o.radius); g.fillStyle = o.fill || th.surface; g.fill(); g.restore();
    if (o.border) { rr(g, x + 0.5, y + 0.5, w - 1, h - 1, o.radius == null ? th.radius : o.radius); g.strokeStyle = th.line; g.lineWidth = 1; g.stroke(); }
  }
  function button(g, x, y, w, h, label, th, o) {
    o = o || {}; var v = o.variant || 'primary', st = o.state || 'default', press = st === 'pressed' ? 1 : 0, dis = st === 'disabled';
    var fill = v === 'primary' ? th.accent : v === 'danger' ? th.danger : v === 'secondary' ? th.surface : 'rgba(0,0,0,0)';
    var col = v === 'primary' || v === 'danger' ? th.accentText : th.text;
    g.save(); g.globalAlpha *= dis ? 0.45 : 1; var s = 1 - press * 0.03; g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-w / 2, -h / 2);
    rr(g, 0, 0, w, h, o.radius == null ? Math.min(th.radius, h / 2) : o.radius); g.fillStyle = fill; g.fill();
    if (v === 'secondary') { g.strokeStyle = th.line; g.lineWidth = 1.5; g.stroke(); }
    if (st === 'hover' || st === 'focus') { rr(g, -3, -3, w + 6, h + 6, (o.radius == null ? Math.min(th.radius, h / 2) : o.radius) + 3); g.strokeStyle = th.accent; g.globalAlpha *= 0.35; g.lineWidth = 3; g.stroke(); g.globalAlpha /= 0.35; }
    var tw = text(g, label, o.icon ? w / 2 + h * 0.18 : w / 2, h / 2, th, { weight: o.weight || 600, size: o.size || h * 0.36, color: col, align: 'center' });
    if (o.icon) icon(g, o.icon, w / 2 - tw / 2 - h * 0.12, h / 2, h * 0.38, col);
    g.restore();
  }
  function input(g, x, y, w, h, th, o) {
    o = o || {}; rr(g, x, y, w, h, o.radius == null ? th.radius * 0.7 : o.radius); g.fillStyle = th.surface; g.fill();
    g.strokeStyle = o.focus ? th.accent : th.line; g.lineWidth = o.focus ? 2 : 1.25; g.stroke();
    if (o.label) text(g, o.label, x, y - 14 * th.scale, th, { size: 13, color: th.muted, weight: 500 });
    var has = o.value != null && o.value !== '', tw = text(g, has ? o.value : (o.placeholder || ''), x + 16 * th.scale, y + h / 2, th, { size: o.size || h * 0.34, color: has ? th.text : th.muted });
    if (o.focus && o.caret != null && Math.sin(o.caret * Math.PI * 2) > -0.2) { g.fillStyle = th.accent; g.fillRect(x + 16 * th.scale + (has ? tw : 0) + 2, y + h * 0.25, 2, h * 0.5); }
  }
  function toggle(g, x, y, th, o) { o = o || {}; var on = clamp(o.on || 0), w = 52 * th.scale, h = 30 * th.scale; rr(g, x, y, w, h, h / 2); g.fillStyle = on > 0.5 ? th.accent : th.line; g.fill(); g.beginPath(); g.arc(x + h / 2 + (w - h) * E.ease.inOutCubic(on), y + h / 2, h / 2 - 3, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); }
  function checkbox(g, x, y, s, th, o) { o = o || {}; var c = clamp(o.checked || 0); rr(g, x, y, s, s, s * 0.25); g.fillStyle = c > 0 ? th.accent : th.surface; g.fill(); if (!c) { g.strokeStyle = th.line; g.lineWidth = 1.5; g.stroke(); } if (c) icon(g, 'check', x + s / 2, y + s / 2, s * 0.8 * c, th.accentText); }
  function avatar(g, cx, cy, r, th, o) { o = o || {}; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = o.color || th.line; g.fill(); if (o.initials) text(g, o.initials, cx, cy + 1, th, { size: r * 0.8, weight: 600, color: o.textColor || th.text, align: 'center' }); }
  function badge(g, x, y, label, th, o) { o = o || {}; var size = o.size || 13; g.font = font(th, 600, size); var w = g.measureText(label).width + size * 1.2, h = size * 1.7; rr(g, x, y, w, h, h / 2); g.fillStyle = o.color || th.accent; g.fill(); text(g, label, x + w / 2, y + h / 2 + 0.5, th, { size: size, weight: 600, color: o.textColor || th.accentText, align: 'center' }); return w; }
  function progress(g, x, y, w, h, p, th, o) { o = o || {}; rr(g, x, y, w, h, h / 2); g.fillStyle = o.track || th.line; g.fill(); if (p > 0) { rr(g, x, y, Math.max(h, w * clamp(p)), h, h / 2); g.fillStyle = o.color || th.accent; g.fill(); } }
  function skeleton(g, x, y, w, h, th, o) { o = o || {}; rr(g, x, y, w, h, o.radius == null ? h / 2 : o.radius); g.fillStyle = th.line; g.fill(); if (o.t != null) { var sx = x + ((o.t % 1.4) / 1.4) * (w + 200) - 200; var gr = g.createLinearGradient(sx, 0, sx + 200, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); rr(g, x, y, w, h, o.radius == null ? h / 2 : o.radius); g.clip(); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); } }
  function textLines(g, x, y, w, n, th, o) { o = o || {}; var lh = o.lineHeight || 22, hh = o.barHeight || 10, rnd = E.rng(o.seed || 3); for (var i = 0; i < n; i++) { var lw = i === n - 1 ? w * (0.35 + rnd() * 0.3) : w * (0.82 + rnd() * 0.18); rr(g, x, y + i * lh, lw, hh, hh / 2); g.fillStyle = o.color || th.line; g.fill(); } }
  function list(g, x, y, w, items, th, o) {
    o = o || {}; var rh = o.rowHeight || 64;
    items.forEach(function (it, i) {
      var cy = y + i * rh + rh / 2; if (i) { g.fillStyle = th.line; g.fillRect(x, y + i * rh, w, 1); }
      var tx = x; if (it.avatar) { avatar(g, x + 20, cy, 18, th, { initials: it.avatar }); tx += 52; }
      text(g, it.title || '', tx, it.sub ? cy - 10 : cy, th, { size: 16, weight: 500 }); if (it.sub) text(g, it.sub, tx, cy + 12, th, { size: 13, color: th.muted });
      if (it.trailing) text(g, it.trailing, x + w, cy, th, { size: 15, weight: 500, align: 'right' }); else if (o.chevron) icon(g, 'chevronRight', x + w - 8, cy, 18, th.muted);
    });
  }
  function tabs(g, x, y, w, labels, active, th, o) { o = o || {}; var cw = w / labels.length, h = o.height || 44; labels.forEach(function (l, i) { var a = i === active; text(g, l, x + cw * (i + 0.5), y + h / 2, th, { size: 15, weight: a ? 600 : 500, color: a ? th.text : th.muted, align: 'center' }); }); g.fillStyle = th.line; g.fillRect(x, y + h - 1, w, 1); var u = o.indicator == null ? active : o.indicator; g.fillStyle = th.accent; g.fillRect(x + cw * u + cw * 0.2, y + h - 3, cw * 0.6, 3); }
  function navBar(g, x, y, w, h, title, th, o) { o = o || {}; g.fillStyle = o.fill || th.surface; g.fillRect(x, y, w, h); g.fillStyle = th.line; g.fillRect(x, y + h - 1, w, 1); if (o.back) icon(g, 'chevronLeft', x + 24, y + h / 2, 22, th.text); text(g, title, x + w / 2, y + h / 2, th, { size: 17, weight: 600, align: 'center' }); }
  function windowFrame(g, x, y, w, h, th, o) { o = o || {}; card(g, x, y, w, h, th, { elevation: o.elevation == null ? 1.5 : o.elevation, radius: o.radius || 12 }); var bar = 40 * th.scale; g.fillStyle = o.barFill || th.bg; g.save(); rr(g, x, y, w, h, o.radius || 12); g.clip(); g.fillRect(x, y, w, bar); g.restore(); if (o.chrome !== 'plain') ['#ec6a5e', '#f4bf4f', '#61c554'].forEach(function (c, i) { g.beginPath(); g.arc(x + 20 + i * 18, y + bar / 2, 6, 0, Math.PI * 2); g.fillStyle = c; g.fill(); }); if (o.title) text(g, o.title, x + w / 2, y + bar / 2, th, { size: 13, color: th.muted, align: 'center', weight: 500 }); return { x: x, y: y + bar, w: w, h: h - bar }; }
  function phoneFrame(g, x, y, w, h, th, o) { o = o || {}; var r = w * 0.13; rr(g, x - 10, y - 10, w + 20, h + 20, r + 10); g.fillStyle = o.body || '#111'; g.fill(); rr(g, x, y, w, h, r); g.fillStyle = th.bg; g.fill(); if (o.notch !== false) { rr(g, x + w * 0.36, y + 10, w * 0.28, 26, 13); g.fillStyle = o.body || '#111'; g.fill(); } return { x: x, y: y + 44, w: w, h: h - 44 }; }
  function cursor(g, x, y, s, th, o) { o = o || {}; var pr = clamp(o.press || 0); if (pr > 0) { g.beginPath(); g.arc(x, y, s * (0.3 + pr * 0.9), 0, Math.PI * 2); g.fillStyle = 'rgba(0,0,0,' + (0.18 * (1 - pr)) + ')'; g.fill(); } var I = E.kits && E.kits.icons; if (I) { I.draw(g, 'cursor', x + s * 0.28, y + s * 0.42, s * (1 - pr * 0.08), { color: '#ffffff' }); I.draw(g, 'cursor', x + s * 0.28, y + s * 0.42, s * 0.82 * (1 - pr * 0.08), { color: o.color || '#111' }); } }
  return { version: '1.0.0', theme: theme, font: font, roundRect: rr, text: text, card: card, button: button, input: input, toggle: toggle, checkbox: checkbox, avatar: avatar, badge: badge,
    progress: progress, skeleton: skeleton, textLines: textLines, list: list, tabs: tabs, navBar: navBar, windowFrame: windowFrame, phoneFrame: phoneFrame, cursor: cursor };
};
