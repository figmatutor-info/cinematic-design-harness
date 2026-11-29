/* Cinematic kit: typography 1.0.0 (V2, optional). Building blocks for kinetic type on E.TextBlock (glyph functions)
 * and for text that changes (retype, scramble, counters, Hangul IME-style typing). Behaviour only, no looks.
 *   block.animate(T.glyphFn(p, function (g, m, u) { m.dy = (1 - u) * 40; m.alpha = u; }, { order: 'center' }));
 *   block.animate(T.wave(s.t, { amp: 12 }));
 *   block.set(T.retype('Submit', 'Pay now', p).text);
 *   block.set(T.hangul.typed('한글 타이핑', p));   */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).typography = function (E) {
  'use strict';
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var hash = function (i, s) { var x = Math.sin(i * 127.1 + (s || 1) * 311.7) * 43758.5453; return x - Math.floor(x); };
  /** per-item start offset in [0,1] for item i of n */
  function order(i, n, how, seed) {
    if (n <= 1) return 0;
    var k = i / (n - 1);
    switch (how) {
      case 'end': return 1 - k;
      case 'center': return Math.abs(k - 0.5) * 2;
      case 'edges': return 1 - Math.abs(k - 0.5) * 2;
      case 'random': return hash(i, seed);
      default: return k;
    }
  }
  /** local progress of item i: p sweeps across items; spread = fraction of the sweep each item takes */
  function local(p, i, n, o) {
    o = o || {}; var spread = o.spread == null ? 0.5 : o.spread, start = order(i, n, o.order, o.seed) * (1 - spread);
    var u = clamp((p - start) / Math.max(1e-6, spread));
    return o.ease ? (typeof o.ease === 'function' ? o.ease(u) : E.ease[o.ease](u)) : u;
  }
  /** GlyphFn from a setter(g, m, u, block); by: 'glyph' | 'word' | 'line' */
  function glyphFn(p, setter, o) {
    o = o || {};
    return function (g, m, block) {
      var by = o.by || 'glyph', idx = by === 'word' ? g.word : by === 'line' ? g.line : g.n;
      var gl = block.glyphs, n = gl.length ? (by === 'word' ? gl[gl.length - 1].word + 1 : by === 'line' ? gl[gl.length - 1].line + 1 : gl.length) : 1;
      setter(g, m, local(p, idx, n, o), block);
    };
  }
  var fx = {
    wave: function (t, o) { o = o || {}; var a = o.amp == null ? 10 : o.amp, f = o.freq == null ? 0.6 : o.freq, s = o.speed == null ? 3 : o.speed; return function (g, m) { m.dy = Math.sin(g.n * f + t * s) * a; }; },
    jitter: function (t, o) { o = o || {}; var a = o.amp == null ? 3 : o.amp, r = Math.floor(t * (o.rate || 12)); return function (g, m) { m.dx = (hash(g.n + r * 31, 1) - 0.5) * 2 * a; m.dy = (hash(g.n + r * 17, 2) - 0.5) * 2 * a; m.rot = (hash(g.n + r, 3) - 0.5) * (o.rot || 0.06); }; },
    scatter: function (p, o) { o = o || {}; var R = o.radius == null ? 600 : o.radius; return glyphFn(p, function (g, m, u) { var a = hash(g.n, o.seed) * Math.PI * 2, d = (1 - E.ease.outCubic(u)) * R * (0.4 + hash(g.n, 9)); m.dx = Math.cos(a) * d; m.dy = Math.sin(a) * d; m.rot = (1 - u) * (hash(g.n, 5) - 0.5) * 3; m.alpha = u; }, { spread: o.spread == null ? 0.7 : o.spread, order: o.order || 'random', seed: o.seed }); },
    track: function (p, o) { o = o || {}; var from = o.from == null ? 0.6 : o.from, to = o.to || 0; return function (g, m, block) { var n = block.glyphs.length, k = n > 1 ? g.n / (n - 1) - 0.5 : 0; m.dx = k * n * g.size * (from + (to - from) * clamp(p)); }; },
    split: function (p, o) { o = o || {}; var gap = o.gap == null ? 200 : o.gap; return function (g, m, block) { var mid = block.width / 2; m.dx = (g.cx < mid ? -1 : 1) * gap * clamp(p); }; },
    cascade: function (p, o) { o = o || {}; var fall = o.fall == null ? 120 : o.fall; return glyphFn(p, function (g, m, u) { var e = E.ease.outBack(u); m.dy = (1 - e) * -fall; m.alpha = clamp(u * 2); }, { spread: o.spread || 0.4, order: o.order }); },
    squash: function (p) { return function (g, m) { var k = clamp(p); m.sx = 1 + (1 - k) * 0.6; m.sy = 1 - (1 - k) * 0.5; }; },
    blurIn: function (p, o) { o = o || {}; return glyphFn(p, function (g, m, u) { m.blur = (1 - u) * (o.blur || 8); m.alpha = u; }, { spread: o.spread || 0.6, order: o.order }); },
  };
  /** text edit: delete the differing tail of `from`, then type the new tail of `to`; caret = index */
  function retype(from, to, p) {
    var c = 0; while (c < from.length && c < to.length && from[c] === to[c]) c++;
    var del = from.length - c, add = to.length - c, steps = del + add, k = Math.round(clamp(p) * steps);
    var text = k <= del ? from.slice(0, from.length - k) : to.slice(0, c + (k - del));
    return { text: text, caret: text.length, deleting: k < del };
  }
  /** scramble: characters settle into `target` progressively; unsettled ones cycle through charset */
  function scramble(target, p, o) {
    o = o || {}; var cs = o.charset || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=', n = target.length, out = '', tick = Math.floor((o.t || p) * (o.rate || 24));
    for (var i = 0; i < n; i++) {
      var ch = target[i]; if (ch === ' ') { out += ' '; continue; }
      var settle = order(i, n, o.order || 'start', o.seed) * 0.8;
      out += p >= settle + 0.2 ? ch : cs[Math.floor(hash(i * 7 + tick, o.seed) * cs.length)];
    }
    return out;
  }
  function typewriter(text, p) { return text.slice(0, Math.round(clamp(p) * text.length)); }
  /** number roll as text */
  function counter(from, to, p, o) {
    o = o || {}; var v = from + (to - from) * (o.ease ? E.ease[o.ease](clamp(p)) : clamp(p)), d = o.decimals || 0;
    var s = (o.locale ? v.toLocaleString(o.locale, { minimumFractionDigits: d, maximumFractionDigits: d }) : v.toFixed(d));
    return (o.prefix || '') + s + (o.suffix || '');
  }
  /** largest font size (px) in [min,max] so that text fits maxWidth; font: '700 {size}px "Inter"' */
  var mctx = null;
  function fitSize(text, font, maxWidth, max, min) {
    if (!mctx) mctx = document.createElement('canvas').getContext('2d');
    var lo = min || 8, hi = max || 400;
    for (var it = 0; it < 18; it++) { var mid = (lo + hi) / 2; mctx.font = font.replace('{size}', mid.toFixed(2)); if (mctx.measureText(text).width > maxWidth) hi = mid; else lo = mid; }
    return Math.floor(lo);
  }
  // ── Hangul: decompose / compose / IME-style typing frames
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var VSPLIT = { 'ㅘ': 'ㅗ', 'ㅙ': 'ㅗ', 'ㅚ': 'ㅗ', 'ㅝ': 'ㅜ', 'ㅞ': 'ㅜ', 'ㅟ': 'ㅜ', 'ㅢ': 'ㅡ' };
  var TSPLIT = { 'ㄳ': 'ㄱ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ', 'ㄺ': 'ㄹ', 'ㄻ': 'ㄹ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㄿ': 'ㄹ', 'ㅀ': 'ㄹ', 'ㅄ': 'ㅂ' };
  var isSyl = function (c) { var k = c.charCodeAt(0); return k >= 0xAC00 && k <= 0xD7A3; };
  function decompose(ch) { if (!isSyl(ch)) return null; var k = ch.charCodeAt(0) - 0xAC00; return [CHO[Math.floor(k / 588)], JUNG[Math.floor((k % 588) / 28)], JONG[k % 28]]; }
  function compose(l, v, t) { return String.fromCharCode(0xAC00 + (CHO.indexOf(l) * 21 + JUNG.indexOf(v)) * 28 + Math.max(0, JONG.indexOf(t || ''))); }
  /** every intermediate string an IME shows while typing `text` (one entry per keystroke) */
  function typingFrames(text) {
    var frames = [''], done = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], d = decompose(ch);
      if (!d) { done += ch; frames.push(done); continue; }
      var seq = [d[0]];
      if (VSPLIT[d[1]]) seq.push(compose(d[0], VSPLIT[d[1]]));
      seq.push(compose(d[0], d[1]));
      if (d[2]) { if (TSPLIT[d[2]]) seq.push(compose(d[0], d[1], TSPLIT[d[2]])); seq.push(compose(d[0], d[1], d[2])); }
      for (var j = 0; j < seq.length; j++) frames.push(done + seq[j]);
      done += ch;
    }
    return frames;
  }
  var cache = {};
  function typed(text, p) { var f = cache[text] || (cache[text] = typingFrames(text)); return f[Math.round(clamp(p) * (f.length - 1))]; }
  return { version: '1.0.0', order: order, local: local, glyphFn: glyphFn, wave: fx.wave, jitter: fx.jitter, scatter: fx.scatter, track: fx.track,
    split: fx.split, cascade: fx.cascade, squash: fx.squash, blurIn: fx.blurIn, retype: retype, scramble: scramble, typewriter: typewriter, counter: counter, fitSize: fitSize,
    hangul: { decompose: decompose, compose: compose, typingFrames: typingFrames, typed: typed, isSyllable: isSyl } };
};
