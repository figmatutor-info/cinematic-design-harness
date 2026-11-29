/* Cinematic kit: sound 1.0.0 (V2, optional). Pitched voices and score helpers so UI events, hits and beds share the
 * presentation's key ("music grows out of the interface"). Returns AudioDesign fragments to merge.
 *   var S = E.kits.sound;
 *   var ticks = S.scaleHits('step', { key: 'D', scale: 'majorPentatonic', voice: 'bell', count: 8 }); // { bank, hits }
 *   audio: E.mergeDesigns(ticks, S.padBed('scene-id', { key: 'D', chord: [0, 7, 16] }), { key: 'D' })
 *   ctx.sfx(S.ladder('step', i));                                                                     */
(window.CinematicKitDefs = window.CinematicKitDefs || {}).sound = function (E) {
  'use strict';
  var dsp = E.dsp, M = E.music;
  var VOICES = {
    bell: function (o, f, g) { [[1, 1, 1.6], [2.76, 0.35, 0.9], [5.4, 0.15, 0.5], [8.9, 0.06, 0.3]].forEach(function (p) { dsp.partial(o, f * p[0], g * p[1], p[2], { attack: 0.002 }); }); },
    pluck: function (o, f, g) { [[1, 1, 0.5], [2, 0.5, 0.3], [3, 0.25, 0.2], [4, 0.12, 0.12]].forEach(function (p) { dsp.partial(o, f * p[0], g * p[1], p[2], { attack: 0.003 }); }); },
    blip: function (o, f, g) { dsp.partial(o, f, g, 0.12, { attack: 0.002 }); dsp.partial(o, f * 2, g * 0.25, 0.08, { attack: 0.002 }); },
    soft: function (o, f, g) { dsp.partial(o, f, g, 1.2, { attack: 0.05 }); dsp.partial(o, f * 2, g * 0.2, 0.8, { attack: 0.05 }); },
  };
  /** one bank entry: a single pitched note */
  function tone(freq, o) { o = o || {}; var voice = VOICES[o.voice || 'bell'], sec = o.seconds || 2; return { prio: o.prio || 1, make: function () { var c = dsp.buf(sec)[0]; voice(c, freq, 0.5); return dsp.finish([c], o.peak || 0.45); } }; }
  /** n hits named prefix0..prefixN climbing the scale from the key's root (octave 4 by default) */
  function scaleHits(prefix, o) {
    o = o || {}; var key = o.key || 'A', sc = o.scale || 'majorPentatonic', n = o.count || 8, oct = o.octave || 4, root = M.rootHz(key, oct), bank = {}, hits = {};
    for (var i = 0; i < n; i++) { var k = 'kit.' + prefix + '.' + i; bank[k] = tone(root * M.degree(sc, i), { voice: o.voice, seconds: o.seconds }); hits[prefix + i] = { variants: [k], gain: o.gain == null ? 0.6 : o.gain, send: o.send == null ? 0.25 : o.send, bus: o.bus || 'ui' }; }
    return { bank: bank, hits: hits, beds: {}, transitions: {} };
  }
  /** name of the i-th step (wraps): for successive events that climb, e.g. each rejected item a step higher */
  function ladder(prefix, i, count) { var n = count || 8; return prefix + (((i % n) + n) % n); }
  /** looped pad in key; semitone offsets from the root (e.g. [0, 7, 12, 16]) */
  function padEntry(o) {
    o = o || {}; var root = M.rootHz(o.key || 'A', o.octave || 2);
    var parts = (o.chord || [0, 7, 12]).map(function (s, i) { return [M.semitones(s), (o.levels && o.levels[i]) || 1 / (1 + i * 0.6)]; });
    return { prio: 0.5, make: function () { return dsp.loopPad({ base: root, partials: parts, seconds: o.seconds || 8, seed: o.seed || 1 }); } };
  }
  /** AudioDesign with one bed for scene `id`: the pad fades in, optional per-beat levels and filter opening */
  function padBed(id, o) {
    o = o || {}; var key = 'kit.pad.' + id, bank = {}, beds = {};
    bank[key] = padEntry(o);
    var levels = o.levels || null, base = o.level == null ? 0.25 : o.level;
    beds[id] = function (kit) {
      var b = new (class extends E.Bed { constructor(k) { super(k); this.v = this.pad(key, { lowpass: o.lowpass || 1800, send: o.send == null ? 0.4 : o.send }); this.v.level(base, 1.5); }
        onBeat(beat) { if (levels && levels[beat] != null) this.v.level(levels[beat], 1.2); if (o.open && o.open[beat] != null) this.v.cutoff(o.open[beat], 1.5); } })(kit);
      return b;
    };
    return { bank: bank, hits: {}, beds: beds, transitions: {} };
  }
  return { version: '1.0.0', voices: Object.keys(VOICES), tone: tone, scaleHits: scaleHits, ladder: ladder, padEntry: padEntry, padBed: padBed, defineVoice: function (n, f) { VOICES[n] = f; } };
};
