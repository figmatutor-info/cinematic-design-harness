/* Cinematic kit: icons 1.0.0 (V2, optional). Vector icons drawn on a 2D canvas, so symbols never depend on a font
 * having the glyph. Stroke icons on a unit box; weight is relative to size. Neutral geometry, no style opinions.
 *   E.kits.icons.draw(g, 'arrowRight', x, y, 48, { color: '#111', weight: 0.09 });
 *   E.kits.icons.symbol('→') // 'arrowRight'
 *   E.kits.icons.richText(g, 'Next → step', x, y, { font: '500 40px "Inter"', size: 40, color: '#111' });  */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).icons = function (E) {
  'use strict';
  var L = function (g, pts) { g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); };
  var star = function (g, inner) { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : 0.48; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  // each icon: function(g) drawing in [-0.5, 0.5]^2; returns 'fill' to fill instead of stroke
  var I = {
    arrowRight: function (g) { L(g, [-0.38, 0, 0.38, 0]); L(g, [0.12, -0.26, 0.38, 0, 0.12, 0.26]); },
    arrowLeft: function (g) { L(g, [0.38, 0, -0.38, 0]); L(g, [-0.12, -0.26, -0.38, 0, -0.12, 0.26]); },
    arrowUp: function (g) { L(g, [0, 0.38, 0, -0.38]); L(g, [-0.26, -0.12, 0, -0.38, 0.26, -0.12]); },
    arrowDown: function (g) { L(g, [0, -0.38, 0, 0.38]); L(g, [-0.26, 0.12, 0, 0.38, 0.26, 0.12]); },
    arrowUpRight: function (g) { L(g, [-0.3, 0.3, 0.3, -0.3]); L(g, [-0.08, -0.3, 0.3, -0.3, 0.3, 0.08]); },
    chevronRight: function (g) { L(g, [-0.1, -0.28, 0.16, 0, -0.1, 0.28]); },
    chevronLeft: function (g) { L(g, [0.1, -0.28, -0.16, 0, 0.1, 0.28]); },
    chevronUp: function (g) { L(g, [-0.28, 0.1, 0, -0.16, 0.28, 0.1]); },
    chevronDown: function (g) { L(g, [-0.28, -0.1, 0, 0.16, 0.28, -0.1]); },
    check: function (g) { L(g, [-0.32, 0.02, -0.1, 0.24, 0.34, -0.24]); },
    close: function (g) { L(g, [-0.28, -0.28, 0.28, 0.28]); L(g, [0.28, -0.28, -0.28, 0.28]); },
    plus: function (g) { L(g, [-0.32, 0, 0.32, 0]); L(g, [0, -0.32, 0, 0.32]); },
    minus: function (g) { L(g, [-0.32, 0, 0.32, 0]); },
    star: function (g) { star(g, 0.2); return 'fill'; },
    starOutline: function (g) { star(g, 0.2); },
    sparkle: function (g) { g.moveTo(0, -0.48); g.quadraticCurveTo(0.05, -0.05, 0.48, 0); g.quadraticCurveTo(0.05, 0.05, 0, 0.48); g.quadraticCurveTo(-0.05, 0.05, -0.48, 0); g.quadraticCurveTo(-0.05, -0.05, 0, -0.48); g.closePath(); return 'fill'; },
    dot: function (g) { g.arc(0, 0, 0.16, 0, Math.PI * 2); return 'fill'; },
    circle: function (g) { g.arc(0, 0, 0.4, 0, Math.PI * 2); },
    disc: function (g) { g.arc(0, 0, 0.4, 0, Math.PI * 2); return 'fill'; },
    square: function (g) { g.rect(-0.36, -0.36, 0.72, 0.72); },
    play: function (g) { L(g, [-0.22, -0.32, 0.34, 0, -0.22, 0.32]); g.closePath(); return 'fill'; },
    pause: function (g) { g.rect(-0.26, -0.32, 0.16, 0.64); g.rect(0.1, -0.32, 0.16, 0.64); return 'fill'; },
    stop: function (g) { g.rect(-0.28, -0.28, 0.56, 0.56); return 'fill'; },
    search: function (g) { g.arc(-0.06, -0.06, 0.26, 0, Math.PI * 2); g.moveTo(0.13, 0.13); g.lineTo(0.38, 0.38); },
    menu: function (g) { L(g, [-0.34, -0.22, 0.34, -0.22]); L(g, [-0.34, 0, 0.34, 0]); L(g, [-0.34, 0.22, 0.34, 0.22]); },
    heart: function (g) { g.moveTo(0, 0.36); g.bezierCurveTo(-0.5, 0.02, -0.34, -0.42, 0, -0.16); g.bezierCurveTo(0.34, -0.42, 0.5, 0.02, 0, 0.36); g.closePath(); return 'fill'; },
    bolt: function (g) { L(g, [0.08, -0.46, -0.26, 0.06, -0.02, 0.06, -0.1, 0.46, 0.26, -0.08, 0.02, -0.08]); g.closePath(); return 'fill'; },
    cursor: function (g) { L(g, [-0.28, -0.42, -0.28, 0.3, -0.1, 0.13, 0.04, 0.42, 0.14, 0.37, 0.0, 0.09, 0.24, 0.07]); g.closePath(); return 'fill'; },
    refresh: function (g) { g.arc(0, 0, 0.3, -0.4, Math.PI * 1.55); g.moveTo(0.3, -0.38); g.lineTo(0.28, -0.1); g.lineTo(0.02, -0.14); },
    external: function (g) { L(g, [0.06, -0.34, 0.34, -0.34, 0.34, -0.06]); L(g, [0.34, -0.34, -0.04, 0.04]); L(g, [0.16, 0.06, 0.16, 0.34, -0.34, 0.34, -0.34, -0.16, -0.06, -0.16]); },
    lock: function (g) { g.rect(-0.28, -0.04, 0.56, 0.42); g.moveTo(-0.17, -0.04); g.arc(0, -0.16, 0.17, Math.PI, 0); g.lineTo(0.17, -0.04); },
    user: function (g) { g.arc(0, -0.16, 0.16, 0, Math.PI * 2); g.moveTo(-0.32, 0.38); g.quadraticCurveTo(0, -0.02, 0.32, 0.38); },
    bell: function (g) { g.moveTo(-0.28, 0.2); g.quadraticCurveTo(-0.22, -0.36, 0, -0.36); g.quadraticCurveTo(0.22, -0.36, 0.28, 0.2); g.closePath(); g.moveTo(-0.08, 0.32); g.lineTo(0.08, 0.32); },
    home: function (g) { L(g, [-0.36, -0.02, 0, -0.34, 0.36, -0.02]); L(g, [-0.26, -0.1, -0.26, 0.34, 0.26, 0.34, 0.26, -0.1]); },
    image: function (g) { g.rect(-0.38, -0.3, 0.76, 0.6); L(g, [-0.38, 0.22, -0.1, -0.04, 0.12, 0.16, 0.24, 0.06, 0.38, 0.2]); g.moveTo(0.2, -0.12); g.arc(0.14, -0.12, 0.06, 0, Math.PI * 2); },
  };
  var SYMBOLS = { '→': 'arrowRight', '←': 'arrowLeft', '↑': 'arrowUp', '↓': 'arrowDown', '↗': 'arrowUpRight', '›': 'chevronRight', '‹': 'chevronLeft',
    '✓': 'check', '✔': 'check', '✕': 'close', '✖': 'close', '×': 'close', '★': 'star', '☆': 'starOutline', '✦': 'sparkle', '✧': 'sparkle',
    '•': 'dot', '●': 'disc', '○': 'circle', '□': 'square', '■': 'stop', '▶': 'play', '►': 'play', '♥': 'heart', '❤': 'heart', '⚡': 'bolt' };
  function draw(g, name, x, y, size, o) {
    o = o || {};
    var f = I[name]; if (!f) throw new Error('icons: unknown icon "' + name + '". Known: ' + Object.keys(I).join(', '));
    g.save(); g.translate(x, y); if (o.rotate) g.rotate(o.rotate); g.scale(size, size);
    g.beginPath(); var mode = f(g);
    var col = o.color || '#111';
    if (mode === 'fill' || o.fill) { g.fillStyle = col; g.fill(); }
    else { g.lineWidth = o.weight || 0.09; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke(); }
    g.restore();
  }
  /** draw text whose symbol characters (→ ✓ ★ ...) are replaced by vector icons; returns the width */
  function richText(g, text, x, y, o) {
    o = o || {}; var size = o.size || 32, pen = x;
    g.save(); g.font = o.font || ('400 ' + size + 'px "Inter"'); g.fillStyle = o.color || '#111'; g.textBaseline = o.baseline || 'alphabetic';
    var run = '', flush = function () { if (run) { g.fillText(run, pen, y); pen += g.measureText(run).width; run = ''; } };
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], name = SYMBOLS[ch];
      if (name) { flush(); var s = size * (o.iconScale || 0.78); draw(g, name, pen + s * 0.55, y - size * 0.32, s, { color: o.iconColor || o.color || '#111', weight: o.weight }); pen += s * 1.1; }
      else run += ch;
    }
    flush(); g.restore(); return pen - x;
  }
  return { version: '1.0.0', names: Object.keys(I), symbols: SYMBOLS, draw: draw, richText: richText,
    symbol: function (ch) { return SYMBOLS[ch] || null; }, define: function (name, fn) { I[name] = fn; } };
};
